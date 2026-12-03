const express = require('express');
const router = express.Router();
const db = require('../models/db');
const { verifyToken } = require('../middleware/authMiddleware');

// ─── GET All Zones (with full hierarchy) ──────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const [zones] = await db.query('SELECT * FROM zones ORDER BY created_at DESC');
    for (let zone of zones) {
      const [buildings] = await db.query('SELECT * FROM buildings WHERE zone_id = ? ORDER BY name', [zone.id]);
      zone.buildings = buildings;
      for (let b of zone.buildings) {
        const [floors] = await db.query('SELECT * FROM floors WHERE building_id = ? ORDER BY level', [b.id]);
        b.floors_list = floors;
        for (let f of b.floors_list) {
          const [rooms] = await db.query('SELECT * FROM rooms WHERE floor_id = ? ORDER BY name', [f.id]);
          f.rooms = rooms;
        }
      }
    }
    res.json({ success: true, data: zones });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ─── GET All Buildings (flat) ─────────────────────────────────────────────────
router.get('/buildings', async (req, res) => {
  try {
    const [buildings] = await db.query('SELECT * FROM buildings ORDER BY name');
    res.json({ success: true, data: buildings });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ═══════════════════════════════════════════════════════════════════
//  ZONES
// ═══════════════════════════════════════════════════════════════════

// Create zone
router.post('/', verifyToken, async (req, res) => {
  const { name, description } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO zones (name, description, is_active) VALUES (?, ?, 1)', [name, description]);
    res.json({ success: true, id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update zone
router.put('/zones/:id', verifyToken, async (req, res) => {
  const { name, description } = req.body;
  try {
    await db.query('UPDATE zones SET name = ?, description = ? WHERE id = ?', [name, description, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Toggle zone active/inactive
router.patch('/zones/:id/toggle', verifyToken, async (req, res) => {
  try {
    await db.query('UPDATE zones SET is_active = NOT is_active WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete zone (cascades to buildings, floors, rooms via FK)
router.delete('/zones/:id', verifyToken, async (req, res) => {
  try {
    await db.query('DELETE FROM zones WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
//  BUILDINGS
// ═══════════════════════════════════════════════════════════════════

// Create building
router.post('/:zoneId/buildings', verifyToken, async (req, res) => {
  const { name, description, floors } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO buildings (zone_id, name, description, floors, is_active) VALUES (?, ?, ?, ?, 1)',
      [req.params.zoneId, name, description, floors || 0]);
    res.json({ success: true, id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update building
router.put('/buildings/:id', verifyToken, async (req, res) => {
  const { name, description, floors } = req.body;
  try {
    await db.query(
      'UPDATE buildings SET name = ?, description = ?, floors = ? WHERE id = ?',
      [name, description, floors || 0, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Toggle building active/inactive
router.patch('/buildings/:id/toggle', verifyToken, async (req, res) => {
  try {
    await db.query('UPDATE buildings SET is_active = NOT is_active WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete building
router.delete('/buildings/:id', verifyToken, async (req, res) => {
  try {
    await db.query('DELETE FROM buildings WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
//  FLOORS
// ═══════════════════════════════════════════════════════════════════

// Create floor
router.post('/buildings/:buildingId/floors', verifyToken, async (req, res) => {
  const { name, level } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO floors (building_id, name, level, is_active) VALUES (?, ?, ?, 1)',
      [req.params.buildingId, name, level || 0]);
    res.json({ success: true, id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update floor
router.put('/floors/:id', verifyToken, async (req, res) => {
  const { name, level } = req.body;
  try {
    await db.query('UPDATE floors SET name = ?, level = ? WHERE id = ?', [name, level || 0, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Toggle floor active/inactive
router.patch('/floors/:id/toggle', verifyToken, async (req, res) => {
  try {
    await db.query('UPDATE floors SET is_active = NOT is_active WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete floor
router.delete('/floors/:id', verifyToken, async (req, res) => {
  try {
    await db.query('DELETE FROM floors WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════
//  ROOMS
// ═══════════════════════════════════════════════════════════════════

// Create room
router.post('/floors/:floorId/rooms', verifyToken, async (req, res) => {
  const { name, capacity } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO rooms (floor_id, name, capacity, is_active) VALUES (?, ?, ?, 1)',
      [req.params.floorId, name, capacity || 0]);
    res.json({ success: true, id: result.insertId });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update room
router.put('/rooms/:id', verifyToken, async (req, res) => {
  const { name, capacity } = req.body;
  try {
    await db.query('UPDATE rooms SET name = ?, capacity = ? WHERE id = ?', [name, capacity || 0, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Toggle room active/inactive
router.patch('/rooms/:id/toggle', verifyToken, async (req, res) => {
  try {
    await db.query('UPDATE rooms SET is_active = NOT is_active WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Delete room
router.delete('/rooms/:id', verifyToken, async (req, res) => {
  try {
    await db.query('DELETE FROM rooms WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
