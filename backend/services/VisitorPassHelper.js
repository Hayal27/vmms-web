/**
 * Shared Visitor Gate Pass, QR, Schedule Validation & Structured Details Helper
 * Ethiopian IT Park Corporation - VMMS
 */

const QRCode = require('qrcode');
const db = require('../models/db');

const ALLOWED_ID_TYPES = new Set([
  'national_id',
  'fayda_id',
  'passport',
  'driving_license',
  'diplomatic',
  'other'
]);

function getEatNowDate() {
  return new Date(Date.now() + 3 * 3600000);
}

function getTodayEatDate() {
  const eatNow = getEatNowDate();
  const y = eatNow.getUTCFullYear();
  const m = String(eatNow.getUTCMonth() + 1).padStart(2, '0');
  const d = String(eatNow.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentEatMinutes() {
  const eatNow = getEatNowDate();
  return eatNow.getUTCHours() * 60 + eatNow.getUTCMinutes();
}

function parseTimeToMinutes(timeStr) {
  if (!timeStr) return null;
  const match = String(timeStr).trim().match(/^([01]?\d|2[0-3]):([0-5]\d)/);
  if (!match) return null;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
}

function formatDateOnly(val) {
  if (!val) return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const eat = new Date(val.getTime() + 3 * 3600000);
    const y = eat.getUTCFullYear();
    const m = String(eat.getUTCMonth() + 1).padStart(2, '0');
    const d = String(eat.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

function addDaysToDateStr(dateStr, days) {
  const m = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return dateStr;
  const dt = new Date(Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10) + days));
  return dt.toISOString().slice(0, 10);
}

function generateGatePassCode(visitorNumber) {
  return `GP-${String(visitorNumber || '').trim()}`;
}

async function generateApplicationQrDataUrl(visitor) {
  const payload = {
    type: 'public_visitor',
    visitor_id: visitor.id,
    visitor_number: visitor.visitor_number,
    gate_pass_code: visitor.gate_pass_code || generateGatePassCode(visitor.visitor_number),
    destination_type: visitor.destination_type || 'tenant',
    tenant_id: visitor.tenant_id || null,
    issued_at: new Date().toISOString()
  };
  return QRCode.toDataURL(JSON.stringify(payload), {
    errorCorrectionLevel: 'M',
    type: 'image/png',
    margin: 1,
    width: 240
  });
}

async function generateBadgeQrDataUrl(visitor, badgeNumber) {
  const payload = {
    type: 'visitor_badge',
    visitor_id: visitor.id,
    visitor_number: visitor.visitor_number,
    badge_number: badgeNumber,
    gate_pass_code: visitor.gate_pass_code || generateGatePassCode(visitor.visitor_number),
    issued_at: new Date().toISOString()
  };
  return QRCode.toDataURL(JSON.stringify(payload), {
    errorCorrectionLevel: 'M',
    type: 'image/png',
    margin: 1,
    width: 240
  });
}

function parseJsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function sanitizeGroupVisitors(rawGroup, primaryVisitor) {
  const members = [];

  if (primaryVisitor && primaryVisitor.full_name) {
    members.push({
      full_name: String(primaryVisitor.full_name).trim(),
      organization: primaryVisitor.organization ? String(primaryVisitor.organization).trim() : null,
      phone: primaryVisitor.phone ? String(primaryVisitor.phone).trim() : null,
      email: primaryVisitor.email ? String(primaryVisitor.email).trim().toLowerCase() : null,
      id_type: ALLOWED_ID_TYPES.has(primaryVisitor.id_type) ? primaryVisitor.id_type : 'national_id',
      id_number: String(primaryVisitor.id_number || '').trim(),
      role_label: 'Primary Visitor',
      is_primary: 1
    });
  }

  const parsed = parseJsonArray(rawGroup);
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    const fullName = String(item.full_name || item.name || '').trim();
    const idNumber = String(item.id_number || '').trim();
    if (!fullName || !idNumber) continue;

    // Avoid duplicating exact primary entry if client sent primary inside array
    if (
      primaryVisitor &&
      fullName.toLowerCase() === String(primaryVisitor.full_name || '').trim().toLowerCase() &&
      idNumber.toLowerCase() === String(primaryVisitor.id_number || '').trim().toLowerCase()
    ) {
      continue;
    }

    members.push({
      full_name: fullName.slice(0, 200),
      organization: item.organization ? String(item.organization).trim().slice(0, 200) : (primaryVisitor?.organization || null),
      phone: item.phone ? String(item.phone).trim().slice(0, 30) : null,
      email: item.email ? String(item.email).trim().toLowerCase().slice(0, 120) : null,
      id_type: ALLOWED_ID_TYPES.has(item.id_type) ? item.id_type : 'national_id',
      id_number: idNumber.slice(0, 100),
      role_label: item.role_label ? String(item.role_label).trim().slice(0, 100) : 'Accompanying Visitor',
      is_primary: 0
    });
  }

  return members;
}

function sanitizeVisitorMaterials(rawMaterials) {
  const parsed = parseJsonArray(rawMaterials);
  const items = [];

  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    const itemName = String(item.item_name || item.name || '').trim();
    if (!itemName) continue;

    const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
    items.push({
      item_name: itemName.slice(0, 200),
      category: String(item.category || 'Electronic Equipment').trim().slice(0, 100),
      measurement: String(item.measurement || item.unit || 'pcs').trim().slice(0, 50),
      quantity: qty,
      serial_number: item.serial_number ? String(item.serial_number).trim().slice(0, 120) : null,
      is_returnable: item.is_returnable === false || item.is_returnable === 0 || item.is_returnable === '0' || item.is_returnable === 'false' ? 0 : 1,
      description: item.description ? String(item.description).trim().slice(0, 500) : null
    });
  }

  return items;
}

function buildMaterialsSummary(materials, fallbackDeclaredEquipment = '') {
  const parts = [];
  if (Array.isArray(materials) && materials.length > 0) {
    parts.push(
      materials
        .map((m) => `${m.item_name} (${m.quantity} ${m.measurement}${m.serial_number ? `, S/N: ${m.serial_number}` : ''})`)
        .join('; ')
    );
  }
  const extra = String(fallbackDeclaredEquipment || '').trim();
  if (extra && (!parts.length || !parts[0].includes(extra))) {
    parts.push(extra);
  }
  return parts.join(' | ') || null;
}

async function persistVisitorDetails(visitorId, groupMembers, materials) {
  if (Array.isArray(groupMembers) && groupMembers.length > 0) {
    for (const m of groupMembers) {
      await db.execute(
        `INSERT INTO visitor_group_members
         (visitor_id, full_name, organization, phone, email, id_type, id_number, role_label, is_primary)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [visitorId, m.full_name, m.organization, m.phone, m.email, m.id_type, m.id_number, m.role_label, m.is_primary]
      );
    }
  }

  if (Array.isArray(materials) && materials.length > 0) {
    for (const mat of materials) {
      await db.execute(
        `INSERT INTO visitor_materials
         (visitor_id, item_name, category, measurement, quantity, serial_number, is_returnable, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          visitorId,
          mat.item_name,
          mat.category,
          mat.measurement,
          mat.quantity,
          mat.serial_number,
          mat.is_returnable,
          mat.description
        ]
      );
    }
  }
}

async function fetchVisitorRichDetails(visitorId) {
  const [[groupVisitors], [materials], [gateLogs], [timeline]] = await Promise.all([
    db.execute(
      `SELECT * FROM visitor_group_members
       WHERE visitor_id = ?
       ORDER BY is_primary DESC, id ASC`,
      [visitorId]
    ),
    db.execute(
      `SELECT * FROM visitor_materials
       WHERE visitor_id = ?
       ORDER BY id ASC`,
      [visitorId]
    ),
    db.execute(
      `SELECT vgl.*, u.user_name AS performed_by_username
       FROM visitor_gate_logs vgl
       LEFT JOIN users u ON vgl.performed_by = u.user_id
       WHERE vgl.visitor_id = ?
       ORDER BY vgl.created_at DESC
       LIMIT 30`,
      [visitorId]
    ),
    db.execute(
      `SELECT * FROM visitor_timeline
       WHERE visitor_id = ?
       ORDER BY created_at DESC`,
      [visitorId]
    )
  ]);

  return { group_visitors: groupVisitors, materials, gate_logs: gateLogs, timeline };
}

/**
 * Evaluate Gate Clearance Status & EAT Schedule Eligibility
 */
function evaluateGateClearance(visitor) {
  const status = String(visitor.status || 'pending').toLowerCase();
  const todayEat = getTodayEatDate();
  const nowMinutes = getCurrentEatMinutes();
  const visitDateStr = formatDateOnly(visitor.visit_date);
  const arrivalMinutes = parseTimeToMinutes(visitor.arrival_time);
  const departureMinutes = parseTimeToMinutes(visitor.departure_time);
  const isOvernight = Boolean(visitor.is_overnight);
  const overnightEndDate = isOvernight && visitDateStr ? addDaysToDateStr(visitDateStr, 1) : visitDateStr;

  const baseSchedule = {
    today_eat: todayEat,
    visit_date: visitDateStr,
    arrival_time: visitor.arrival_time ? String(visitor.arrival_time).slice(0, 5) : null,
    departure_time: visitor.departure_time ? String(visitor.departure_time).slice(0, 5) : null,
    is_overnight: isOvernight,
    schedule_valid: false,
    schedule_status: 'UNCHECKED',
    schedule_message: ''
  };

  if (status === 'pending') {
    return {
      ...baseSchedule,
      clearance_code: 'PENDING',
      clearance_label: 'Pending Approval — Entry Not Allowed',
      clearance_tone: 'warning',
      can_check_in: false,
      can_check_out: false,
      schedule_status: 'PENDING_APPROVAL',
      schedule_message: 'Application has not been approved yet by the host/ITPC office.'
    };
  }

  if (['rejected', 'cancelled', 'expired'].includes(status)) {
    return {
      ...baseSchedule,
      clearance_code: 'DECLINED',
      clearance_label:
        status === 'rejected'
          ? 'Declined — Entry Denied'
          : status === 'cancelled'
            ? 'Cancelled — Entry Denied'
            : 'Expired — Entry Denied',
      clearance_tone: 'danger',
      can_check_in: false,
      can_check_out: false,
      schedule_status: status.toUpperCase(),
      schedule_message: visitor.rejection_reason || visitor.cancellation_reason || `Pass status is ${status}.`
    };
  }

  if (status === 'checked_in') {
    return {
      ...baseSchedule,
      schedule_valid: true,
      clearance_code: 'CHECKED_IN',
      clearance_label: 'Checked In — Ready for Check-Out',
      clearance_tone: 'info',
      can_check_in: false,
      can_check_out: true,
      schedule_status: 'IN_CAMPUS',
      schedule_message: 'Visitor is currently inside the campus. Scan badge to complete Check-Out.'
    };
  }

  if (status === 'checked_out') {
    return {
      ...baseSchedule,
      clearance_code: 'CHECKED_OUT',
      clearance_label: 'Checked Out — Visit Completed',
      clearance_tone: 'neutral',
      can_check_in: false,
      can_check_out: false,
      schedule_status: 'COMPLETED',
      schedule_message: 'Visitor has already checked out and returned the pass.'
    };
  }

  // status is 'approved' or 'pre_registered' -> check EAT schedule date & time window
  if (!visitDateStr) {
    return {
      ...baseSchedule,
      clearance_code: 'SCHEDULE_MISMATCH',
      clearance_label: 'Approved — No Schedule Date Set',
      clearance_tone: 'warning',
      can_check_in: false,
      can_check_out: false,
      schedule_status: 'NO_DATE',
      schedule_message: 'Visit schedule date is missing.'
    };
  }

  if (todayEat < visitDateStr) {
    return {
      ...baseSchedule,
      clearance_code: 'SCHEDULE_MISMATCH',
      clearance_label: 'Approved — Upcoming Schedule (Not Today)',
      clearance_tone: 'warning',
      can_check_in: false,
      can_check_out: false,
      schedule_status: 'UPCOMING_DATE',
      schedule_message: `Scheduled for ${visitDateStr} (Today EAT: ${todayEat}). Entry is permitted only on the scheduled date.`
    };
  }

  if ((!isOvernight && todayEat > visitDateStr) || (isOvernight && todayEat > overnightEndDate)) {
    return {
      ...baseSchedule,
      clearance_code: 'EXPIRED_SCHEDULE',
      clearance_label: 'Schedule Expired — Past Visit Date',
      clearance_tone: 'danger',
      can_check_in: false,
      can_check_out: false,
      schedule_status: 'PAST_DATE',
      schedule_message: `Scheduled date (${visitDateStr}) has already passed (Today EAT: ${todayEat}).`
    };
  }

  // Date matches! Check time window (60 min early grace, 30 min late departure grace)
  if (!isOvernight && todayEat === visitDateStr) {
    if (arrivalMinutes !== null && nowMinutes < arrivalMinutes - 60) {
      return {
        ...baseSchedule,
        clearance_code: 'SCHEDULE_MISMATCH',
        clearance_label: 'Approved — Outside Time Window (Too Early)',
        clearance_tone: 'warning',
        can_check_in: false,
        can_check_out: false,
        schedule_status: 'TOO_EARLY',
        schedule_message: `Arrival scheduled at ${baseSchedule.arrival_time} EAT (check-in opens 60 min prior).`
      };
    }

    if (departureMinutes !== null && nowMinutes > departureMinutes + 30) {
      return {
        ...baseSchedule,
        clearance_code: 'EXPIRED_SCHEDULE',
        clearance_label: 'Schedule Window Closed',
        clearance_tone: 'danger',
        can_check_in: false,
        can_check_out: false,
        schedule_status: 'WINDOW_PASSED',
        schedule_message: `Scheduled departure window (${baseSchedule.departure_time} EAT) has closed.`
      };
    }
  }

  return {
    ...baseSchedule,
    schedule_valid: true,
    clearance_code: 'ALLOWED',
    clearance_label: 'Allowed to Enter — On Schedule',
    clearance_tone: 'success',
    can_check_in: true,
    can_check_out: false,
    schedule_status: 'ON_SCHEDULE',
    schedule_message: `Approved and within scheduled visit window (${visitDateStr} ${baseSchedule.arrival_time || ''}${baseSchedule.departure_time ? ` - ${baseSchedule.departure_time}` : ''} EAT).`
  };
}

module.exports = {
  ALLOWED_ID_TYPES,
  getTodayEatDate,
  formatDateOnly,
  generateGatePassCode,
  generateApplicationQrDataUrl,
  generateBadgeQrDataUrl,
  sanitizeGroupVisitors,
  sanitizeVisitorMaterials,
  buildMaterialsSummary,
  persistVisitorDetails,
  fetchVisitorRichDetails,
  evaluateGateClearance
};
