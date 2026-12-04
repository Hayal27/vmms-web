/**
 * Public Visitor Request Controller
 * Handles Tenant Visit Requests & ITPC Administration / LMS Service Desk Requests
 * Ethiopian IT Park Corporation - VMMS
 */

const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const EmailService = require('../services/EmailService');
const LmsServiceDeskService = require('../services/LmsServiceDeskService');
const { LmsServiceDeskService: LmsHelper } = require('../services/LmsServiceDeskService');
const VisitorPassHelper = require('../services/VisitorPassHelper');

const PUBLIC_UPLOAD_DIR = path.resolve(__dirname, '../uploads/public-ids');

const ALLOWED_ID_TYPES = new Set([
  'national_id',
  'fayda_id',
  'passport',
  'driving_license',
  'diplomatic',
  'other'
]);

function getTodayEatDate() {
  const eatNow = new Date(Date.now() + 3 * 3600000);
  const y = eatNow.getUTCFullYear();
  const m = String(eatNow.getUTCMonth() + 1).padStart(2, '0');
  const d = String(eatNow.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function calculateLeadTimeEAT(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const dateMatch = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const timeMatch = String(timeStr).match(/^([01]\d|2[0-3]):([0-5]\d)/);
  if (!dateMatch || !timeMatch) return null;

  const year = parseInt(dateMatch[1], 10);
  const month = parseInt(dateMatch[2], 10);
  const day = parseInt(dateMatch[3], 10);
  const hours = parseInt(timeMatch[1], 10);
  const minutes = parseInt(timeMatch[2], 10);

  const scheduledUtcMs = Date.UTC(year, month - 1, day, hours - 3, minutes, 0);
  return Math.floor((scheduledUtcMs - Date.now()) / 60000);
}

async function generateVisitorNumber(prefix = 'VIS') {
  const eatNow = new Date(Date.now() + 3 * 3600000);
  const y = eatNow.getUTCFullYear();
  const m = String(eatNow.getUTCMonth() + 1).padStart(2, '0');
  const d = String(eatNow.getUTCDate()).padStart(2, '0');
  const datePart = `${y}${m}${d}`;
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  const [countRows] = await db.execute(
    'SELECT COUNT(*) AS cnt FROM visitors WHERE DATE(created_at) = CURDATE()'
  );
  const seq = String((countRows[0]?.cnt || 0) + 1).padStart(4, '0');
  return `${prefix}-${datePart}-${seq}-${suffix}`;
}

async function addTimelineEvent(visitorId, action, description, location = 'Public Portal', userId = null) {
  await db.execute(
    `INSERT INTO visitor_timeline (visitor_id, action, description, user_id, location, created_at)
     VALUES (?, ?, ?, ?, ?, NOW())`,
    [visitorId, action, description, userId, location]
  );
}

async function notifyTenantStaff(tenantId, title, message) {
  try {
    const [staff] = await db.execute(
      `SELECT user_id FROM users WHERE tenant_id = ? AND status = 'active'`,
      [tenantId]
    );
    for (const u of staff) {
      await db.execute(
        `INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'info')`,
        [u.user_id, title, message]
      );
    }
  } catch (err) {
    console.warn('Tenant notification insert skipped:', err.message);
  }
}

async function notifyItpcAdmins(title, message) {
  try {
    const [admins] = await db.execute(
      `SELECT user_id FROM users WHERE role_id IN (1, 2) AND status = 'active'`
    );
    for (const u of admins) {
      await db.execute(
        `INSERT INTO notifications (user_id, title, message, type) VALUES (?, ?, ?, 'info')`,
        [u.user_id, title, message]
      );
    }
  } catch (err) {
    console.warn('ITPC admin notification insert skipped:', err.message);
  }
}

class PublicRequestController {
  /**
   * GET /api/public/requests/tenants-hosts
   * Public directory of active ITPC tenant companies and their host employees
   */
  static async getTenantsAndHosts(req, res) {
    try {
      const [tenants] = await db.execute(
        `SELECT id, tenant_code, name, company_name, business_type, zone, category, building, floor, unit, status
         FROM tenants
         WHERE deleted_at IS NULL AND status IN ('active', 'pending')
         ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END, name ASC`
      );

      const [employees] = await db.execute(
        `SELECT employee_id, name, email, tenant_id, department_id
         FROM employees
         WHERE is_active = 1 AND tenant_id IS NOT NULL
         ORDER BY name ASC`
      );

      return res.json({
        success: true,
        data: { tenants, employees }
      });
    } catch (error) {
      console.error('getTenantsAndHosts error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to load park tenants and hosts directory.'
      });
    }
  }

  /**
   * GET /api/public/requests/lms/officers
   * Fetch paginated list of ITPC desks, officers & CEO office with live queue depth from LMS
   */
  static async getLmsOfficers(req, res) {
    const result = await LmsServiceDeskService.getOfficers(req.query);
    if (!result.success) {
      return res.status(result.statusCode || 502).json({
        success: false,
        message: result.message,
        details: result.details || null
      });
    }
    return res.json({
      success: true,
      data: result.data
    });
  }

  /**
   * POST /api/public/requests
   * Submit a new visit application for EITHER:
   *   1) destination_type = 'itpc_admin' -> Stored in VMMS + Dispatched to LMS Service Desk Open API
   *   2) destination_type = 'tenant'     -> Stored in VMMS & routed to Tenant Company account
   */
  static async createVisitorRequest(req, res) {
    try {
      const publicUserId = req.publicUser.public_user_id;
      const idempotencyKey = req.header('X-Idempotency-Key')?.trim();

      // Check idempotency cache first
      if (idempotencyKey) {
        const [idemRows] = await db.execute(
          'SELECT response_json FROM public_request_idempotency WHERE public_user_id = ? AND idempotency_key = ?',
          [publicUserId, idempotencyKey]
        );
        if (idemRows.length > 0 && idemRows[0].response_json) {
          res.setHeader('X-Cache', 'HIT');
          return res.status(200).json(JSON.parse(idemRows[0].response_json));
        }
      }

      const [userRows] = await db.execute('SELECT * FROM public_users WHERE id = ?', [publicUserId]);
      if (userRows.length === 0) {
        return res.status(401).json({ success: false, message: 'Requester account not found.' });
      }
      const requester = userRows[0];

      const body = req.body || {};
      const destinationType = body.destination_type === 'itpc_admin' ? 'itpc_admin' : 'tenant';
      const isSelfVisit = body.is_self_visit === '1' || body.is_self_visit === 'true' || body.is_self_visit === true;

      const visitorName = isSelfVisit
        ? requester.full_name
        : String(body.visitor_name || '').trim();
      const visitorEmail = isSelfVisit
        ? requester.email
        : String(body.visitor_email || requester.email || '').trim().toLowerCase();
      const visitorPhone = isSelfVisit
        ? String(body.visitor_phone || requester.phone || '').trim()
        : String(body.visitor_phone || '').trim();
      const visitorCompany = String(body.visitor_company || requester.organization || '').trim();
      const telegram = String(body.telegram || '').trim();

      if (!visitorName) {
        return res.status(422).json({ success: false, message: 'Visitor full name is required.' });
      }
      if (!visitorPhone) {
        return res.status(422).json({
          success: false,
          message: 'Visitor phone number is required. Please update your profile phone or enter it.'
        });
      }

      const idType = ALLOWED_ID_TYPES.has(body.id_type) ? body.id_type : 'national_id';
      const idNumber = String(body.id_number || '').trim();
      if (!idNumber) {
        return res.status(422).json({ success: false, message: 'Identification number is required.' });
      }

      const visitDate = String(body.visit_date || '').trim();
      const arrivalTime = String(body.arrival_time || '').trim();
      const departureTime = String(body.departure_time || '').trim();
      const purpose = String(body.purpose || '').trim();
      const purposeCategory = String(body.purpose_category || 'Business Meeting').trim();
      const accessCategory = String(body.access_category || 'General Visitor').trim();
      const isOvernight = body.is_overnight === '1' || body.is_overnight === 'true' || body.is_overnight === true ? 1 : 0;
      const buildingWing = String(body.building_wing || '').trim();
      const designatedGate = String(body.designated_gate || 'Gate 1 - Main Entrance').trim();
      const declaredEquipment = String(body.declared_equipment || '').trim();
      const specialNotes = String(body.special_notes || '').trim();
      const vehicleRegistration = String(body.vehicle_registration || '').trim().toUpperCase();
      const vehicleDetails = String(body.vehicle_details || '').trim();
      const parkingRequested =
        body.parking_requested === '1' ||
        body.parking_requested === 'true' ||
        body.parking_requested === true
          ? 1
          : 0;
      const parkingZone = parkingRequested ? String(body.parking_zone || 'Visitor Parking Lot A').trim() : null;

      if (parkingRequested && !vehicleRegistration) {
        return res.status(422).json({
          success: false,
          message: 'Vehicle plate number is required when requesting a parking space.'
        });
      }

      const groupMembers = VisitorPassHelper.sanitizeGroupVisitors(body.group_visitors, {
        full_name: visitorName,
        organization: visitorCompany || null,
        phone: visitorPhone,
        email: visitorEmail || requester.email,
        id_type: idType,
        id_number: idNumber
      });

      const materials = VisitorPassHelper.sanitizeVisitorMaterials(body.materials);
      const combinedEquipment = VisitorPassHelper.buildMaterialsSummary(materials, declaredEquipment);

      if (!visitDate || !/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) {
        return res.status(422).json({ success: false, message: 'Valid Gregorian visit date (YYYY-MM-DD) is required.' });
      }
      if (visitDate < getTodayEatDate()) {
        return res.status(422).json({ success: false, message: 'Visit date cannot be in the past.' });
      }
      if (!arrivalTime || !/^\d{2}:\d{2}/.test(arrivalTime)) {
        return res.status(422).json({ success: false, message: 'Valid arrival time (HH:mm) is required.' });
      }
      const leadMinutes = calculateLeadTimeEAT(visitDate, arrivalTime);
      if (leadMinutes !== null && leadMinutes < 120) {
        return res.status(422).json({
          success: false,
          message: `Requests must be scheduled at least 120 minutes (2 hours) in advance (EAT). Current lead time: ${leadMinutes} min.`
        });
      }
      if (!purpose) {
        return res.status(422).json({ success: false, message: 'Visit purpose description is required.' });
      }

      // If requester completed phone here and had none saved on Google profile, save it
      if (isSelfVisit && !requester.phone && visitorPhone) {
        await db.execute('UPDATE public_users SET phone = ? WHERE id = ?', [visitorPhone, publicUserId]);
      }

      let tenantId = null;
      let tenantName = 'Ethiopian IT Park Corporation (Administration)';
      let hostId = null;
      let assignedApprover = { name: 'ITPC Service Desk', role: 'ITPC Administration' };

      if (destinationType === 'tenant') {
        tenantId = parseInt(body.tenant_id, 10);
        if (!tenantId) {
          return res.status(422).json({ success: false, message: 'Please select a destination tenant company.' });
        }
        const [tenantRows] = await db.execute(
          'SELECT id, name, building, floor, contact_person FROM tenants WHERE id = ? AND deleted_at IS NULL',
          [tenantId]
        );
        if (tenantRows.length === 0) {
          return res.status(404).json({ success: false, message: 'Selected tenant company was not found.' });
        }
        tenantName = tenantRows[0].name;
        assignedApprover = {
          name: tenantRows[0].contact_person || `${tenantName} Approver`,
          role: 'Tenant Manager'
        };

        if (body.host_id) {
          const parsedHostId = parseInt(body.host_id, 10);
          const [hostRows] = await db.execute(
            'SELECT employee_id, name FROM employees WHERE employee_id = ? AND tenant_id = ? AND is_active = 1',
            [parsedHostId, tenantId]
          );
          if (hostRows.length > 0) {
            hostId = hostRows[0].employee_id;
            assignedApprover = { name: hostRows[0].name, role: 'Host Officer' };
          }
        }
      }

      const visitorId = uuidv4();
      const prefix = destinationType === 'itpc_admin' ? 'ITPC' : 'VIS';
      const visitorNumber = await generateVisitorNumber(prefix);
      const gatePassCode = VisitorPassHelper.generateGatePassCode(visitorNumber);
      const idDocumentPath = req.file ? req.file.filename : null;

      const qrCodeDataUrl = await VisitorPassHelper.generateApplicationQrDataUrl({
        id: visitorId,
        visitor_number: visitorNumber,
        gate_pass_code: gatePassCode,
        destination_type: destinationType,
        tenant_id: tenantId
      });

      const lmsOfficerId = body.lms_officer_id ? String(body.lms_officer_id).trim() : null;
      const lmsOfficerName = body.lms_officer_name ? String(body.lms_officer_name).trim() : null;
      const lmsSendToCeo =
        body.send_to_ceo === '1' || body.send_to_ceo === 'true' || body.send_to_ceo === true ? 1 : 0;

      if (destinationType === 'itpc_admin') {
        assignedApprover = {
          name: lmsSendToCeo ? 'ITPC CEO Office' : (lmsOfficerName || 'ITPC Administration Desk'),
          role: 'LMS Service Desk'
        };
      }

      await db.execute(
        `INSERT INTO visitors (
          id, public_user_id, visitor_number, gate_pass_code, qr_code, name, email, phone, telegram, company,
          id_number, id_type, id_document_path, purpose, host_id, tenant_id,
          destination_type, is_self_visit, status, visit_date, arrival_time, departure_time,
          is_overnight, access_category, purpose_category, building_wing, designated_gate,
          vehicle_registration, parking_requested, parking_zone, vehicle_details,
          declared_equipment, special_notes, external_reference,
          lms_officer_id, lms_officer_name, lms_send_to_ceo, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          visitorId,
          publicUserId,
          visitorNumber,
          gatePassCode,
          qrCodeDataUrl,
          visitorName,
          visitorEmail || null,
          visitorPhone,
          telegram || null,
          visitorCompany || null,
          idNumber,
          idType,
          idDocumentPath,
          purpose,
          hostId,
          tenantId,
          destinationType,
          isSelfVisit ? 1 : 0,
          visitDate,
          arrivalTime,
          departureTime || null,
          isOvernight,
          accessCategory,
          purposeCategory,
          buildingWing || null,
          designatedGate,
          vehicleRegistration || null,
          parkingRequested,
          parkingZone,
          vehicleDetails || null,
          combinedEquipment,
          specialNotes || null,
          visitorNumber,
          lmsOfficerId,
          lmsOfficerName,
          lmsSendToCeo
        ]
      );

      await VisitorPassHelper.persistVisitorDetails(visitorId, groupMembers, materials);

      await addTimelineEvent(
        visitorId,
        'Application Submitted',
        destinationType === 'itpc_admin'
          ? `ITPC Administration visit application submitted (${visitorNumber}) and routed to LMS Service Desk.`
          : `Tenant visit application submitted (${visitorNumber}) for ${tenantName}.`,
        'Public Visitor Portal'
      );

      // Integration with Letter Management System (LMS) Service Desk Open API for ITPC Admin applications
      let lmsIssueCode = null;
      let lmsAppointmentCode = null;
      let lmsStatus = null;
      let lmsQueuePosition = null;
      let lmsSyncError = null;
      let lmsSynced = false;

      if (destinationType === 'itpc_admin') {
        const issueTitle = String(body.lms_title || `${purposeCategory}: ${visitorName}`).slice(0, 180);
        const issueDescription = [
          purpose,
          `Scheduled Date: ${visitDate} (${arrivalTime}${departureTime ? ` - ${departureTime}` : ''} EAT)`,
          `Primary ID: ${idType.toUpperCase()} ${idNumber}`,
          groupMembers.length > 1 ? `Total Visitors in Group: ${groupMembers.length} (${groupMembers.map((m) => `${m.full_name} [${m.id_number}]`).join(', ')})` : null,
          vehicleRegistration ? `Vehicle Plate: ${vehicleRegistration}${parkingRequested ? ` | Parking Requested: ${parkingZone}` : ''}` : null,
          combinedEquipment ? `Declared Materials/Equipment: ${combinedEquipment}` : null,
          specialNotes ? `Notes: ${specialNotes}` : null,
          `VMMS Gate Pass: ${gatePassCode}`
        ]
          .filter(Boolean)
          .join('\n');

        const lmsPayload = {
          title: issueTitle,
          description: issueDescription,
          visitor_name: visitorName,
          organization: visitorCompany || 'Public Visitor',
          phone: visitorPhone,
          email: visitorEmail || requester.email,
          telegram: telegram || undefined,
          officer_id: !lmsSendToCeo && lmsOfficerId ? lmsOfficerId : undefined,
          send_to_ceo: Boolean(lmsSendToCeo),
          external_reference: visitorNumber,
          notify_guest: true
        };

        const filesForLms = req.file ? [req.file] : [];
        const lmsRes = await LmsServiceDeskService.createIssue(lmsPayload, filesForLms);

        if (lmsRes.success) {
          lmsSynced = true;
          const summary = LmsHelper.extractIssueSummary(lmsRes.data);
          lmsIssueCode = summary.code;
          lmsStatus = summary.status || 'Pending';
          lmsQueuePosition = summary.queuePosition;
          lmsAppointmentCode = summary.appointmentCode;

          // Optionally schedule explicit appointment if requested
          const wantsAppointment =
            body.schedule_appointment === '1' ||
            body.schedule_appointment === 'true' ||
            body.schedule_appointment === true;

          if (wantsAppointment && !lmsAppointmentCode) {
            const apptRes = await LmsServiceDeskService.createAppointment({
              issue_code: lmsIssueCode || undefined,
              title: issueTitle,
              visitor_name: visitorName,
              organization: visitorCompany || 'Public Visitor',
              phone: visitorPhone,
              email: visitorEmail || requester.email,
              telegram: telegram || undefined,
              officer_id: !lmsSendToCeo && lmsOfficerId ? lmsOfficerId : undefined,
              send_to_ceo: Boolean(lmsSendToCeo),
              appointment_date: visitDate,
              appointment_time: arrivalTime.slice(0, 5),
              status_reason: purpose,
              external_reference: visitorNumber,
              send_email: true,
              send_direct_message: true
            });
            if (apptRes.success) {
              const apptSummary = LmsHelper.extractAppointmentSummary(apptRes.data);
              lmsAppointmentCode = apptSummary.code;
            }
          }

          await db.execute(
            `UPDATE visitors
             SET lms_issue_code = ?, lms_appointment_code = ?, lms_status = ?,
                 lms_queue_position = ?, lms_payload = ?, lms_last_synced_at = NOW()
             WHERE id = ?`,
            [
              lmsIssueCode,
              lmsAppointmentCode,
              lmsStatus,
              lmsQueuePosition,
              JSON.stringify(lmsRes.data),
              visitorId
            ]
          );

          await addTimelineEvent(
            visitorId,
            'LMS Ticket Dispatched',
            `Received by ITPC Letter Management System${lmsIssueCode ? ` (Tracking Code: ${lmsIssueCode})` : ''}.`,
            'LMS Service Desk'
          );
        } else {
          lmsSyncError = lmsRes.message;
          await db.execute(
            `UPDATE visitors SET lms_status = 'sync_pending', lms_payload = ? WHERE id = ?`,
            [JSON.stringify({ sync_error: lmsRes.message, details: lmsRes.details || null }), visitorId]
          );
          await addTimelineEvent(
            visitorId,
            'LMS Sync Queued',
            `Saved in VMMS. External LMS sync pending: ${lmsRes.message}`,
            'VMMS Gateway'
          );
        }

        await notifyItpcAdmins(
          `New ITPC Visitor Application (${visitorNumber})`,
          `${visitorName} submitted an ITPC Administration visit request for ${visitDate} at ${arrivalTime}.`
        );
      } else {
        await notifyTenantStaff(
          tenantId,
          `New Visitor Request (${visitorNumber})`,
          `${visitorName} (${visitorCompany || 'External'}) requested a visit for ${visitDate} at ${arrivalTime}.`
        );
      }

      // Confirmation email to requester (non-blocking)
      if (visitorEmail || requester.email) {
        EmailService.sendEmail(
          visitorEmail || requester.email,
          `EITPC Visitor Application Submitted — ${visitorNumber}`,
          `Your visit application ${visitorNumber} to ${tenantName} on ${visitDate} at ${arrivalTime} has been submitted.${lmsIssueCode ? ` LMS Tracking Code: ${lmsIssueCode}.` : ''}`,
          `<p>Hello ${visitorName},</p><p>Your visit application <strong>${visitorNumber}</strong> to <strong>${tenantName}</strong> on <strong>${visitDate}</strong> at <strong>${arrivalTime}</strong> has been received.</p>${lmsIssueCode ? `<p>LMS Service Desk Tracking Code: <strong>${lmsIssueCode}</strong></p>` : ''}`
        ).catch(() => {});
      }

      const responseBody = {
        success: true,
        message:
          destinationType === 'itpc_admin'
            ? lmsSynced
              ? 'ITPC Administration visit application submitted and registered with LMS Service Desk.'
              : 'ITPC Administration visit application saved in VMMS (LMS sync pending retry).'
            : 'Visitor request submitted and routed to the destination tenant company.',
        data: {
          id: visitorId,
          visitor_number: visitorNumber,
          gate_pass_code: gatePassCode,
          qr_code: qrCodeDataUrl,
          qr_code_url: qrCodeDataUrl,
          destination_type: destinationType,
          visitor_name: visitorName,
          tenant_name: tenantName,
          visit_date: visitDate,
          arrival_time: arrivalTime,
          departure_time: departureTime || null,
          status: 'pending',
          vehicle_registration: vehicleRegistration || null,
          vehicle_details: vehicleDetails || null,
          parking_requested: Boolean(parkingRequested),
          parking_zone: parkingZone,
          declared_equipment: combinedEquipment,
          group_visitors: groupMembers,
          materials,
          assigned_approver: assignedApprover,
          lms_synced: lmsSynced,
          lms_issue_code: lmsIssueCode,
          lms_appointment_code: lmsAppointmentCode,
          lms_status: lmsStatus,
          lms_queue_position: lmsQueuePosition,
          lms_sync_error: lmsSyncError
        }
      };

      if (idempotencyKey) {
        await db.execute(
          `INSERT IGNORE INTO public_request_idempotency (idempotency_key, public_user_id, visitor_id, response_json)
           VALUES (?, ?, ?, ?)`,
          [idempotencyKey, publicUserId, visitorId, JSON.stringify(responseBody)]
        );
      }

      return res.status(201).json(responseBody);
    } catch (error) {
      console.error('createVisitorRequest error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to submit visitor request.'
      });
    }
  }

  /**
   * GET /api/public/requests
   * Paginated, searchable, filterable visitor requests for authenticated public user
   */
  static async getMyRequests(req, res) {
    try {
      const publicUserId = req.publicUser.public_user_id;
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
      const offset = (page - 1) * limit;

      let whereClause = 'WHERE v.public_user_id = ? AND v.deleted_at IS NULL';
      const params = [publicUserId];

      const { search, status, type, destination_type, date_range, date_from, date_to } = req.query;

      if (destination_type && destination_type !== 'all') {
        whereClause += ' AND v.destination_type = ?';
        params.push(destination_type);
      }

      if (status && status !== 'all') {
        if (status === 'approved_active') {
          whereClause += " AND v.status IN ('approved','checked_in')";
        } else if (status === 'pending') {
          whereClause += " AND v.status IN ('pending','pre_registered')";
        } else {
          whereClause += ' AND v.status = ?';
          params.push(status);
        }
      }

      if (type && type !== 'all') {
        if (type === 'self') {
          whereClause += ' AND v.is_self_visit = 1';
        } else if (type === 'guest') {
          whereClause += ' AND v.is_self_visit = 0';
        }
      }

      if (date_range === 'today') {
        whereClause += ' AND DATE(v.visit_date) = CURDATE()';
      } else if (date_range === 'week') {
        whereClause += ' AND YEARWEEK(v.visit_date, 1) = YEARWEEK(CURDATE(), 1)';
      } else if (date_range === 'month') {
        whereClause += ' AND YEAR(v.visit_date) = YEAR(CURDATE()) AND MONTH(v.visit_date) = MONTH(CURDATE())';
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
          v.visitor_number LIKE ? OR v.name LIKE ? OR v.phone LIKE ? OR
          v.company LIKE ? OR v.purpose LIKE ? OR v.lms_issue_code LIKE ? OR
          v.lms_appointment_code LIKE ? OR t.name LIKE ?
        )`;
        params.push(term, term, term, term, term, term, term, term);
      }

      const [countRows] = await db.execute(
        `SELECT COUNT(*) AS total
         FROM visitors v
         LEFT JOIN tenants t ON v.tenant_id = t.id
         ${whereClause}`,
        params
      );
      const total = Number(countRows[0]?.total || 0);

      const [rows] = await db.execute(
        `SELECT v.*,
                t.name AS tenant_name,
                t.building AS tenant_building,
                t.floor AS tenant_floor,
                e.name AS host_name,
                e.phone AS host_phone,
                (SELECT COUNT(*) FROM visitor_group_members vgm WHERE vgm.visitor_id = v.id) AS visitors_count,
                (SELECT COUNT(*) FROM visitor_materials vm WHERE vm.visitor_id = v.id) AS materials_count
         FROM visitors v
         LEFT JOIN tenants t ON v.tenant_id = t.id
         LEFT JOIN employees e ON v.host_id = e.employee_id
         ${whereClause}
         ORDER BY v.created_at DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );

      const requests = rows.map((r) => ({
        ...r,
        qr_code_url: r.qr_code || null,
        token: r.visitor_number,
        clearance: VisitorPassHelper.evaluateGateClearance(r)
      }));

      return res.json({
        success: true,
        data: {
          requests,
          pagination: {
            total,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(total / limit))
          }
        }
      });
    } catch (error) {
      console.error('getMyRequests error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve visitor requests.'
      });
    }
  }

  /**
   * GET /api/public/requests/track/:code
   * Track application by VMMS Visitor Number (VIS-/ITPC-) OR LMS Issue/Appointment Code (ISS-/APT-)
   * Works for authenticated owner OR unauthenticated with phone/email verification
   */
  static async trackByCode(req, res) {
    try {
      const code = String(req.params.code || '').trim();
      const { phone, email } = req.query;

      if (!code) {
        return res.status(400).json({ success: false, message: 'Tracking code is required.' });
      }

      const [localRows] = await db.execute(
        `SELECT v.*,
                t.name AS tenant_name,
                t.building AS tenant_building,
                t.floor AS tenant_floor,
                e.name AS host_name,
                pu.email AS requester_email,
                pu.phone AS requester_phone
         FROM visitors v
         LEFT JOIN tenants t ON v.tenant_id = t.id
         LEFT JOIN employees e ON v.host_id = e.employee_id
         LEFT JOIN public_users pu ON v.public_user_id = pu.id
         WHERE (v.visitor_number = ? OR v.lms_issue_code = ? OR v.lms_appointment_code = ? OR v.external_reference = ?)
           AND v.deleted_at IS NULL
         LIMIT 1`,
        [code, code, code, code]
      );

      const localRecord = localRows.length > 0 ? localRows[0] : null;

      // Enforce ownership or registered contact verification for local records
      if (localRecord) {
        const isOwner =
          req.publicUser &&
          Number(req.publicUser.public_user_id) === Number(localRecord.public_user_id);

        if (!isOwner) {
          const cleanPhone = String(phone || '').replace(/\s+/g, '');
          const cleanEmail = String(email || '').trim().toLowerCase();
          const phoneMatches =
            cleanPhone &&
            [localRecord.phone, localRecord.requester_phone]
              .filter(Boolean)
              .some((p) => p.replace(/\s+/g, '') === cleanPhone);
          const emailMatches =
            cleanEmail &&
            [localRecord.email, localRecord.requester_email]
              .filter(Boolean)
              .some((e) => e.toLowerCase() === cleanEmail);

          if (!phoneMatches && !emailMatches) {
            return res.status(403).json({
              success: false,
              requiresContactVerification: true,
              message:
                'Please enter the registered phone number or email address to view this application status.'
            });
          }
        }
      }

      let timeline = [];
      let richDetails = { group_visitors: [], materials: [], gate_logs: [], timeline: [] };
      if (localRecord) {
        richDetails = await VisitorPassHelper.fetchVisitorRichDetails(localRecord.id);
        timeline = richDetails.timeline;
      }

      // Live LMS lookup if code is an LMS code or local record has an LMS code
      let lmsIssue = null;
      let lmsAppointment = null;
      const issueCodeToQuery =
        localRecord?.lms_issue_code || (/^ISS-/i.test(code) ? code : null);
      const apptCodeToQuery =
        localRecord?.lms_appointment_code || (/^APT-/i.test(code) ? code : null);

      if (issueCodeToQuery) {
        const lmsRes = await LmsServiceDeskService.getIssueByCode(issueCodeToQuery, {
          phone: phone || localRecord?.phone,
          email: email || localRecord?.email
        });
        if (lmsRes.success) {
          lmsIssue = lmsRes.data?.data || lmsRes.data;
          if (localRecord) {
            const summary = LmsHelper.extractIssueSummary(lmsRes.data);
            await db.execute(
              `UPDATE visitors
               SET lms_status = COALESCE(?, lms_status),
                   lms_queue_position = COALESCE(?, lms_queue_position),
                   lms_appointment_code = COALESCE(?, lms_appointment_code),
                   lms_last_synced_at = NOW()
               WHERE id = ?`,
              [summary.status, summary.queuePosition, summary.appointmentCode, localRecord.id]
            );
          }
        }
      }

      if (apptCodeToQuery) {
        const apptRes = await LmsServiceDeskService.getAppointmentByCode(apptCodeToQuery, {
          phone: phone || localRecord?.phone,
          email: email || localRecord?.email
        });
        if (apptRes.success) {
          lmsAppointment = apptRes.data?.data || apptRes.data;
        }
      }

      if (!localRecord && !lmsIssue && !lmsAppointment) {
        return res.status(404).json({
          success: false,
          message: `No visitor application or LMS ticket found for code "${code}".`
        });
      }

      return res.json({
        success: true,
        data: {
          localRecord: localRecord
            ? {
                ...localRecord,
                qr_code_url: localRecord.qr_code || null,
                token: localRecord.visitor_number,
                group_visitors: richDetails.group_visitors,
                materials: richDetails.materials,
                gate_logs: richDetails.gate_logs,
                clearance: VisitorPassHelper.evaluateGateClearance(localRecord)
              }
            : null,
          timeline,
          lmsIssue,
          lmsAppointment
        }
      });
    } catch (error) {
      console.error('trackByCode error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to track application status.'
      });
    }
  }

  /**
   * GET /api/public/requests/:id
   * Detailed visitor request view with live LMS status refresh when applicable
   */
  static async getRequestById(req, res) {
    try {
      const publicUserId = req.publicUser.public_user_id;
      const { id } = req.params;

      const [rows] = await db.execute(
        `SELECT v.*,
                t.name AS tenant_name,
                t.building AS tenant_building,
                t.floor AS tenant_floor,
                e.name AS host_name,
                e.phone AS host_phone
         FROM visitors v
         LEFT JOIN tenants t ON v.tenant_id = t.id
         LEFT JOIN employees e ON v.host_id = e.employee_id
         WHERE v.id = ? AND v.public_user_id = ? AND v.deleted_at IS NULL`,
        [id, publicUserId]
      );

      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Visitor request not found.' });
      }

      const record = rows[0];
      const richDetails = await VisitorPassHelper.fetchVisitorRichDetails(id);
      const timeline = richDetails.timeline;

      let lmsIssue = null;
      let lmsAppointment = null;
      if (record.destination_type === 'itpc_admin' && record.lms_issue_code) {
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
          token: record.visitor_number,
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
      console.error('getRequestById error:', error);
      return res.status(500).json({ success: false, message: 'Failed to load request details.' });
    }
  }

  /**
   * GET /api/public/requests/:id/document
   * Securely stream ID document uploaded by this public user
   */
  static async downloadDocument(req, res) {
    try {
      const publicUserId = req.publicUser.public_user_id;
      const { id } = req.params;

      const [rows] = await db.execute(
        'SELECT id_document_path FROM visitors WHERE id = ? AND public_user_id = ? AND deleted_at IS NULL',
        [id, publicUserId]
      );

      if (rows.length === 0 || !rows[0].id_document_path) {
        return res.status(404).json({ success: false, message: 'Uploaded document not found.' });
      }

      const safeFilename = path.basename(rows[0].id_document_path);
      const fullPath = path.resolve(PUBLIC_UPLOAD_DIR, safeFilename);

      if (!fullPath.startsWith(PUBLIC_UPLOAD_DIR) || !fs.existsSync(fullPath)) {
        return res.status(404).json({ success: false, message: 'Document file missing on server.' });
      }

      return res.sendFile(fullPath);
    } catch (error) {
      console.error('downloadDocument error:', error);
      return res.status(500).json({ success: false, message: 'Failed to download document.' });
    }
  }

  /**
   * PUT /api/public/requests/:id
   * Update permitted fields of a pending visitor request
   */
  static async updateRequest(req, res) {
    try {
      const publicUserId = req.publicUser.public_user_id;
      const { id } = req.params;

      const [rows] = await db.execute(
        'SELECT * FROM visitors WHERE id = ? AND public_user_id = ? AND deleted_at IS NULL',
        [id, publicUserId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Visitor request not found.' });
      }

      const existing = rows[0];
      if (!['pending', 'pre_registered'].includes(existing.status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot edit request when status is "${existing.status}".`
        });
      }

      const allowed = [
        'phone',
        'email',
        'declared_equipment',
        'special_notes',
        'vehicle_registration',
        'vehicle_details',
        'parking_zone',
        'purpose'
      ];
      const updates = [];
      const params = [];

      for (const field of allowed) {
        if (req.body?.[field] !== undefined) {
          updates.push(`${field} = ?`);
          const val = String(req.body[field]).trim();
          params.push(field === 'vehicle_registration' ? (val ? val.toUpperCase() : null) : (val || null));
        }
      }
      if (req.body?.parking_requested !== undefined) {
        updates.push('parking_requested = ?');
        params.push(req.body.parking_requested ? 1 : 0);
      }

      if (updates.length === 0) {
        return res.status(400).json({ success: false, message: 'No permitted fields provided for update.' });
      }

      params.push(id, publicUserId);
      await db.execute(
        `UPDATE visitors SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ? AND public_user_id = ?`,
        params
      );

      await addTimelineEvent(id, 'Details Updated', 'Requester updated visitor contact or declaration details.');

      return res.json({ success: true, message: 'Visitor request updated successfully.' });
    } catch (error) {
      console.error('updateRequest error:', error);
      return res.status(500).json({ success: false, message: 'Failed to update request.' });
    }
  }

  /**
   * PUT /api/public/requests/:id/reschedule
   * Reschedule visit date/time (and sync with LMS appointment if linked)
   */
  static async rescheduleRequest(req, res) {
    try {
      const publicUserId = req.publicUser.public_user_id;
      const { id } = req.params;
      const { visit_date, arrival_time, departure_time, reason } = req.body || {};

      const [rows] = await db.execute(
        'SELECT * FROM visitors WHERE id = ? AND public_user_id = ? AND deleted_at IS NULL',
        [id, publicUserId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Visitor request not found.' });
      }
      const existing = rows[0];

      if (['checked_in', 'checked_out', 'cancelled', 'rejected'].includes(existing.status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot reschedule a request in "${existing.status}" state.`
        });
      }

      if (!visit_date || !arrival_time) {
        return res.status(422).json({ success: false, message: 'New visit date and arrival time are required.' });
      }

      const leadMinutes = calculateLeadTimeEAT(visit_date, arrival_time);
      if (leadMinutes !== null && leadMinutes < 120) {
        return res.status(422).json({
          success: false,
          message: `Rescheduled time must be at least 120 minutes in advance (EAT).`
        });
      }

      let lmsSyncNote = '';
      if (existing.lms_appointment_code) {
        const lmsRes = await LmsServiceDeskService.rescheduleAppointment(existing.lms_appointment_code, {
          phone: existing.phone,
          email: existing.email,
          appointment_date: visit_date,
          appointment_time: arrival_time.slice(0, 5),
          status_reason: reason || 'Visitor requested reschedule via VMMS Public Portal',
          send_email: true,
          send_direct_message: true
        });
        lmsSyncNote = lmsRes.success
          ? ' LMS appointment rescheduled.'
          : ` (LMS reschedule note: ${lmsRes.message})`;
      }

      await db.execute(
        `UPDATE visitors
         SET visit_date = ?, arrival_time = ?, departure_time = ?, status = 'pending', updated_at = NOW()
         WHERE id = ? AND public_user_id = ?`,
        [visit_date, arrival_time, departure_time || existing.departure_time, id, publicUserId]
      );

      await addTimelineEvent(
        id,
        'Rescheduled',
        `Rescheduled to ${visit_date} (${arrival_time}).${reason ? ` Reason: ${reason}` : ''}${lmsSyncNote}`
      );

      return res.json({
        success: true,
        message: `Visit rescheduled to ${visit_date} at ${arrival_time}.${lmsSyncNote}`
      });
    } catch (error) {
      console.error('rescheduleRequest error:', error);
      return res.status(500).json({ success: false, message: 'Failed to reschedule request.' });
    }
  }

  /**
   * PUT /api/public/requests/:id/cancel
   * Cancel request (and cancel LMS appointment if linked)
   */
  static async cancelRequest(req, res) {
    try {
      const publicUserId = req.publicUser.public_user_id;
      const { id } = req.params;
      const reason = String(req.body?.reason || 'Cancelled by requester').trim();

      const [rows] = await db.execute(
        'SELECT * FROM visitors WHERE id = ? AND public_user_id = ? AND deleted_at IS NULL',
        [id, publicUserId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Visitor request not found.' });
      }
      const existing = rows[0];

      if (['checked_in', 'checked_out', 'cancelled'].includes(existing.status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot cancel request in "${existing.status}" state.`
        });
      }

      let lmsCancelNote = '';
      if (existing.lms_appointment_code) {
        const lmsRes = await LmsServiceDeskService.cancelAppointment(existing.lms_appointment_code, {
          phone: existing.phone,
          email: existing.email,
          status_reason: reason,
          reason
        });
        lmsCancelNote = lmsRes.success
          ? ' Linked LMS appointment cancelled.'
          : ` (LMS cancel note: ${lmsRes.message})`;
      }

      await db.execute(
        `UPDATE visitors
         SET status = 'cancelled', cancellation_reason = ?, updated_at = NOW()
         WHERE id = ? AND public_user_id = ?`,
        [reason, id, publicUserId]
      );

      await addTimelineEvent(id, 'Cancelled', `Cancelled by requester: ${reason}.${lmsCancelNote}`);

      return res.json({
        success: true,
        message: `Visitor request cancelled successfully.${lmsCancelNote}`
      });
    } catch (error) {
      console.error('cancelRequest error:', error);
      return res.status(500).json({ success: false, message: 'Failed to cancel request.' });
    }
  }

  /**
   * POST /api/public/requests/:id/lms-attachments
   * Forward up to 5 supporting attachments to an existing LMS Service Desk issue
   */
  static async uploadLmsAttachments(req, res) {
    try {
      const publicUserId = req.publicUser.public_user_id;
      const { id } = req.params;

      const [rows] = await db.execute(
        'SELECT * FROM visitors WHERE id = ? AND public_user_id = ? AND deleted_at IS NULL',
        [id, publicUserId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Visitor request not found.' });
      }
      const record = rows[0];
      if (!record.lms_issue_code) {
        return res.status(400).json({
          success: false,
          message: 'This application does not have an active LMS Service Desk issue code.'
        });
      }

      const files = req.files || [];
      if (files.length === 0) {
        return res.status(400).json({ success: false, message: 'Please attach at least one file (max 5).' });
      }

      const lmsRes = await LmsServiceDeskService.uploadIssueAttachments(record.lms_issue_code, files);
      if (!lmsRes.success) {
        return res.status(lmsRes.statusCode || 502).json({
          success: false,
          message: lmsRes.message,
          details: lmsRes.details || null
        });
      }

      await addTimelineEvent(
        id,
        'LMS Attachments Uploaded',
        `Uploaded ${files.length} supporting file(s) to LMS ticket ${record.lms_issue_code}.`,
        'LMS Service Desk'
      );

      return res.json({
        success: true,
        message: 'Attachments uploaded to LMS Service Desk successfully.',
        data: lmsRes.data
      });
    } catch (error) {
      console.error('uploadLmsAttachments error:', error);
      return res.status(500).json({ success: false, message: 'Failed to upload LMS attachments.' });
    }
  }

  /**
   * POST /api/public/requests/:id/lms-appointment
   * Schedule an LMS appointment for an ITPC Administration visit
   */
  static async createLmsAppointment(req, res) {
    try {
      const publicUserId = req.publicUser.public_user_id;
      const { id } = req.params;
      const { appointment_date, appointment_time, status_reason } = req.body || {};

      const [rows] = await db.execute(
        'SELECT * FROM visitors WHERE id = ? AND public_user_id = ? AND deleted_at IS NULL',
        [id, publicUserId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Visitor request not found.' });
      }
      const record = rows[0];
      if (record.destination_type !== 'itpc_admin') {
        return res.status(400).json({
          success: false,
          message: 'LMS appointments are only available for ITPC Administration applications.'
        });
      }

      const apptDate = appointment_date || (record.visit_date ? String(record.visit_date).slice(0, 10) : null);
      const apptTime = appointment_time || (record.arrival_time ? String(record.arrival_time).slice(0, 5) : null);

      const lmsRes = await LmsServiceDeskService.createAppointment({
        issue_code: record.lms_issue_code || undefined,
        title: `${record.purpose_category || 'Visit'}: ${record.name}`,
        visitor_name: record.name,
        organization: record.company || 'Public Visitor',
        phone: record.phone,
        email: record.email,
        telegram: record.telegram || undefined,
        officer_id: !record.lms_send_to_ceo && record.lms_officer_id ? record.lms_officer_id : undefined,
        send_to_ceo: Boolean(record.lms_send_to_ceo),
        appointment_date: apptDate,
        appointment_time: apptTime,
        status_reason: status_reason || record.purpose,
        external_reference: record.visitor_number,
        send_email: true,
        send_direct_message: true
      });

      if (!lmsRes.success) {
        return res.status(lmsRes.statusCode || 502).json({
          success: false,
          message: lmsRes.message,
          details: lmsRes.details || null
        });
      }

      const summary = LmsHelper.extractAppointmentSummary(lmsRes.data);
      if (summary.code) {
        await db.execute(
          'UPDATE visitors SET lms_appointment_code = ?, lms_last_synced_at = NOW() WHERE id = ?',
          [summary.code, id]
        );
      }

      await addTimelineEvent(
        id,
        'LMS Appointment Scheduled',
        `Scheduled LMS appointment${summary.code ? ` (${summary.code})` : ''} for ${apptDate} ${apptTime}.`,
        'LMS Service Desk'
      );

      return res.status(201).json({
        success: true,
        message: 'LMS appointment scheduled successfully.',
        data: {
          appointment_code: summary.code,
          lms: lmsRes.data
        }
      });
    } catch (error) {
      console.error('createLmsAppointment error:', error);
      return res.status(500).json({ success: false, message: 'Failed to schedule LMS appointment.' });
    }
  }

  /**
   * POST /api/public/requests/:id/lms-sync
   * Retry / force synchronization with LMS Service Desk
   */
  static async syncWithLms(req, res) {
    try {
      const publicUserId = req.publicUser.public_user_id;
      const { id } = req.params;

      const [rows] = await db.execute(
        'SELECT * FROM visitors WHERE id = ? AND public_user_id = ? AND deleted_at IS NULL',
        [id, publicUserId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Visitor request not found.' });
      }
      const record = rows[0];
      if (record.destination_type !== 'itpc_admin') {
        return res.status(400).json({ success: false, message: 'Only ITPC Administration applications sync with LMS.' });
      }

      if (record.lms_issue_code) {
        const lmsRes = await LmsServiceDeskService.getIssueByCode(record.lms_issue_code);
        if (!lmsRes.success) {
          return res.status(lmsRes.statusCode || 502).json({ success: false, message: lmsRes.message });
        }
        const summary = LmsHelper.extractIssueSummary(lmsRes.data);
        await db.execute(
          `UPDATE visitors SET lms_status = ?, lms_queue_position = ?, lms_appointment_code = COALESCE(?, lms_appointment_code), lms_last_synced_at = NOW() WHERE id = ?`,
          [summary.status, summary.queuePosition, summary.appointmentCode, id]
        );
        return res.json({ success: true, message: 'Synced latest status from LMS Service Desk.', data: lmsRes.data });
      }

      // Not yet pushed to LMS — create issue now
      const lmsRes = await LmsServiceDeskService.createIssue({
        title: `${record.purpose_category || 'ITPC Visit'}: ${record.name}`,
        description: `${record.purpose}\nScheduled: ${String(record.visit_date).slice(0, 10)} ${record.arrival_time || ''}\nVMMS Ref: ${record.visitor_number}`,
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
        `UPDATE visitors SET lms_issue_code = ?, lms_status = ?, lms_queue_position = ?, lms_appointment_code = ?, lms_payload = ?, lms_last_synced_at = NOW() WHERE id = ?`,
        [summary.code, summary.status || 'Pending', summary.queuePosition, summary.appointmentCode, JSON.stringify(lmsRes.data), id]
      );
      await addTimelineEvent(id, 'LMS Ticket Dispatched', `Synced to LMS Service Desk (${summary.code || 'Registered'}).`, 'LMS Service Desk');

      return res.json({ success: true, message: 'Application dispatched to LMS Service Desk.', data: lmsRes.data });
    } catch (error) {
      console.error('syncWithLms error:', error);
      return res.status(500).json({ success: false, message: 'Failed to sync with LMS Service Desk.' });
    }
  }
}

module.exports = PublicRequestController;
