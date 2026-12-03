import React, { useState, useEffect } from 'react';
import httpClient from '../../../infrastructure/api/HttpClient';

// ─── Right-side Drawer ────────────────────────────────────────────────────────
const Drawer = ({ show, onClose, title, children }) => (
  <>
    {/* Backdrop */}
    {show && (
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] transition-opacity duration-300"
        onClick={onClose}
      />
    )}
    {/* Panel - slides in from right */}
    <div className={`fixed top-0 right-0 h-full w-full max-w-md z-50 flex flex-col bg-white shadow-2xl transform transition-transform duration-300 ease-out ${show ? 'translate-x-0' : 'translate-x-full'}`}>
      {/* Drawer Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-brand-50">
        <h3 className="text-lg font-bold text-brand-800">{title}</h3>
        <button
          onClick={onClose}
          className="text-brand-400 hover:text-brand-700 hover:bg-brand-100 transition-colors p-2 rounded-lg"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      {/* Drawer Body */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {children}
      </div>
    </div>
  </>
);

// ─── Confirm Dialog (centered, light) ────────────────────────────────────────
const ConfirmDialog = ({ show, onClose, onConfirm, title, message, confirmLabel = 'Delete' }) => {
  if (!show) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-red-100">
        <div className="p-7 text-center">
          <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3>
          <p className="text-gray-500 text-sm mb-6 leading-relaxed">{message}</p>
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium text-sm">
              Cancel
            </button>
            <button
              onClick={() => { onConfirm(); onClose(); }}
              className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium text-sm transition-colors"
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Status Badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ active }) => (
  <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${
    active ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-400'
  }`}>
    <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-gray-400'}`} />
    {active ? 'Active' : 'Inactive'}
  </span>
);

// ─── Action Buttons ───────────────────────────────────────────────────────────
const ActionButtons = ({ item, onEdit, onDelete, onToggle }) => (
  <div className="flex items-center gap-0.5">
    <button
      title={item.is_active ? 'Deactivate' : 'Activate'}
      onClick={(e) => { e.stopPropagation(); onToggle(item); }}
      className={`p-1.5 rounded-lg transition-colors ${item.is_active ? 'text-emerald-500 hover:bg-emerald-50' : 'text-gray-400 hover:bg-gray-100'}`}
    >
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d={item.is_active
            ? "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            : "M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"} />
      </svg>
    </button>
    <button
      title="Edit"
      onClick={(e) => { e.stopPropagation(); onEdit(item); }}
      className="p-1.5 rounded-lg text-brand-500 hover:bg-brand-50 transition-colors"
    >
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    </button>
    <button
      title="Delete"
      onClick={(e) => { e.stopPropagation(); onDelete(item); }}
      className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors"
    >
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    </button>
  </div>
);

// ─── Form Field ───────────────────────────────────────────────────────────────
const FormField = ({ label, required, hint, children }) => (
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
    {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
  </div>
);

const inputClass = "w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent transition-all";

// ─── Main Component ───────────────────────────────────────────────────────────
const ManageZones = () => {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedZones, setExpandedZones] = useState({});
  const [expandedBuildings, setExpandedBuildings] = useState({});

  // Drawer
  const [drawer, setDrawer] = useState({ show: false, type: '', mode: 'create', item: null, parentId: null });
  const [formData, setFormData] = useState({ name: '', description: '', floors: '', level: '', capacity: '' });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Confirm
  const [confirm, setConfirm] = useState({ show: false, item: null, type: '' });

  useEffect(() => { fetchZones(); }, []);

  const fetchZones = async () => {
    try {
      setLoading(true);
      const res = await httpClient.get('/zones');
      if (res.data.success) {
        setZones(res.data.data);
        const exp = {};
        res.data.data.forEach(z => { exp[z.id] = true; });
        setExpandedZones(exp);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleZone = (id) => setExpandedZones(p => ({ ...p, [id]: !p[id] }));
  const toggleBuilding = (id) => setExpandedBuildings(p => ({ ...p, [id]: !p[id] }));

  const openCreate = (type, parentId = null) => {
    setDrawer({ show: true, type, mode: 'create', item: null, parentId });
    setFormData({ name: '', description: '', floors: '', level: '', capacity: '' });
    setFormError('');
  };

  const openEdit = (type, item) => {
    setDrawer({ show: true, type, mode: 'edit', item, parentId: null });
    setFormData({
      name: item.name || '',
      description: item.description || '',
      floors: item.floors !== undefined ? String(item.floors) : '',
      level: item.level !== undefined ? String(item.level) : '',
      capacity: item.capacity !== undefined ? String(item.capacity) : '',
    });
    setFormError('');
  };

  const closeDrawer = () => setDrawer(d => ({ ...d, show: false }));

  const handleToggle = async (type, item) => {
    try {
      await httpClient.patch(`/zones/${type}s/${item.id}/toggle`);
      fetchZones();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async () => {
    try {
      await httpClient.delete(`/zones/${confirm.type}s/${confirm.item.id}`);
      fetchZones();
    } catch (err) { console.error(err); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) { setFormError('Name is required.'); return; }
    setSubmitting(true); setFormError('');
    try {
      const { type, mode, item, parentId } = drawer;
      if (mode === 'create') {
        if (type === 'zone')     await httpClient.post('/zones', { name: formData.name, description: formData.description });
        if (type === 'building') await httpClient.post(`/zones/${parentId}/buildings`, { name: formData.name, description: formData.description, floors: formData.floors });
        if (type === 'floor')    await httpClient.post(`/zones/buildings/${parentId}/floors`, { name: formData.name, level: formData.level });
        if (type === 'room')     await httpClient.post(`/zones/floors/${parentId}/rooms`, { name: formData.name, capacity: formData.capacity });
      } else {
        if (type === 'zone')     await httpClient.put(`/zones/zones/${item.id}`, { name: formData.name, description: formData.description });
        if (type === 'building') await httpClient.put(`/zones/buildings/${item.id}`, { name: formData.name, description: formData.description, floors: formData.floors });
        if (type === 'floor')    await httpClient.put(`/zones/floors/${item.id}`, { name: formData.name, level: formData.level });
        if (type === 'room')     await httpClient.put(`/zones/rooms/${item.id}`, { name: formData.name, capacity: formData.capacity });
      }
      closeDrawer();
      fetchZones();
    } catch (err) {
      setFormError('Failed to save. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const stats = {
    zones: zones.length,
    activeZones: zones.filter(z => z.is_active).length,
    buildings: zones.reduce((s, z) => s + (z.buildings?.length || 0), 0),
    floors: zones.reduce((s, z) => s + (z.buildings?.reduce((bs, b) => bs + (b.floors_list?.length || 0), 0) || 0), 0),
    rooms: zones.reduce((s, z) => s + (z.buildings?.reduce((bs, b) => bs + (b.floors_list?.reduce((fs, f) => fs + (f.rooms?.length || 0), 0) || 0), 0) || 0), 0),
  };

  const drawerTitle = {
    zone:     drawer.mode === 'edit' ? 'Edit Zone'     : 'Add New Zone',
    building: drawer.mode === 'edit' ? 'Edit Building' : 'Add Building',
    floor:    drawer.mode === 'edit' ? 'Edit Floor'    : 'Add Floor',
    room:     drawer.mode === 'edit' ? 'Edit Room'     : 'Add Room',
  }[drawer.type] || '';

  const typeIcon = { zone: '🌍', building: '🏢', floor: '📐', room: '🚪' };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-brand-500 border-t-transparent mx-auto mb-4" />
          <p className="text-brand-600 font-medium">Loading zones...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Page Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 bg-brand-500 rounded-xl flex items-center justify-center text-white text-lg shadow-md shadow-brand-200">
                🗺️
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Manage Zones & Locations</h1>
            </div>
            <p className="text-gray-500 text-sm pl-13">Configure your enterprise hierarchy: Zones → Buildings → Floors → Rooms</p>
          </div>
          <button
            onClick={() => openCreate('zone')}
            className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white px-5 py-2.5 rounded-xl font-semibold shadow-md shadow-brand-200 transition-all hover:shadow-lg hover:shadow-brand-300 hover:-translate-y-0.5"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            New Zone
          </button>
        </div>

        {/* ── Stats Bar ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Zones', value: `${stats.activeZones} / ${stats.zones}`, sub: 'active', icon: '🌍', color: 'brand' },
            { label: 'Buildings', value: stats.buildings, sub: 'total', icon: '🏢', color: 'sky' },
            { label: 'Floors', value: stats.floors, sub: 'total', icon: '📐', color: 'indigo' },
            { label: 'Rooms', value: stats.rooms, sub: 'total', icon: '🚪', color: 'violet' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3 hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-brand-50 flex items-center justify-center text-xl shrink-0">{s.icon}</div>
              <div>
                <p className="text-xl font-bold text-gray-900 leading-tight">{s.value}</p>
                <p className="text-xs text-gray-400">{s.sub} {s.label.toLowerCase()}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Zones ── */}
        {zones.length === 0 ? (
          <div className="border-2 border-dashed border-brand-200 bg-brand-50 rounded-2xl p-16 text-center">
            <div className="text-6xl mb-4">🗺️</div>
            <h3 className="text-xl font-bold text-brand-800 mb-2">No Zones Yet</h3>
            <p className="text-brand-600 mb-6 text-sm">Create your first operational zone to get started.</p>
            <button onClick={() => openCreate('zone')} className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-xl font-semibold transition-colors shadow-md shadow-brand-200">
              Create First Zone
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {zones.map(zone => (
              <div key={zone.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all hover:shadow-md ${zone.is_active ? 'border-gray-200' : 'border-gray-100 opacity-75'}`}>

                {/* Zone Header */}
                <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-brand-50 via-white to-white border-b border-brand-100">
                  <button className="flex items-center gap-3 flex-1 min-w-0 text-left" onClick={() => toggleZone(zone.id)}>
                    <span className={`text-brand-400 transition-transform duration-200 ${expandedZones[zone.id] ? 'rotate-90' : ''}`}>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                      </svg>
                    </span>
                    <div className="w-9 h-9 rounded-lg bg-brand-500 flex items-center justify-center text-white text-base shadow-sm shadow-brand-200 shrink-0">🌍</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-gray-900 text-base">{zone.name}</span>
                        <StatusBadge active={zone.is_active} />
                        <span className="text-xs bg-brand-100 text-brand-700 px-2 py-0.5 rounded-full font-medium">
                          {zone.buildings?.length || 0} buildings
                        </span>
                      </div>
                      {zone.description && <p className="text-sm text-gray-400 truncate mt-0.5">{zone.description}</p>}
                    </div>
                  </button>
                  <div className="flex items-center gap-2 ml-3 shrink-0">
                    <ActionButtons item={zone} onEdit={i => openEdit('zone', i)} onDelete={i => setConfirm({ show: true, item: i, type: 'zone' })} onToggle={i => handleToggle('zone', i)} />
                    <button onClick={() => openCreate('building', zone.id)} className="text-xs border border-brand-200 hover:bg-brand-100 text-brand-700 px-3 py-1.5 rounded-lg transition-colors font-semibold ml-1">
                      + Building
                    </button>
                  </div>
                </div>

                {/* Buildings */}
                {expandedZones[zone.id] && (
                  <div className="p-4 bg-gray-50/50">
                    {zone.buildings?.length > 0 ? (
                      <div className="space-y-2">
                        {zone.buildings.map(building => (
                          <div key={building.id} className={`bg-white rounded-xl border overflow-hidden ${building.is_active ? 'border-gray-200' : 'border-gray-100 opacity-70'}`}>

                            {/* Building Row */}
                            <div className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors">
                              <button className="flex items-center gap-3 flex-1 text-left" onClick={() => toggleBuilding(building.id)}>
                                <span className={`text-gray-400 transition-transform duration-200 ${expandedBuildings[building.id] ? 'rotate-90' : ''}`}>
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                                  </svg>
                                </span>
                                <span className="text-base">🏢</span>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-semibold text-gray-800 text-sm">{building.name}</span>
                                  <StatusBadge active={building.is_active} />
                                  <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{building.floors} floors</span>
                                </div>
                              </button>
                              <div className="flex items-center gap-1 ml-2">
                                <ActionButtons item={building} onEdit={i => openEdit('building', i)} onDelete={i => setConfirm({ show: true, item: i, type: 'building' })} onToggle={i => handleToggle('building', i)} />
                                <button onClick={e => { e.stopPropagation(); openCreate('floor', building.id); }} className="text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-1.5 rounded-lg transition-colors font-semibold ml-1">
                                  + Floor
                                </button>
                              </div>
                            </div>

                            {/* Floors */}
                            {expandedBuildings[building.id] && (
                              <div className="border-t border-gray-100 bg-gray-50/40">
                                {building.floors_list?.length > 0 ? building.floors_list.map(floor => (
                                  <div key={floor.id} className={`px-5 py-3 border-b border-gray-100 last:border-b-0 ${!floor.is_active ? 'opacity-60' : ''}`}>
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-sm">📐</span>
                                        <span className="font-semibold text-gray-700 text-sm">{floor.name}</span>
                                        <span className="text-xs bg-indigo-50 text-indigo-600 border border-indigo-100 px-1.5 py-0.5 rounded-md">L{floor.level}</span>
                                        <StatusBadge active={floor.is_active} />
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <ActionButtons item={floor} onEdit={i => openEdit('floor', i)} onDelete={i => setConfirm({ show: true, item: i, type: 'floor' })} onToggle={i => handleToggle('floor', i)} />
                                        <button onClick={() => openCreate('room', floor.id)} className="text-xs text-violet-600 hover:bg-violet-50 border border-violet-200 px-2 py-1 rounded-lg transition-colors font-semibold ml-1">
                                          + Room
                                        </button>
                                      </div>
                                    </div>
                                    {/* Rooms */}
                                    <div className="pl-6">
                                      {floor.rooms?.length > 0 ? (
                                        <div className="flex flex-wrap gap-2 mt-1">
                                          {floor.rooms.map(room => (
                                            <div key={room.id} className={`group inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border font-medium cursor-default ${
                                              room.is_active ? 'bg-violet-50 border-violet-200 text-violet-700' : 'bg-gray-50 border-gray-200 text-gray-400'
                                            }`}>
                                              🚪 {room.name}
                                              <span className="opacity-50">({room.capacity})</span>
                                              {/* Hover actions */}
                                              <span className="hidden group-hover:inline-flex items-center gap-0.5 ml-1 border-l border-violet-200 pl-1.5">
                                                <button title={room.is_active ? 'Deactivate' : 'Activate'} onClick={() => handleToggle('room', room)} className="hover:text-emerald-600 transition-colors">
                                                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                                      d={room.is_active ? "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" : "M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"} />
                                                  </svg>
                                                </button>
                                                <button title="Edit" onClick={() => openEdit('room', room)} className="hover:text-brand-600 transition-colors">
                                                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                  </svg>
                                                </button>
                                                <button title="Delete" onClick={() => setConfirm({ show: true, item: room, type: 'room' })} className="hover:text-red-600 transition-colors">
                                                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                  </svg>
                                                </button>
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      ) : (
                                        <span className="text-xs text-gray-400 italic">No rooms yet</span>
                                      )}
                                    </div>
                                  </div>
                                )) : (
                                  <div className="py-5 text-center text-sm text-gray-400 italic">
                                    No floors added yet — click "+ Floor" to get started
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="border-2 border-dashed border-brand-100 bg-brand-50/40 rounded-xl py-8 text-center">
                        <div className="text-3xl mb-2">🏢</div>
                        <p className="text-sm text-gray-500">No buildings in this zone.</p>
                        <button onClick={() => openCreate('building', zone.id)} className="mt-2 text-sm text-brand-600 hover:text-brand-800 font-semibold">
                          + Add First Building
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Right-side Drawer ── */}
      <Drawer show={drawer.show} onClose={closeDrawer} title={`${typeIcon[drawer.type] || ''} ${drawerTitle}`}>
        <form onSubmit={handleSubmit} className="space-y-5 h-full flex flex-col">
          {formError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {formError}
            </div>
          )}

          <FormField label="Name" required hint={`e.g. ${drawer.type === 'zone' ? 'Technology Zone' : drawer.type === 'building' ? 'Building A' : drawer.type === 'floor' ? 'Ground Floor' : 'Meeting Room 1'}`}>
            <input
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter name..."
              className={inputClass}
            />
          </FormField>

          {(drawer.type === 'zone' || drawer.type === 'building') && (
            <FormField label="Description">
              <textarea
                rows={3}
                placeholder="Brief description (optional)..."
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                className={`${inputClass} resize-none`}
              />
            </FormField>
          )}

          {drawer.type === 'building' && (
            <FormField label="Total Floors" hint="Number of physical floors in this building">
              <input type="number" min="0" placeholder="e.g. 12" value={formData.floors}
                onChange={e => setFormData({ ...formData, floors: e.target.value })} className={inputClass} />
            </FormField>
          )}

          {drawer.type === 'floor' && (
            <FormField label="Floor Level" hint="0 = Ground, 1 = 1st Floor, etc.">
              <input type="number" min="0" placeholder="e.g. 1" value={formData.level}
                onChange={e => setFormData({ ...formData, level: e.target.value })} className={inputClass} />
            </FormField>
          )}

          {drawer.type === 'room' && (
            <FormField label="Capacity (people)" hint="Maximum number of people this room can hold">
              <input type="number" min="0" placeholder="e.g. 20" value={formData.capacity}
                onChange={e => setFormData({ ...formData, capacity: e.target.value })} className={inputClass} />
            </FormField>
          )}

          {/* Spacer */}
          <div className="flex-1" />

          {/* Footer */}
          <div className="flex gap-3 pt-4 border-t border-gray-100">
            <button type="button" onClick={closeDrawer}
              className="flex-1 px-4 py-2.5 text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={submitting}
              className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-md shadow-brand-200 disabled:opacity-60 flex items-center justify-center gap-2 transition-all">
              {submitting ? (
                <>
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Saving...
                </>
              ) : drawer.mode === 'edit' ? 'Save Changes' : 'Create'}
            </button>
          </div>
        </form>
      </Drawer>

      {/* ── Delete Confirm ── */}
      <ConfirmDialog
        show={confirm.show}
        onClose={() => setConfirm(c => ({ ...c, show: false }))}
        onConfirm={handleDelete}
        title={`Delete ${confirm.type ? confirm.type.charAt(0).toUpperCase() + confirm.type.slice(1) : ''}?`}
        message={`Are you sure you want to delete "${confirm.item?.name}"? This action cannot be undone and will also remove all nested items inside it.`}
        confirmLabel="Yes, Delete"
      />
    </div>
  );
};

export default ManageZones;
