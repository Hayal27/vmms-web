/**
 * Visitor Workflow Controller
 * Dedicated, strictly isolated backend endpoints for:
 *   1) ITPC Tenant Companies (/api/visitors/tenant/*)
 *   2) ITPC Administration & LMS Service Desk (/api/visitors/itpc/*)
 * Ethiopian IT Park Corporation - VMMS
 */

const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const db = require('../models/db');
const EmailService = require('../services/EmailService');
const LmsServiceDeskService = require('../services/LmsServiceDeskService');
const { LmsServiceDeskService: LmsHelper } = require('../services/LmsServiceDeskService');
const VisitorPassHelper = require('../services/VisitorPassHelper');

const PUBLIC_UPLOAD_DIR = path.resolve(__dirname, '../uploads/public-ids');

async function addTimelineEvent(visitorId, action, description, location, userId) {
  await db.execute(
    `INSERT INTO visitor_timeline (visitor_id, action, description, user_id, location, created_at)
     VALUES (?, ?, ?, ?, ?, NOW())`,
    [visitorId, action, description, userId || null, location || 'VMMS Console']
  );
}

async function generatePassQr(visitor) {
  return VisitorPassHelper.generateApplicationQrDataUrl(visitor);
}

function resolveTenantScope(req) {
  const roleId = Number(req.user?.role_id);
  const userTenantId = req.user?.tenant_id ? Number(req.user.tenant_id) : null;
  const isSuperAdmin = roleId === 1;

  if (isSuperAdmin) {
    return {
      allowed: true,
      tenantId: req.query.tenant_id ? Number(req.query.tenant_id) : null
    };
  }

  if ((roleId === 3 || roleId === 4 || userTenantId) && userTenantId) {
    return { allowed: true, tenantId: userTenantId };
  }

  return { allowed: false, tenantId: null };
}

function isItpcStaff(req) {
  const roleId = Number(req.user?.role_id);
  const isTenantOnly = roleId === 3 || roleId === 4;
  return !isTenantOnly && [1, 2, 5, 6, 9].includes(roleId);
}

class VisitorWorkflowController {
  // =========================================================================
  // 1. TENANT COMPANY VISITOR APPLICATIONS (Strictly Tenant-Isolated)
  // =========================================================================

  /**
   * GET /api/visitors/tenant/applications
   */
  static async getTenantApplications(req, res) {
    try {
      const scope = resolveTenantScope(req);
      if (!scope.allowed) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Tenant account association is required.'
        });
      }

      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
      const offset = (page - 1) * limit;

      let baseWhere = "WHERE v.deleted_at IS NULL AND v.destination_type = 'tenant'";
      const baseParams = [];
      if (scope.tenantId) {
        baseWhere += ' AND v.tenant_id = ?';
        baseParams.push(scope.tenantId);
      }

      let whereClause = baseWhere;
      const params = [...baseParams];

      const { search, status, date_from, date_to } = req.query;
      if (status && status !== 'all') {
        if (status === 'pending') {
          whereClause += " AND v.status IN ('pending','pre_registered')";
        } else {
          whereClause += ' AND v.status = ?';
          params.push(status);
        }
      }
      if (date_from) {
        whereClause += ' AND DATE(v.visit_date) >= ?';
        params.push(date_from);
      }
      if (date_to) {
        whereClause += ' AND DATE(v.visit_date) <= ?';
        params.push(date_to);
      }
      if (search && String(search).trim()) {
        const term = `%${String(search).trim()}%`;
        whereClause += ` AND (v.visitor_number LIKE ? OR v.name LIKE ? OR v.email LIKE ? OR v.phone LIKE ? OR v.company LIKE ? OR v.purpose LIKE ?)`;
        params.push(term, term, term, term, term, term);
      }

      const [kpiRows] = await db.execute(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN v.status IN ('pending','pre_registered') THEN 1 ELSE 0 END) AS pending,
           SUM(CASE WHEN v.status = 'approved' THEN 1 ELSE 0 END) AS approved,
           SUM(CASE WHEN v.status = 'checked_in' THEN 1 ELSE 0 END) AS checked_in,
           SUM(CASE WHEN v.status = 'rejected' THEN 1 ELSE 0 END) AS rejected
         FROM visitors v
         ${baseWhere}`,
        baseParams
      );

      const [countRows] = await db.execute(
        `SELECT COUNT(*) AS total FROM visitors v ${whereClause}`,
        params
      );
      const total = Number(countRows[0]?.total || 0);

      const [rows] = await db.execute(
        `SELECT v.*,
                t.name AS tenant_name,
                t.building AS tenant_building,
                t.floor AS tenant_floor,
                e.name AS host_name,
                pu.full_name AS requester_name,
                pu.email AS requester_email,
                pu.phone AS requester_phone
         FROM visitors v
         LEFT JOIN tenants t ON v.tenant_id = t.id
         LEFT JOIN employees e ON v.host_id = e.employee_id
         LEFT JOIN public_users pu ON v.public_user_id = pu.id
         ${whereClause}
         ORDER BY
           CASE WHEN v.status IN ('pending','pre_registered') THEN 0 ELSE 1 END,
           v.created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      return res.json({
        success: true,
        data: {
          applications: rows,
          kpis: {
            total: Number(kpiRows[0]?.total || 0),
            pending: Number(kpiRows[0]?.pending || 0),
            approved: Number(kpiRows[0]?.approved || 0),
            checked_in: Number(kpiRows[0]?.checked_in || 0),
            rejected: Number(kpiRows[0]?.rejected || 0)
          },
          pagination: {
            total,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(total / limit))
          }
        }
      });
    } catch (error) {
      console.error('getTenantApplications error:', error);
      return res.status(500).json({ success: false, message: 'Failed to load tenant visitor applications.' });
    }
  }

  /**
   * GET /api/visitors/tenant/applications/:id
   */
  static async getTenantApplicationById(req, res) {
    try {
      const scope = resolveTenantScope(req);
      if (!scope.allowed) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      const { id } = req.params;
      let query = `
        SELECT v.*,
               t.name AS tenant_name,
               t.building AS tenant_building,
               t.floor AS tenant_floor,
               e.name AS host_name,
               pu.full_name AS requester_name,
               pu.email AS requester_email,
               pu.phone AS requester_phone
        FROM visitors v
        LEFT JOIN tenants t ON v.tenant_id = t.id
        LEFT JOIN employees e ON v.host_id = e.employee_id
        LEFT JOIN public_users pu ON v.public_user_id = pu.id
        WHERE v.id = ? AND v.destination_type = 'tenant' AND v.deleted_at IS NULL
      `;
      const params = [id];
      if (scope.tenantId) {
        query += ' AND v.tenant_id = ?';
        params.push(scope.tenantId);
      }

      const [rows] = await db.execute(query, params);
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Visitor application not found for your tenant.' });
      }

      const richDetails = await VisitorPassHelper.fetchVisitorRichDetails(id);

      return res.json({
        success: true,
        data: {
          ...rows[0],
          qr_code_url: rows[0].qr_code || null,
          group_visitors: richDetails.group_visitors,
          materials: richDetails.materials,
          gate_logs: richDetails.gate_logs,
          clearance: VisitorPassHelper.evaluateGateClearance(rows[0]),
          timeline: richDetails.timeline
        }
      });
    } catch (error) {
      console.error('getTenantApplicationById error:', error);
      return res.status(500).json({ success: false, message: 'Failed to load application details.' });
    }
  }

  /**
   * GET /api/visitors/tenant/applications/:id/document
   */
  static async getTenantApplicationDocument(req, res) {
    try {
      const scope = resolveTenantScope(req);
      if (!scope.allowed) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      let query = "SELECT id_document_path FROM visitors WHERE id = ? AND destination_type = 'tenant' AND deleted_at IS NULL";
      const params = [req.params.id];
      if (scope.tenantId) {
        query += ' AND tenant_id = ?';
        params.push(scope.tenantId);
      }

      const [rows] = await db.execute(query, params);
      if (rows.length === 0 || !rows[0].id_document_path) {
        return res.status(404).json({ success: false, message: 'Document not found.' });
      }

      const safeFilename = path.basename(rows[0].id_document_path);
      const fullPath = path.resolve(PUBLIC_UPLOAD_DIR, safeFilename);
      if (!fullPath.startsWith(PUBLIC_UPLOAD_DIR) || !fs.existsSync(fullPath)) {
        return res.status(404).json({ success: false, message: 'Document file missing on server.' });
      }

      return res.sendFile(fullPath);
    } catch (error) {
      console.error('getTenantApplicationDocument error:', error);
      return res.status(500).json({ success: false, message: 'Failed to download document.' });
    }
  }

  /**
   * PUT /api/visitors/tenant/applications/:id/decision
   * Approve or reject a tenant visitor application (strictly scoped to tenant_id)
   */
  static async decideTenantApplication(req, res) {
    try {
      const scope = resolveTenantScope(req);
      if (!scope.allowed) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      const { id } = req.params;
      const { decision, reason, designated_gate, notes } = req.body || {};
      if (!['approve', 'reject'].includes(decision)) {
        return res.status(400).json({ success: false, message: 'Decision must be "approve" or "reject".' });
      }

      if (decision === 'reject' && (!reason || !String(reason).trim())) {
        return res.status(422).json({ success: false, message: 'A rejection reason is required.' });
      }

      let query = `
        SELECT v.*, t.name AS tenant_name, pu.email AS requester_email
        FROM visitors v
        LEFT JOIN tenants t ON v.tenant_id = t.id
        LEFT JOIN public_users pu ON v.public_user_id = pu.id
        WHERE v.id = ? AND v.destination_type = 'tenant' AND v.deleted_at IS NULL
      `;
      const params = [id];
      if (scope.tenantId) {
        query += ' AND v.tenant_id = ?';
        params.push(scope.tenantId);
      }

      const [rows] = await db.execute(query, params);
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Visitor application not found for your tenant.' });
      }
      const visitor = rows[0];

      if (['cancelled', 'checked_out'].includes(visitor.status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot update an application in "${visitor.status}" state.`
        });
      }

      if (decision === 'approve') {
        const qrCode = await generatePassQr(visitor);
        await db.execute(
          `UPDATE visitors
           SET status = 'approved',
               qr_code = ?,
               designated_gate = COALESCE(?, designated_gate),
               approved_by = ?,
               approved_at = NOW(),
               rejection_reason = NULL,
               updated_at = NOW()
           WHERE id = ?`,
          [qrCode, designated_gate || null, req.user.user_id, id]
        );

        await addTimelineEvent(
          id,
          'Approved by Tenant',
          `Approved by ${req.user.name || req.user.user_name} (${visitor.tenant_name || 'Tenant'}).${notes ? ` Note: ${notes}` : ''}`,
          visitor.tenant_name || 'Tenant Console',
          req.user.user_id
        );

        const targetEmail = visitor.email || visitor.requester_email;
        if (targetEmail) {
          EmailService.sendEmail(
            targetEmail,
            `EITPC Visit Approved — ${visitor.visitor_number}`,
            `Your visit to ${visitor.tenant_name} on ${String(visitor.visit_date).slice(0, 10)} has been approved. Present pass ${visitor.visitor_number} at ${designated_gate || visitor.designated_gate || 'Main Gate'}.`,
            `<p>Hello ${visitor.name},</p><p>Your visit request <strong>${visitor.visitor_number}</strong> to <strong>${visitor.tenant_name}</strong> has been <strong>approved</strong>.</p><p>Please sign in to the Public Visitor Portal to view and download your QR Turnstile Pass.</p>`
          ).catch(() => {});
        }

        return res.json({
          success: true,
          message: 'Visitor application approved and QR pass generated.',
          data: { id, status: 'approved', qr_code: qrCode }
        });
      }

      const rejectionReason = String(reason).trim();
      await db.execute(
        `UPDATE visitors
         SET status = 'rejected',
             rejection_reason = ?,
             updated_at = NOW()
         WHERE id = ?`,
        [rejectionReason, id]
      );

      await addTimelineEvent(
        id,
        'Rejected by Tenant',
        `Declined by ${req.user.name || req.user.user_name}: ${rejectionReason}`,
        visitor.tenant_name || 'Tenant Console',
        req.user.user_id
      );

      const targetEmail = visitor.email || visitor.requester_email;
      if (targetEmail) {
        EmailService.sendEmail(
          targetEmail,
          `EITPC Visit Application Update — ${visitor.visitor_number}`,
          `Your visit request ${visitor.visitor_number} to ${visitor.tenant_name} was declined. Reason: ${rejectionReason}`,
          `<p>Hello ${visitor.name},</p><p>Your visit request <strong>${visitor.visitor_number}</strong> to <strong>${visitor.tenant_name}</strong> was declined.</p><p><strong>Reason:</strong> ${rejectionReason}</p>`
        ).catch(() => {});
      }

      return res.json({
        success: true,
        message: 'Visitor application rejected.',
        data: { id, status: 'rejected', rejection_reason: rejectionReason }
      });
    } catch (error) {
      console.error('decideTenantApplication error:', error);
      return res.status(500).json({ success: false, message: 'Failed to process decision.' });
    }
  }

  // =========================================================================
  // 2. ITPC ADMINISTRATION VISITOR APPLICATIONS & LMS SERVICE DESK
  // =========================================================================

  /**
   * GET /api/visitors/itpc/applications
   */
  static async getItpcApplications(req, res) {
    try {
      if (!isItpcStaff(req)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Restricted to ITPC Administration & Security officers.'
        });
      }

      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
      const offset = (page - 1) * limit;

      const baseWhere = "WHERE v.deleted_at IS NULL AND v.destination_type = 'itpc_admin'";
      let whereClause = baseWhere;
      const params = [];

      const { search, status, lms_status, date_from, date_to } = req.query;

      if (status && status !== 'all') {
        if (status === 'pending') {
          whereClause += " AND v.status IN ('pending','pre_registered')";
        } else {
          whereClause += ' AND v.status = ?';
          params.push(status);
        }
      }
      if (lms_status && lms_status !== 'all') {
        whereClause += ' AND v.lms_status = ?';
        params.push(lms_status);
      }
      if (date_from) {
        whereClause += ' AND DATE(v.visit_date) >= ?';
        params.push(date_from);
      }
      if (date_to) {
        whereClause += ' AND DATE(v.visit_date) <= ?';
        params.push(date_to);
      }
      if (search && String(search).trim()) {
        const term = `%${String(search).trim()}%`;
        whereClause += ` AND (
          v.visitor_number LIKE ? OR v.name LIKE ? OR v.email LIKE ? OR v.phone LIKE ? OR
          v.company LIKE ? OR v.purpose LIKE ? OR v.lms_issue_code LIKE ? OR
          v.lms_appointment_code LIKE ? OR v.lms_officer_name LIKE ?
        )`;
        params.push(term, term, term, term, term, term, term, term, term);
      }

      const [kpiRows] = await db.execute(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN v.status IN ('pending','pre_registered') THEN 1 ELSE 0 END) AS pending,
           SUM(CASE WHEN v.status = 'approved' THEN 1 ELSE 0 END) AS approved,
           SUM(CASE WHEN v.status = 'checked_in' THEN 1 ELSE 0 END) AS checked_in,
           SUM(CASE WHEN v.lms_issue_code IS NOT NULL AND v.lms_issue_code <> '' THEN 1 ELSE 0 END) AS lms_synced,
           SUM(CASE WHEN v.lms_send_to_ceo = 1 THEN 1 ELSE 0 END) AS ceo_office
         FROM visitors v
         ${baseWhere}`
      );

      const [countRows] = await db.execute(
        `SELECT COUNT(*) AS total FROM visitors v ${whereClause}`,
        params
      );
      const total = Number(countRows[0]?.total || 0);

      const [rows] = await db.execute(
        `SELECT v.*,
                pu.full_name AS requester_name,
                pu.email AS requester_email,
                pu.phone AS requester_phone
         FROM visitors v
         LEFT JOIN public_users pu ON v.public_user_id = pu.id
         ${whereClause}
         ORDER BY
           CASE WHEN v.status IN ('pending','pre_registered') THEN 0 ELSE 1 END,
           v.created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      return res.json({
        success: true,
        data: {
          applications: rows,
          kpis: {
            total: Number(kpiRows[0]?.total || 0),
            pending: Number(kpiRows[0]?.pending || 0),
            approved: Number(kpiRows[0]?.approved || 0),
            checked_in: Number(kpiRows[0]?.checked_in || 0),
            lms_synced: Number(kpiRows[0]?.lms_synced || 0),
            ceo_office: Number(kpiRows[0]?.ceo_office || 0)
          },
          pagination: {
            total,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(total / limit))
          }
        }
      });
    } catch (error) {
      console.error('getItpcApplications error:', error);
      return res.status(500).json({ success: false, message: 'Failed to load ITPC visitor applications.' });
    }
  }

  /**
   * GET /api/visitors/itpc/applications/:id
   */
  static async getItpcApplicationById(req, res) {
    try {
      if (!isItpcStaff(req)) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      const { id } = req.params;
      const [rows] = await db.execute(
        `SELECT v.*,
                pu.full_name AS requester_name,
                pu.email AS requester_email,
                pu.phone AS requester_phone
         FROM visitors v
         LEFT JOIN public_users pu ON v.public_user_id = pu.id
         WHERE v.id = ? AND v.destination_type = 'itpc_admin' AND v.deleted_at IS NULL`,
        [id]
      );

      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'ITPC visitor application not found.' });
      }

      const record = rows[0];
      const richDetails = await VisitorPassHelper.fetchVisitorRichDetails(id);
      const timeline = richDetails.timeline;

      let lmsIssue = null;
      let lmsAppointment = null;
      if (record.lms_issue_code) {
        const lmsRes = await LmsServiceDeskService.getIssueByCode(record.lms_issue_code);
        if (lmsRes.success) {
          lmsIssue = lmsRes.data?.data || lmsRes.data;
          const summary = LmsHelper.extractIssueSummary(lmsRes.data);
          await db.execute(
            `UPDATE visitors
             SET lms_status = COALESCE(?, lms_status),
                 lms_queue_position = COALESCE(?, lms_queue_position),
                 lms_appointment_code = COALESCE(?, lms_appointment_code),
                 lms_last_synced_at = NOW()
             WHERE id = ?`,
            [summary.status, summary.queuePosition, summary.appointmentCode, id]
          );
          record.lms_status = summary.status || record.lms_status;
          record.lms_queue_position = summary.queuePosition ?? record.lms_queue_position;
          record.lms_appointment_code = summary.appointmentCode || record.lms_appointment_code;
        }
      }

      if (record.lms_appointment_code) {
        const apptRes = await LmsServiceDeskService.getAppointmentByCode(record.lms_appointment_code);
        if (apptRes.success) {
          lmsAppointment = apptRes.data?.data || apptRes.data;
        }
      }

      return res.json({
        success: true,
        data: {
          ...record,
          qr_code_url: record.qr_code || null,
          group_visitors: richDetails.group_visitors,
          materials: richDetails.materials,
          gate_logs: richDetails.gate_logs,
          clearance: VisitorPassHelper.evaluateGateClearance(record),
          timeline,
          lmsIssue,
          lmsAppointment
        }
      });
    } catch (error) {
      console.error('getItpcApplicationById error:', error);
      return res.status(500).json({ success: false, message: 'Failed to load ITPC application.' });
    }
  }

  /**
   * GET /api/visitors/itpc/applications/:id/document
   */
  static async getItpcApplicationDocument(req, res) {
    try {
      if (!isItpcStaff(req)) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      const [rows] = await db.execute(
        "SELECT id_document_path FROM visitors WHERE id = ? AND destination_type = 'itpc_admin' AND deleted_at IS NULL",
        [req.params.id]
      );
      if (rows.length === 0 || !rows[0].id_document_path) {
        return res.status(404).json({ success: false, message: 'Document not found.' });
      }

      const safeFilename = path.basename(rows[0].id_document_path);
      const fullPath = path.resolve(PUBLIC_UPLOAD_DIR, safeFilename);
      if (!fullPath.startsWith(PUBLIC_UPLOAD_DIR) || !fs.existsSync(fullPath)) {
        return res.status(404).json({ success: false, message: 'Document file missing on server.' });
      }

      return res.sendFile(fullPath);
    } catch (error) {
      console.error('getItpcApplicationDocument error:', error);
      return res.status(500).json({ success: false, message: 'Failed to download document.' });
    }
  }

  /**
   * PUT /api/visitors/itpc/applications/:id/decision
   */
  static async decideItpcApplication(req, res) {
    try {
      if (!isItpcStaff(req)) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      const { id } = req.params;
      const { decision, reason, designated_gate, notes } = req.body || {};
      if (!['approve', 'reject'].includes(decision)) {
        return res.status(400).json({ success: false, message: 'Decision must be "approve" or "reject".' });
      }
      if (decision === 'reject' && (!reason || !String(reason).trim())) {
        return res.status(422).json({ success: false, message: 'A rejection reason is required.' });
      }

      const [rows] = await db.execute(
        `SELECT v.*, pu.email AS requester_email
         FROM visitors v
         LEFT JOIN public_users pu ON v.public_user_id = pu.id
         WHERE v.id = ? AND v.destination_type = 'itpc_admin' AND v.deleted_at IS NULL`,
        [id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'ITPC visitor application not found.' });
      }
      const visitor = rows[0];

      if (decision === 'approve') {
        const qrCode = await generatePassQr(visitor);
        await db.execute(
          `UPDATE visitors
           SET status = 'approved',
               qr_code = ?,
               designated_gate = COALESCE(?, designated_gate),
               approved_by = ?,
               approved_at = NOW(),
               rejection_reason = NULL,
               updated_at = NOW()
           WHERE id = ?`,
          [qrCode, designated_gate || null, req.user.user_id, id]
        );

        await addTimelineEvent(
          id,
          'Approved by ITPC Administration',
          `Gate clearance approved by ${req.user.name || req.user.user_name}.${notes ? ` Note: ${notes}` : ''}`,
          'ITPC Administration Console',
          req.user.user_id
        );

        const targetEmail = visitor.email || visitor.requester_email;
        if (targetEmail) {
          EmailService.sendEmail(
            targetEmail,
            `EITPC Gate Pass Approved — ${visitor.visitor_number}`,
            `Your ITPC Administration visit (${visitor.visitor_number}) has been approved for gate entry.`,
            `<p>Hello ${visitor.name},</p><p>Your ITPC Administration visit application <strong>${visitor.visitor_number}</strong> has been <strong>approved</strong> for park entry.</p>`
          ).catch(() => {});
        }

        return res.json({
          success: true,
          message: 'ITPC visitor application approved and QR pass generated.',
          data: { id, status: 'approved', qr_code: qrCode }
        });
      }

      const rejectionReason = String(reason).trim();
      await db.execute(
        `UPDATE visitors SET status = 'rejected', rejection_reason = ?, updated_at = NOW() WHERE id = ?`,
        [rejectionReason, id]
      );
      await addTimelineEvent(
        id,
        'Declined by ITPC Administration',
        `Declined by ${req.user.name || req.user.user_name}: ${rejectionReason}`,
        'ITPC Administration Console',
        req.user.user_id
      );

      const targetEmail = visitor.email || visitor.requester_email;
      if (targetEmail) {
        EmailService.sendEmail(
          targetEmail,
          `EITPC Visit Application Update — ${visitor.visitor_number}`,
          `Your ITPC Administration visit (${visitor.visitor_number}) was declined. Reason: ${rejectionReason}`,
          `<p>Hello ${visitor.name},</p><p>Your ITPC Administration visit application <strong>${visitor.visitor_number}</strong> was declined.</p><p><strong>Reason:</strong> ${rejectionReason}</p>`
        ).catch(() => {});
      }

      return res.json({
        success: true,
        message: 'ITPC visitor application rejected.',
        data: { id, status: 'rejected', rejection_reason: rejectionReason }
      });
    } catch (error) {
      console.error('decideItpcApplication error:', error);
      return res.status(500).json({ success: false, message: 'Failed to process ITPC decision.' });
    }
  }

  /**
   * POST /api/visitors/itpc/applications/:id/sync-lms
   */
  static async syncItpcApplicationLms(req, res) {
    try {
      if (!isItpcStaff(req)) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      const { id } = req.params;
      const [rows] = await db.execute(
        "SELECT * FROM visitors WHERE id = ? AND destination_type = 'itpc_admin' AND deleted_at IS NULL",
        [id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'ITPC application not found.' });
      }
      const record = rows[0];

      if (record.lms_issue_code) {
        const lmsRes = await LmsServiceDeskService.getIssueByCode(record.lms_issue_code);
        if (!lmsRes.success) {
          return res.status(lmsRes.statusCode || 502).json({
            success: false,
            message: lmsRes.message,
            details: lmsRes.details || null
          });
        }
        const summary = LmsHelper.extractIssueSummary(lmsRes.data);
        await db.execute(
          `UPDATE visitors
           SET lms_status = ?, lms_queue_position = ?, lms_appointment_code = COALESCE(?, lms_appointment_code), lms_payload = ?, lms_last_synced_at = NOW()
           WHERE id = ?`,
          [summary.status, summary.queuePosition, summary.appointmentCode, JSON.stringify(lmsRes.data), id]
        );
        return res.json({
          success: true,
          message: 'Synchronized live status from LMS Service Desk.',
          data: lmsRes.data
        });
      }

      const lmsRes = await LmsServiceDeskService.createIssue({
        title: `${record.purpose_category || 'ITPC Visit'}: ${record.name}`,
        description: `${record.purpose}\nScheduled Date: ${String(record.visit_date).slice(0, 10)} ${record.arrival_time || ''}\nVMMS Reference: ${record.visitor_number}`,
        visitor_name: record.name,
        organization: record.company || 'Public Visitor',
        phone: record.phone,
        email: record.email,
        telegram: record.telegram || undefined,
        officer_id: !record.lms_send_to_ceo && record.lms_officer_id ? record.lms_officer_id : undefined,
        send_to_ceo: Boolean(record.lms_send_to_ceo),
        external_reference: record.visitor_number,
        notify_guest: true
      });

      if (!lmsRes.success) {
        return res.status(lmsRes.statusCode || 502).json({
          success: false,
          message: lmsRes.message,
          details: lmsRes.details || null
        });
      }

      const summary = LmsHelper.extractIssueSummary(lmsRes.data);
      await db.execute(
        `UPDATE visitors
         SET lms_issue_code = ?, lms_status = ?, lms_queue_position = ?, lms_appointment_code = ?, lms_payload = ?, lms_last_synced_at = NOW()
         WHERE id = ?`,
        [summary.code, summary.status || 'Pending', summary.queuePosition, summary.appointmentCode, JSON.stringify(lmsRes.data), id]
      );
      await addTimelineEvent(
        id,
        'LMS Ticket Dispatched',
        `Dispatched to LMS Service Desk (${summary.code || 'Registered'}) by ${req.user.name || req.user.user_name}.`,
        'ITPC Administration Console',
        req.user.user_id
      );

      return res.json({
        success: true,
        message: 'Application dispatched to LMS Service Desk.',
        data: lmsRes.data
      });
    } catch (error) {
      console.error('syncItpcApplicationLms error:', error);
      return res.status(500).json({ success: false, message: 'Failed to sync with LMS Service Desk.' });
    }
  }

  // Direct ITPC Administration LMS Service Desk Proxy Endpoints
  static async getLmsOfficers(req, res) {
    if (!isItpcStaff(req)) return res.status(403).json({ success: false, message: 'Access denied.' });
    const result = await LmsServiceDeskService.getOfficers(req.query);
    if (!result.success) return res.status(result.statusCode || 502).json(result);
    return res.json({ success: true, data: result.data });
  }

  static async listLmsIssues(req, res) {
    if (!isItpcStaff(req)) return res.status(403).json({ success: false, message: 'Access denied.' });
    const result = await LmsServiceDeskService.listIssues(req.query);
    if (!result.success) return res.status(result.statusCode || 502).json(result);
    return res.json({ success: true, data: result.data });
  }

  static async getLmsIssueByCode(req, res) {
    if (!isItpcStaff(req)) return res.status(403).json({ success: false, message: 'Access denied.' });
    const result = await LmsServiceDeskService.getIssueByCode(req.params.code, req.query);
    if (!result.success) return res.status(result.statusCode || 502).json(result);
    return res.json({ success: true, data: result.data });
  }

  static async listLmsAppointments(req, res) {
    if (!isItpcStaff(req)) return res.status(403).json({ success: false, message: 'Access denied.' });
    const result = await LmsServiceDeskService.listAppointments(req.query);
    if (!result.success) return res.status(result.statusCode || 502).json(result);
    return res.json({ success: true, data: result.data });
  }

  static async createLmsAppointment(req, res) {
    if (!isItpcStaff(req)) return res.status(403).json({ success: false, message: 'Access denied.' });
    const result = await LmsServiceDeskService.createAppointment(req.body);
    if (!result.success) return res.status(result.statusCode || 502).json(result);

    const summary = LmsHelper.extractAppointmentSummary(result.data);
    if (req.body?.visitor_id && summary.code) {
      await db.execute(
        'UPDATE visitors SET lms_appointment_code = ?, lms_last_synced_at = NOW() WHERE id = ?',
        [summary.code, req.body.visitor_id]
      );
    }

    return res.status(201).json({ success: true, data: result.data });
  }

  static async rescheduleLmsAppointment(req, res) {
    if (!isItpcStaff(req)) return res.status(403).json({ success: false, message: 'Access denied.' });
    const result = await LmsServiceDeskService.rescheduleAppointment(req.params.code, req.body);
    if (!result.success) return res.status(result.statusCode || 502).json(result);
    return res.json({ success: true, data: result.data });
  }

  static async cancelLmsAppointment(req, res) {
    if (!isItpcStaff(req)) return res.status(403).json({ success: false, message: 'Access denied.' });
    const result = await LmsServiceDeskService.cancelAppointment(req.params.code, req.body);
    if (!result.success) return res.status(result.statusCode || 502).json(result);
    return res.json({ success: true, data: result.data });
  }

  static async uploadLmsIssueAttachments(req, res) {
    if (!isItpcStaff(req)) return res.status(403).json({ success: false, message: 'Access denied.' });
    const result = await LmsServiceDeskService.uploadIssueAttachments(req.params.code, req.files || []);
    if (!result.success) return res.status(result.statusCode || 502).json(result);
    return res.json({ success: true, data: result.data });
  }
}

module.exports = VisitorWorkflowController;
