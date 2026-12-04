/**
 * Visitor Gate Pass & Check-In/Out Controller
 * Handles QR Code Scanning (Application QR + Printed Badge QR),
 * Schedule & Approval Clearance Verification, Detailed Dossier Inspection
 * (Group Visitors, IDs, Materials, Vehicle Plate & Parking),
 * Check-In + Printable Badge QR Generation, Check-Out, and Paginated Gate Logs.
 * Ethiopian IT Park Corporation - VMMS
 */

const fs = require('fs');
const path = require('path');
const db = require('../models/db');
const EmailService = require('../services/EmailService');
const VisitorPassHelper = require('../services/VisitorPassHelper');

const PUBLIC_UPLOAD_DIR = path.resolve(__dirname, '../uploads/public-ids');
const GATE_ROLES = new Set([1, 2, 5, 6, 9]);

function hasGateAccess(req) {
  return GATE_ROLES.has(Number(req.user?.role_id));
}

function generateBadgeNumber() {
  const eatNow = new Date(Date.now() + 3 * 3600000);
  const y = eatNow.getUTCFullYear();
  const m = String(eatNow.getUTCMonth() + 1).padStart(2, '0');
  const d = String(eatNow.getUTCDate()).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `EITPC-BG-${y}${m}${d}-${rand}`;
}

async function addTimelineEvent(visitorId, action, description, location, userId) {
  await db.execute(
    `INSERT INTO visitor_timeline (visitor_id, action, description, user_id, location, created_at)
     VALUES (?, ?, ?, ?, ?, NOW())`,
    [visitorId, action, description, userId || null, location || 'Gate Security Terminal']
  );
}

async function logGateEvent(visitorId, action, { gateName, badgeNumber, scheduleStatus, userId, notes }) {
  await db.execute(
    `INSERT INTO visitor_gate_logs
     (visitor_id, action, gate_name, badge_number, schedule_validation_status, performed_by, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
    [visitorId, action, gateName || 'Main Gate', badgeNumber || null, scheduleStatus || null, userId || null, notes || null]
  );
}

async function loadFullVisitorDossier(visitorId) {
  const [rows] = await db.execute(
    `SELECT v.*,
            t.name AS tenant_name,
            t.building AS tenant_building,
            t.floor AS tenant_floor,
            t.zone AS tenant_zone,
            e.name AS host_name,
            e.phone AS host_phone,
            e.email AS host_email,
            au.user_name AS approved_by_username,
            pu.full_name AS requester_name,
            pu.email AS requester_email,
            pu.phone AS requester_phone
     FROM visitors v
     LEFT JOIN tenants t ON v.tenant_id = t.id
     LEFT JOIN employees e ON v.host_id = e.employee_id
     LEFT JOIN users au ON v.approved_by = au.user_id
     LEFT JOIN public_users pu ON v.public_user_id = pu.id
     WHERE v.id = ? AND v.deleted_at IS NULL
     LIMIT 1`,
    [visitorId]
  );

  if (rows.length === 0) return null;
  const visitor = rows[0];
  const richDetails = await VisitorPassHelper.fetchVisitorRichDetails(visitor.id);
  const clearance = VisitorPassHelper.evaluateGateClearance(visitor);

  return {
    ...visitor,
    qr_code_url: visitor.qr_code || null,
    badge_qr_url: visitor.badge_qr_code || null,
    group_visitors: richDetails.group_visitors,
    materials: richDetails.materials,
    gate_logs: richDetails.gate_logs,
    timeline: richDetails.timeline,
    clearance
  };
}

function extractLookupTokens(rawCode) {
  const trimmed = String(rawCode || '').trim();
  const tokens = new Set();
  if (trimmed) tokens.add(trimmed);

  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        if (parsed.visitor_id) tokens.add(String(parsed.visitor_id).trim());
        if (parsed.visitor_number) tokens.add(String(parsed.visitor_number).trim());
        if (parsed.gate_pass_code) tokens.add(String(parsed.gate_pass_code).trim());
        if (parsed.badge_number) tokens.add(String(parsed.badge_number).trim());
        if (parsed.external_reference) tokens.add(String(parsed.external_reference).trim());
      }
    } catch {
      // Fallback to raw trimmed token
    }
  }

  return Array.from(tokens).filter(Boolean);
}

class VisitorGateController {
  /**
   * POST /api/visitors/gate-pass/scan
   * Scan Application QR / Printed Badge QR / Pass Code and return full application dossier + clearance decision
   */
  static async scanGatePass(req, res) {
    try {
      if (!hasGateAccess(req)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Restricted to Gate Security, Reception, and Admin officers.'
        });
      }

      const { code, gate_name } = req.body || {};
      const tokens = extractLookupTokens(code);
      if (tokens.length === 0) {
        return res.status(400).json({ success: false, message: 'QR code or pass reference is required.' });
      }

      let foundId = null;
      for (const tok of tokens) {
        const [rows] = await db.execute(
          `SELECT id
           FROM visitors
           WHERE deleted_at IS NULL
             AND (
               id = ? OR visitor_number = ? OR gate_pass_code = ? OR
               badge_number = ? OR lms_issue_code = ? OR lms_appointment_code = ? OR
               external_reference = ?
             )
           LIMIT 1`,
          [tok, tok, tok, tok, tok, tok, tok]
        );
        if (rows.length > 0) {
          foundId = rows[0].id;
          break;
        }
      }

      if (!foundId) {
        return res.status(404).json({
          success: false,
          message: 'Visitor pass or QR code was not found in the registry.'
        });
      }

      const dossier = await loadFullVisitorDossier(foundId);
      await logGateEvent(foundId, 'scan_lookup', {
        gateName: gate_name || 'Main Gate',
        badgeNumber: dossier.badge_number,
        scheduleStatus: dossier.clearance?.clearance_code,
        userId: req.user?.user_id,
        notes: `Scanned at ${gate_name || 'Main Gate'} (${dossier.clearance?.clearance_label || dossier.status})`
      });

      const updatedDossier = await loadFullVisitorDossier(foundId);

      return res.json({
        success: true,
        message: updatedDossier.clearance?.clearance_label || 'Pass scanned',
        data: updatedDossier
      });
    } catch (error) {
      console.error('scanGatePass error:', error);
      return res.status(500).json({ success: false, message: 'Failed to scan gate pass.' });
    }
  }

  /**
   * POST /api/visitors/gate-pass/:id/checkin
   * Enforce Approved + Schedule eligibility, check in visitor + group + materials, generate Badge QR
   */
  static async checkInGatePass(req, res) {
    try {
      if (!hasGateAccess(req)) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      const { id } = req.params;
      const {
        gate_name,
        temperature,
        assigned_parking_slot,
        notes,
        verified_member_ids,
        checked_in_material_ids
      } = req.body || {};

      const existing = await loadFullVisitorDossier(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Visitor application not found.' });
      }

      if (!existing.clearance?.can_check_in) {
        await logGateEvent(id, 'entry_denied', {
          gateName: gate_name || existing.designated_gate || 'Main Gate',
          badgeNumber: existing.badge_number,
          scheduleStatus: existing.clearance?.clearance_code,
          userId: req.user?.user_id,
          notes: `Check-in blocked: ${existing.clearance?.schedule_message || existing.clearance?.clearance_label}`
        });

        return res.status(400).json({
          success: false,
          message: existing.clearance?.schedule_message || existing.clearance?.clearance_label || 'Visitor is not eligible for check-in.',
          data: { clearance: existing.clearance }
        });
      }

      const gateLabel = String(gate_name || existing.designated_gate || 'Gate 1 - Main Entrance').trim();
      const badgeNumber = existing.badge_number || generateBadgeNumber();
      const gatePassCode = existing.gate_pass_code || VisitorPassHelper.generateGatePassCode(existing.visitor_number);

      const appQrCode =
        existing.qr_code ||
        (await VisitorPassHelper.generateApplicationQrDataUrl({
          ...existing,
          gate_pass_code: gatePassCode
        }));

      const badgeQrCode = await VisitorPassHelper.generateBadgeQrDataUrl(
        { ...existing, gate_pass_code: gatePassCode },
        badgeNumber
      );

      const combinedNotes = [
        assigned_parking_slot ? `Assigned Parking: ${String(assigned_parking_slot).trim()}` : null,
        notes ? String(notes).trim() : null
      ]
        .filter(Boolean)
        .join(' | ');

      await db.execute(
        `UPDATE visitors
         SET status = 'checked_in',
             check_in_time = NOW(),
             check_in_gate = ?,
             temperature = ?,
             check_in_notes = ?,
             badge_number = ?,
             gate_pass_code = ?,
             qr_code = ?,
             badge_qr_code = ?,
             badge_printed_at = NOW(),
             badge_printed_by = ?,
             updated_at = NOW()
         WHERE id = ? AND deleted_at IS NULL`,
        [
          gateLabel,
          temperature ? String(temperature).trim() : null,
          combinedNotes || null,
          badgeNumber,
          gatePassCode,
          appQrCode,
          badgeQrCode,
          req.user?.user_id || null,
          id
        ]
      );

      // Update group visitors check-in status
      if (Array.isArray(verified_member_ids) && verified_member_ids.length > 0) {
        const cleanIds = verified_member_ids.map((m) => parseInt(m, 10)).filter((n) => Number.isInteger(n));
        if (cleanIds.length > 0) {
          const placeholders = cleanIds.map(() => '?').join(',');
          await db.execute(
            `UPDATE visitor_group_members SET check_in_status = 'checked_in' WHERE visitor_id = ? AND id IN (${placeholders})`,
            [id, ...cleanIds]
          );
        }
      } else {
        await db.execute(
          `UPDATE visitor_group_members SET check_in_status = 'checked_in' WHERE visitor_id = ?`,
          [id]
        );
      }

      // Update visitor materials gate_status
      if (Array.isArray(checked_in_material_ids) && checked_in_material_ids.length > 0) {
        const cleanMatIds = checked_in_material_ids.map((m) => parseInt(m, 10)).filter((n) => Number.isInteger(n));
        if (cleanMatIds.length > 0) {
          const placeholders = cleanMatIds.map(() => '?').join(',');
          await db.execute(
            `UPDATE visitor_materials SET gate_status = 'checked_in' WHERE visitor_id = ? AND id IN (${placeholders})`,
            [id, ...cleanMatIds]
          );
        }
      } else {
        await db.execute(
          `UPDATE visitor_materials SET gate_status = 'checked_in' WHERE visitor_id = ?`,
          [id]
        );
      }

      await logGateEvent(id, 'check_in', {
        gateName: gateLabel,
        badgeNumber,
        scheduleStatus: existing.clearance?.schedule_status || 'ON_SCHEDULE',
        userId: req.user?.user_id,
        notes: combinedNotes || `Checked in by ${req.user?.name || req.user?.user_name || 'Security Officer'}`
      });

      await addTimelineEvent(
        id,
        'Checked In at Gate',
        `Admitted via ${gateLabel}. Official Badge ${badgeNumber} issued.${assigned_parking_slot ? ` Parking: ${assigned_parking_slot}.` : ''}`,
        gateLabel,
        req.user?.user_id
      );

      // Non-blocking notifications to tenant staff & visitor
      if (existing.tenant_id) {
        db.execute(`SELECT user_id FROM users WHERE tenant_id = ? AND status = 'active'`, [existing.tenant_id])
          .then(([staff]) => {
            for (const s of staff) {
              db.execute(
                `INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'success')`,
                [s.user_id, `Visitor Checked In (${existing.visitor_number})`, `${existing.name} has checked in at ${gateLabel} (Badge ${badgeNumber}).`]
              ).catch(() => {});
            }
          })
          .catch(() => {});
      }

      const targetEmail = existing.email || existing.requester_email;
      if (targetEmail) {
        EmailService.sendEmail(
          targetEmail,
          `EITPC Checked In — Badge ${badgeNumber}`,
          `You have checked in at ${gateLabel} for ${existing.tenant_name || 'ITPC Administration'}. Badge ID: ${badgeNumber}.`,
          `<p>Hello ${existing.name},</p><p>You have been checked in at <strong>${gateLabel}</strong>. Your official Gate Badge ID is <strong>${badgeNumber}</strong>.</p>`
        ).catch(() => {});
      }

      const updatedDossier = await loadFullVisitorDossier(id);
      return res.json({
        success: true,
        message: `Visitor checked in successfully. Badge ${badgeNumber} ready to print.`,
        data: updatedDossier
      });
    } catch (error) {
      console.error('checkInGatePass error:', error);
      return res.status(500).json({ success: false, message: 'Failed to complete gate check-in.' });
    }
  }

  /**
   * POST /api/visitors/gate-pass/:id/checkout
   * Check out visitor by scanning Badge QR or Application QR
   */
  static async checkOutGatePass(req, res) {
    try {
      if (!hasGateAccess(req)) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      const { id } = req.params;
      const { gate_name, notes, badge_returned = true, returned_material_ids } = req.body || {};

      const existing = await loadFullVisitorDossier(id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Visitor application not found.' });
      }

      if (existing.status !== 'checked_in') {
        return res.status(400).json({
          success: false,
          message: `Cannot check out visitor when status is "${existing.status}". Visitor must be checked in first.`
        });
      }

      const gateLabel = String(gate_name || existing.check_in_gate || existing.designated_gate || 'Gate 1 - Main Entrance').trim();
      const checkoutNotes = [
        badge_returned ? 'Badge returned' : 'Badge not returned',
        notes ? String(notes).trim() : null
      ]
        .filter(Boolean)
        .join(' | ');

      await db.execute(
        `UPDATE visitors
         SET status = 'checked_out',
             check_out_time = NOW(),
             check_out_gate = ?,
             check_out_notes = ?,
             actual_duration = GREATEST(0, COALESCE(TIMESTAMPDIFF(MINUTE, check_in_time, NOW()), 0)),
             updated_at = NOW()
         WHERE id = ? AND deleted_at IS NULL`,
        [gateLabel, checkoutNotes, id]
      );

      await db.execute(
        `UPDATE visitor_group_members SET check_in_status = 'checked_out' WHERE visitor_id = ?`,
        [id]
      );

      if (Array.isArray(returned_material_ids) && returned_material_ids.length > 0) {
        const cleanIds = returned_material_ids.map((m) => parseInt(m, 10)).filter((n) => Number.isInteger(n));
        if (cleanIds.length > 0) {
          const placeholders = cleanIds.map(() => '?').join(',');
          await db.execute(
            `UPDATE visitor_materials SET gate_status = 'checked_out' WHERE visitor_id = ? AND id IN (${placeholders})`,
            [id, ...cleanIds]
          );
        }
      } else {
        await db.execute(
          `UPDATE visitor_materials SET gate_status = 'checked_out' WHERE visitor_id = ?`,
          [id]
        );
      }

      await logGateEvent(id, 'check_out', {
        gateName: gateLabel,
        badgeNumber: existing.badge_number,
        scheduleStatus: 'COMPLETED',
        userId: req.user?.user_id,
        notes: checkoutNotes
      });

      await addTimelineEvent(
        id,
        'Checked Out at Gate',
        `Departed via ${gateLabel}. ${checkoutNotes}.`,
        gateLabel,
        req.user?.user_id
      );

      const updatedDossier = await loadFullVisitorDossier(id);
      return res.json({
        success: true,
        message: 'Visitor checked out successfully.',
        data: updatedDossier
      });
    } catch (error) {
      console.error('checkOutGatePass error:', error);
      return res.status(500).json({ success: false, message: 'Failed to complete gate check-out.' });
    }
  }

  /**
   * POST /api/visitors/gate-pass/:id/badge-printed
   */
  static async markBadgePrinted(req, res) {
    try {
      if (!hasGateAccess(req)) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }
      const { id } = req.params;
      const { gate_name } = req.body || {};

      const [rows] = await db.execute(
        'SELECT id, badge_number FROM visitors WHERE id = ? AND deleted_at IS NULL LIMIT 1',
        [id]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Visitor not found.' });
      }

      await db.execute(
        'UPDATE visitors SET badge_printed_at = NOW(), badge_printed_by = ? WHERE id = ?',
        [req.user?.user_id || null, id]
      );

      await logGateEvent(id, 'badge_printed', {
        gateName: gate_name || 'Main Gate',
        badgeNumber: rows[0].badge_number,
        scheduleStatus: 'PRINTED',
        userId: req.user?.user_id,
        notes: `Gate pass badge ${rows[0].badge_number || ''} printed`
      });

      return res.json({ success: true, message: 'Badge print logged.' });
    } catch (error) {
      console.error('markBadgePrinted error:', error);
      return res.status(500).json({ success: false, message: 'Failed to log badge print.' });
    }
  }

  /**
   * GET /api/visitors/gate-pass/:id/document
   * Stream visitor uploaded ID document for Gate Security inspection
   */
  static async getGatePassDocument(req, res) {
    try {
      if (!hasGateAccess(req)) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      const [rows] = await db.execute(
        'SELECT id_document_path FROM visitors WHERE id = ? AND deleted_at IS NULL LIMIT 1',
        [req.params.id]
      );
      if (rows.length === 0 || !rows[0].id_document_path) {
        return res.status(404).json({ success: false, message: 'ID document not found.' });
      }

      const safeFilename = path.basename(rows[0].id_document_path);
      const fullPath = path.resolve(PUBLIC_UPLOAD_DIR, safeFilename);
      if (!fullPath.startsWith(PUBLIC_UPLOAD_DIR) || !fs.existsSync(fullPath)) {
        return res.status(404).json({ success: false, message: 'Document file missing on server.' });
      }

      return res.sendFile(fullPath);
    } catch (error) {
      console.error('getGatePassDocument error:', error);
      return res.status(500).json({ success: false, message: 'Failed to load ID document.' });
    }
  }

  /**
   * GET /api/visitors/gate-pass/activity
   * Paginated, searchable, filterable Gate Pass Queue + Recent Gate Logs
   */
  static async getGatePassActivity(req, res) {
    try {
      if (!hasGateAccess(req)) {
        return res.status(403).json({ success: false, message: 'Access denied.' });
      }

      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
      const offset = (page - 1) * limit;

      let whereClause = 'WHERE v.deleted_at IS NULL';
      const params = [];

      const { search, status, destination_type, date } = req.query;

      if (status && status !== 'all') {
        if (status === 'pending') {
          whereClause += " AND v.status IN ('pending','pre_registered')";
        } else {
          whereClause += ' AND v.status = ?';
          params.push(status);
        }
      }

      if (destination_type && destination_type !== 'all') {
        whereClause += ' AND v.destination_type = ?';
        params.push(destination_type);
      }

      if (date) {
        whereClause += ' AND DATE(v.visit_date) = ?';
        params.push(date);
      }

      if (search && String(search).trim()) {
        const term = `%${String(search).trim()}%`;
        whereClause += ` AND (
          v.visitor_number LIKE ? OR v.badge_number LIKE ? OR v.gate_pass_code LIKE ? OR
          v.name LIKE ? OR v.company LIKE ? OR v.phone LIKE ? OR
          v.id_number LIKE ? OR v.vehicle_registration LIKE ? OR t.name LIKE ?
        )`;
        params.push(term, term, term, term, term, term, term, term, term);
      }

      const todayEat = VisitorPassHelper.getTodayEatDate();
      const [kpiRows] = await db.execute(
        `SELECT
           SUM(CASE WHEN v.status IN ('approved','pre_registered') AND DATE(v.visit_date) = ? THEN 1 ELSE 0 END) AS expected_today,
           SUM(CASE WHEN v.status = 'checked_in' THEN 1 ELSE 0 END) AS checked_in_now,
           SUM(CASE WHEN v.status = 'checked_out' AND DATE(v.check_out_time) = ? THEN 1 ELSE 0 END) AS checked_out_today,
           SUM(CASE WHEN v.status = 'pending' THEN 1 ELSE 0 END) AS pending_approval
         FROM visitors v
         WHERE v.deleted_at IS NULL`,
        [todayEat, todayEat]
      );

      const [countRows] = await db.execute(
        `SELECT COUNT(*) AS total
         FROM visitors v
         LEFT JOIN tenants t ON v.tenant_id = t.id
         ${whereClause}`,
        params
      );
      const total = Number(countRows[0]?.total || 0);

      const [visitors] = await db.execute(
        `SELECT v.id, v.visitor_number, v.gate_pass_code, v.badge_number, v.name, v.company,
                v.phone, v.id_type, v.id_number, v.destination_type, v.status,
                v.visit_date, v.arrival_time, v.departure_time, v.is_overnight,
                v.designated_gate, v.vehicle_registration, v.parking_requested, v.parking_zone,
                v.check_in_time, v.check_out_time, v.declared_equipment,
                t.name AS tenant_name,
                (SELECT COUNT(*) FROM visitor_group_members vgm WHERE vgm.visitor_id = v.id) AS visitors_count,
                (SELECT COUNT(*) FROM visitor_materials vm WHERE vm.visitor_id = v.id) AS materials_count
         FROM visitors v
         LEFT JOIN tenants t ON v.tenant_id = t.id
         ${whereClause}
         ORDER BY
           CASE
             WHEN v.status = 'checked_in' THEN 0
             WHEN v.status = 'approved' AND DATE(v.visit_date) = '${todayEat}' THEN 1
             WHEN v.status = 'approved' THEN 2
             ELSE 3
           END,
           v.visit_date DESC,
           v.created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      const [recentLogs] = await db.execute(
        `SELECT vgl.*, v.name AS visitor_name, v.visitor_number, v.company, u.user_name AS officer_name
         FROM visitor_gate_logs vgl
         INNER JOIN visitors v ON vgl.visitor_id = v.id
         LEFT JOIN users u ON vgl.performed_by = u.user_id
         ORDER BY vgl.created_at DESC
         LIMIT 20`
      );

      return res.json({
        success: true,
        data: {
          visitors: visitors.map((v) => ({
            ...v,
            clearance: VisitorPassHelper.evaluateGateClearance(v)
          })),
          recentLogs,
          kpis: {
            expected_today: Number(kpiRows[0]?.expected_today || 0),
            checked_in_now: Number(kpiRows[0]?.checked_in_now || 0),
            checked_out_today: Number(kpiRows[0]?.checked_out_today || 0),
            pending_approval: Number(kpiRows[0]?.pending_approval || 0)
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
      console.error('getGatePassActivity error:', error);
      return res.status(500).json({ success: false, message: 'Failed to load gate pass activity.' });
    }
  }
}

module.exports = VisitorGateController;
