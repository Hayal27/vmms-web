import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/services/AuthContext';
import { ConfigManager } from '../../../core/config/SystemConfig';
import { TenantsApi } from '../../../infrastructure/api';
import LoadingSpinner from '../../../shared/components/atoms/LoadingSpinner';
import Button from '../../../shared/components/atoms/Button';

/**
 * 🎯 PREMIUM TENANT DASHBOARD - VMMS Enterprise
 */
const CurrentTenantProfile = () => {
  const { state: authState } = useAuth();
  const navigate = useNavigate();
  
  // State Management
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState(null);
  const [currentSection, setCurrentSection] = useState(0); // 0: Portal, 1: Identity, 2: Staff, 3: Materials, 4: Activity
  
  // Data State
  const [staff, setStaff] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [loadingActivities, setLoadingActivities] = useState(false);
  
  // UI State
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [addingStaff, setAddingStaff] = useState(false);
  const [newStaff, setNewStaff] = useState({
    fname: '',
    lname: '',
    email: '',
    phone: '',
    sex: 'M',
    user_name: '',
    password: '',
    role_id: 4, 
    position: ''
  });

  // Fetch current user's tenant data
  const fetchCurrentTenant = useCallback(async () => {
    try {
      setLoading(true);
      if (!authState.user) throw new Error('User not authenticated');

      const response = await TenantsApi.getCurrentUserTenant();
      if (response.data?.success && response.data?.data) {
        const tenantData = response.data.data;
        
        // Process tenant data
        const processedTenant = {
          ...tenantData,
          branding: typeof tenantData.branding === 'string' ? JSON.parse(tenantData.branding || '{}') : tenantData.branding || {},
          currentUser: {
            userId: authState.user,
            fullName: `${tenantData.user_fname || 'User'} ${tenantData.user_lname || ''}`.trim(),
            userName: tenantData.user_name || '',
            email: tenantData.user_email || '',
            roleName: tenantData.role_name || 'Portal User',
            tenantRole: tenantData.tenant_role || 'Executive',
            department: tenantData.department_name || 'Management',
            isOnline: tenantData.online_flag || true,
            avatar: tenantData.avatar_url || null,
            permissions: typeof tenantData.permissions === 'string' ? JSON.parse(tenantData.permissions || '{}') : tenantData.permissions || {}
          },
          kpis: {
            activeVisitors: parseInt(tenantData.active_visitors) || 0,
            activeMaterials: parseInt(tenantData.active_materials) || 0,
            totalUsers: parseInt(tenantData.total_users) || 0,
            totalMaterials: parseInt(tenantData.total_materials) || 0,
            approvalRate: parseFloat(tenantData.approval_rate) || 0,
            avgSpeed: tenantData.avg_approval_time || 'N/A'
          }
        };
        setTenant(processedTenant);
      }
    } catch (err) {
      console.error('❌ Error fetching tenant:', err);
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [authState.user]);

  const fetchStaff = useCallback(async (id) => {
    try {
      const res = await TenantsApi.getUsers(id);
      const users = res.data?.data?.users || res.data?.users || [];
      setStaff(users.map(u => ({
        id: u.user_id || u.id,
        name: `${u.fname || ''} ${u.lname || ''}`.trim() || u.user_name,
        email: u.email,
        role: u.tenant_role || u.position || 'Staff',
        status: u.user_status === 'active' || u.is_active ? 'active' : 'inactive',
        lastLogin: u.last_login || new Date()
      })));
    } catch (e) { console.error(e); }
  }, []);

  const fetchMaterials = useCallback(async (id) => {
    try {
      setLoadingMaterials(true);
      const res = await TenantsApi.getMaterials(id);
      setMaterials(res.data?.data || res.data || []);
    } catch (e) { console.error(e); }
    finally { setLoadingMaterials(false); }
  }, []);

  const fetchActivities = useCallback(async (id) => {
    try {
      setLoadingActivities(true);
      const res = await TenantsApi.getActivities(id);
      setActivities(res.data?.data || res.data || []);
    } catch (e) { console.error(e); }
    finally { setLoadingActivities(false); }
  }, []);

  useEffect(() => {
    fetchCurrentTenant();
  }, [fetchCurrentTenant]);

  useEffect(() => {
    if (tenant?.id) {
      fetchStaff(tenant.id);
      fetchMaterials(tenant.id);
      fetchActivities(tenant.id);
    }
  }, [tenant?.id, fetchStaff, fetchMaterials, fetchActivities]);

  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!tenant?.id) return;
    try {
      setAddingStaff(true);
      const response = await TenantsApi.addUser(tenant.id, newStaff);
      if (response.data?.success) {
        setShowAddStaffModal(false);
        setNewStaff({ fname: '', lname: '', email: '', phone: '', sex: 'M', user_name: '', password: '', role_id: 4, position: '' });
        fetchStaff(tenant.id);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add staff');
    } finally { setAddingStaff(false); }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <LoadingSpinner size="large" color="#6366f1" />
        <p className="mt-4 text-slate-500 font-bold uppercase tracking-widest text-xs">Accessing Enterprise Vault...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-10 text-center border border-red-100">
        <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <i className="bi bi-shield-lock-fill text-4xl"></i>
        </div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">Vault Access Denied</h2>
        <p className="text-slate-500 mb-8">{error}</p>
        <Button onClick={() => window.location.reload()} className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold">Retry Protocol</Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20">
      {/* Dynamic Background */}
      <div className="fixed inset-0 pointer-events-none opacity-40 z-0">
        <div className="absolute top-[-10%] right-[-10%] w-1/2 h-1/2 rounded-full bg-indigo-200 blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-1/2 h-1/2 rounded-full bg-blue-100 blur-[120px]"></div>
      </div>

      <div className="container-fluid py-8 relative z-10">
        {/* ✨ PREMIUM NAVIGATION ✨ */}
        <div className="max-w-7xl mx-auto mb-10 px-4">
          <div className="bg-white/80 backdrop-blur-2xl rounded-[32px] p-2 shadow-xl shadow-slate-200/50 border border-white/50 flex flex-wrap items-center justify-center gap-2">
            {[
              { id: 0, label: 'Portal', icon: 'bi-grid-1x2-fill' },
              { id: 1, label: 'Identity', icon: 'bi-building-fill' },
              { id: 2, label: 'Staff', icon: 'bi-people-fill' },
             
              { id: 4, label: 'Activity', icon: 'bi-journal-text' }
            ].map((nav) => (
              <button 
                key={nav.id}
                onClick={() => setCurrentSection(nav.id)}
                className={`flex items-center gap-3 px-6 py-3 rounded-2xl transition-all border-0 bg-transparent whitespace-nowrap ${
                  currentSection === nav.id 
                  ? 'bg-slate-900 text-white shadow-xl shadow-slate-900/20 scale-105' 
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                }`}
              >
                <i className={`bi ${nav.icon} ${currentSection === nav.id ? 'text-indigo-400' : ''}`}></i>
                <span className="text-xs font-black uppercase tracking-widest">{nav.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4">
          {/* SECTION 0: PORTAL HERO */}
          {currentSection === 0 && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Profile Card */}
                <div className="lg:col-span-8">
                  <div className="relative overflow-hidden bg-slate-900 rounded-[40px] shadow-2xl p-10 lg:p-14 text-white text-start">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 blur-[100px]"></div>
                    <div className="relative z-10 flex flex-col md:flex-row gap-10 items-center md:items-start text-center md:text-left">
                      <div className="relative shrink-0">
                        <div className="absolute -inset-4 bg-indigo-500/20 rounded-full blur-2xl animate-pulse"></div>
                        <div className="relative p-1 rounded-full bg-gradient-to-tr from-indigo-500 via-white to-blue-500 shadow-2xl">
                          {tenant.currentUser?.avatar ? (
                            <img src={tenant.currentUser.avatar} className="w-36 h-36 lg:w-40 lg:h-40 rounded-full object-cover border-4 border-white" alt="Profile" />
                          ) : (
                            <div className="w-36 h-36 lg:w-40 lg:h-40 rounded-full bg-slate-800 flex items-center justify-center text-5xl font-black border-4 border-white/20">
                              {tenant.currentUser?.fullName?.charAt(0)}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap gap-2 mb-6 justify-center md:justify-start">
                          <span className="px-5 py-1.5 rounded-full bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest">{tenant.currentUser.tenantRole}</span>
                          <span className="px-5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-white text-[10px] font-bold border border-white/20">ID: #{tenant.currentUser.userId}</span>
                        </div>
                        <h1 className="text-3xl lg:text-4xl font-black tracking-tight mb-4">{tenant.currentUser.fullName}</h1>
                        <p className="text-slate-300 font-medium mb-8 max-w-xl">Administrator for <span className="text-white font-bold">{tenant.name}</span>. Managing enterprise security and organizational assets.</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-8 border-t border-white/10">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-indigo-400"><i className="bi bi-envelope-at-fill"></i></div>
                            <div className="truncate"><div className="text-[10px] uppercase font-bold text-slate-500">Corporate Email</div><div className="font-bold text-sm truncate">{tenant.currentUser.email}</div></div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-indigo-400"><i className="bi bi-shield-check"></i></div>
                            <div><div className="text-[10px] uppercase font-bold text-slate-500">Security Dept</div><div className="font-bold text-sm">{tenant.currentUser.department}</div></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Status Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                    {[
                      { label: 'Active Visitors', val: tenant.kpis.activeVisitors, icon: 'bi-person-badge', color: 'indigo' },
                      { label: 'Asset Movements', val: tenant.kpis.activeMaterials, icon: 'bi-box-seam', color: 'blue' },
                      { label: 'Total Staff', val: tenant.kpis.totalUsers, icon: 'bi-people', color: 'slate' }
                    ].map((st, i) => (
                      <div key={i} className="bg-white p-6 rounded-[32px] shadow-xl border border-white flex items-center gap-5 transition-all hover:scale-[1.03]">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl bg-${st.color}-50 text-${st.color}-600`}>
                          <i className={`bi ${st.icon}`}></i>
                        </div>
                        <div className="text-start">
                          <div className="text-2xl font-black text-slate-800 tracking-tighter">{st.val}</div>
                          <div className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">{st.label}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sidebar Snapshot */}
                <div className="lg:col-span-4 flex flex-col gap-8">
                  <div className="bg-white rounded-[40px] shadow-2xl border border-white p-8 flex-1 text-start">
                    <div className="flex items-center justify-between mb-8">
                      <h3 className="text-xl font-black text-slate-800">Recent Activity</h3>
                      <button onClick={() => setCurrentSection(4)} className="text-indigo-600 text-xs font-bold bg-transparent border-0">Audit Log</button>
                    </div>
                    <div className="space-y-6">
                      {activities.slice(0, 4).map((act, i) => (
                        <div key={i} className="flex gap-4 relative">
                          {i !== 3 && <div className="absolute top-10 bottom-0 left-5 w-px bg-slate-100"></div>}
                          <div className="w-10 h-10 rounded-xl bg-slate-50 flex-shrink-0 flex items-center justify-center text-slate-500 border border-slate-100 z-10">
                            <i className="bi bi-dot text-2xl"></i>
                          </div>
                          <div className="flex-1">
                            <div className="text-sm font-bold text-slate-800 line-clamp-1">{act.description}</div>
                            <div className="text-[10px] text-slate-400 uppercase font-black">{new Date(act.created_at).toLocaleTimeString()}</div>
                          </div>
                        </div>
                      ))}
                      {activities.length === 0 && <p className="text-slate-400 italic text-sm">No recent trace logs</p>}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 1: IDENTITY */}
          {currentSection === 1 && (
            <div className="animate-in fade-in zoom-in-95 duration-500">
               <div className="bg-white rounded-[48px] shadow-2xl border border-white overflow-hidden">
                  <div className="relative h-64 bg-slate-800">
                     <div className="absolute inset-0 opacity-80" style={{ background: `linear-gradient(225deg, ${tenant.branding?.primaryColor || '#6366f1'} 0%, ${tenant.branding?.secondaryColor || '#1e293b'} 100%)` }}></div>
                     <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
                     <div className="absolute -bottom-16 left-12 flex items-end gap-8">
                        <div className="w-32 h-32 rounded-[24px] bg-white shadow-2xl p-5 flex items-center justify-center border-4 border-white">
                           {tenant.branding?.logo ? (
                             <img src={tenant.branding.logo} className="max-w-full max-h-full object-contain" alt="Logo" />
                           ) : (
                             <span className="text-5xl font-black text-slate-900">{tenant.name?.charAt(0)}</span>
                           )}
                        </div>
                        <div className="mb-20 text-start">
                           <h1 className="text-3xl font-black text-white tracking-tight drop-shadow-md capitalize">{tenant.name}</h1>
                           <div className="flex gap-3">
                              <span className="px-4 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-[10px] font-bold">#{tenant.tenant_code}</span>
                              <span className="px-4 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest">{tenant.status}</span>
                           </div>
                        </div>
                     </div>
                  </div>
                  <div className="pt-28 pb-16 px-12 grid grid-cols-1 lg:grid-cols-3 gap-16 text-start">
                     <div className="lg:col-span-2">
                        <h3 className="text-2xl font-black text-slate-800 mb-8 flex items-center gap-3"><div className="w-2 h-8 bg-indigo-500 rounded-full"></div>Organization Profile</h3>
                        <p className="text-lg text-slate-600 leading-relaxed mb-12">Global entity categorized under <span className="text-slate-900 font-bold">{tenant.business_type}</span>, operating in the <span className="text-slate-900 font-bold">{tenant.zone}</span> district.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                           {[
                             { label: 'Commercial Name', val: tenant.company_name || tenant.name, icon: 'bi-building' },
                             { label: 'Operational Zone', val: tenant.zone, icon: 'bi-geo-alt' },
                             { label: 'Corporate Tier', val: tenant.category || 'Strategic', icon: 'bi-shield-check' },
                             { label: 'Asset Base', val: `${tenant.kpis.totalMaterials} Units`, icon: 'bi-boxes' }
                           ].map((info, i) => (
                             <div key={i} className="flex gap-5 p-6 rounded-3xl bg-slate-50 border border-slate-100 group hover:bg-white hover:shadow-xl transition-all">
                                <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-indigo-500 text-xl group-hover:scale-110 transition-transform"><i className={`bi ${info.icon}`}></i></div>
                                <div><div className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">{info.label}</div><div className="text-slate-800 font-bold">{info.val}</div></div>
                             </div>
                           ))}
                        </div>
                     </div>
                     <div className="bg-slate-50 rounded-[40px] p-10 border border-slate-100">
                        <h4 className="text-xl font-black text-slate-900 mb-8">Facility Node</h4>
                        <div className="space-y-8">
                           <div><div className="text-[10px] font-black uppercase text-slate-400 mb-2">Primary Email</div><div className="text-slate-800 font-bold break-all">{tenant.email}</div></div>
                           <div><div className="text-[10px] font-black uppercase text-slate-400 mb-2">Corporate Phone</div><div className="text-slate-800 font-bold">{tenant.phone || 'N/A'}</div></div>
                           <div><div className="text-[10px] font-black uppercase text-slate-400 mb-2">Deployment Hub</div><div className="text-slate-800 font-bold">{tenant.building} | Floor {tenant.floor}</div></div>
                        </div>
                     </div>
                  </div>
               </div>
            </div>
          )}

          {/* SECTION 2: STAFF */}
          {currentSection === 2 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-white rounded-[48px] shadow-2xl border border-white p-10">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-12 text-start">
                  <div>
                    <h3 className="text-3xl font-black text-slate-800 tracking-tight">Staffing Resources</h3>
                    <p className="text-slate-500 font-medium">Deploying and managing operational personnel</p>
                  </div>
                  {parseInt(authState.role_id) !== 4 && (
                    <button onClick={() => setShowAddStaffModal(true)} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-black flex items-center gap-3 hover:bg-indigo-600 transition-all shadow-xl shadow-slate-900/10 border-0">
                      <i className="bi bi-person-plus-fill"></i> Add Staff Member
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {staff.map((s, i) => (
                    <div key={i} className="p-6 rounded-[32px] bg-slate-50 border border-slate-100 hover:bg-white hover:shadow-2xl transition-all group text-start">
                      <div className="flex items-start justify-between mb-6">
                        <div className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center text-3xl font-black group-hover:scale-110 transition-transform">{s.name.charAt(0)}</div>
                        <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${s.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>{s.status}</span>
                      </div>
                      <h4 className="text-xl font-bold text-slate-800 truncate">{s.name}</h4>
                      <div className="text-[10px] font-black uppercase text-indigo-500 tracking-widest mb-4">{s.role}</div>
                      <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                        <div className="text-[10px] font-bold text-slate-400">Join Date: {new Date(s.lastLogin).toLocaleDateString()}</div>
                        <div className="flex gap-2">
                          {parseInt(authState.role_id) !== 4 && (
                            <button className="w-8 h-8 rounded-lg bg-white border border-slate-100 text-slate-400 hover:text-indigo-600"><i className="bi bi-pencil"></i></button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {staff.length === 0 && <div className="py-20 text-center"><i className="bi bi-people text-5xl text-slate-100 mb-4 block"></i><p className="text-slate-400 font-bold">No staff records found</p></div>}
              </div>
            </div>
          )}

          {/* SECTION 3: MATERIALS */}
          {currentSection === 3 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-white rounded-[48px] shadow-2xl border border-white p-10">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-12 text-start">
                  <div>
                    <h3 className="text-3xl font-black text-slate-800 tracking-tight">Goods Repository</h3>
                    <p className="text-slate-500 font-medium">Tracking technical move documents and corporate assets</p>
                  </div>
                  <button onClick={() => navigate('/materials/registration')} className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black flex items-center gap-3 hover:bg-slate-900 transition-all shadow-xl shadow-indigo-600/20 border-0">
                    <i className="bi bi-box-arrow-up"></i> Register Move
                  </button>
                </div>
                <div className="overflow-x-auto text-start">
                  <table className="w-full border-separate border-spacing-y-4">
                    <thead>
                      <tr className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] px-6">
                        <th className="px-6 py-4">Tracking Protocol</th>
                        <th className="px-6 py-4">Schedule</th>
                        <th className="px-6 py-4">Quantity</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Access</th>
                      </tr>
                    </thead>
                    <tbody>
                      {materials.map((m, i) => (
                        <tr key={i} className="group">
                          <td className="px-6 py-5 bg-slate-50 rounded-l-[24px] border-y border-l border-slate-100 font-bold group-hover:bg-white group-hover:shadow-lg transition-all"><span className="text-indigo-600 font-black">#{m.tracking_number}</span></td>
                          <td className="px-6 py-5 bg-slate-50 border-y border-slate-100 group-hover:bg-white group-hover:shadow-lg transition-all">
                            <div className="font-bold text-slate-800">{new Date(m.due_date).toLocaleDateString()}</div>
                            <div className="text-[10px] text-slate-400 font-black">{m.due_time || 'N/A'}</div>
                          </td>
                          <td className="px-6 py-5 bg-slate-50 border-y border-slate-100 group-hover:bg-white group-hover:shadow-lg transition-all">
                            <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center font-black">{m.quantity || 0}</div>
                          </td>
                          <td className="px-6 py-5 bg-slate-50 border-y border-slate-100 group-hover:bg-white group-hover:shadow-lg transition-all">
                            <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${m.status === 'approved' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>{m.status}</span>
                          </td>
                          <td className="px-6 py-5 bg-slate-50 rounded-r-[24px] border-y border-r border-slate-100 group-hover:bg-white group-hover:shadow-lg transition-all">
                            <button className="w-10 h-10 rounded-xl bg-white border border-slate-100 text-slate-400 hover:text-indigo-600 focus:outline-none"><i className="bi bi-eye-fill"></i></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {materials.length === 0 && !loadingMaterials && <div className="py-20 text-center"><i className="bi bi-box-seam text-5xl text-slate-100 mb-4 block"></i><p className="text-slate-400 font-bold">No material records detected</p></div>}
                {loadingMaterials && <div className="py-20 flex flex-col items-center gap-4 text-slate-400"><LoadingSpinner size="medium" color="#6366f1" /> <span className="text-xs font-black uppercase tracking-widest">Scanning Vault...</span></div>}
              </div>
            </div>
          )}

          {/* SECTION 4: ACTIVITY LOGS */}
          {currentSection === 4 && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
               <div className="bg-white rounded-[48px] shadow-2xl border border-white p-10">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mb-12 text-start">
                     <div>
                        <h3 className="text-3xl font-black text-slate-800 tracking-tight">Audit Trail Sentinel</h3>
                        <p className="text-slate-500 font-medium">Cryptographic chronicle of all organizational events</p>
                     </div>
                     <span className="px-5 py-2 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100 flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div> Live Audit Protocol Active</span>
                  </div>
                  <div className="relative text-start">
                     <div className="absolute top-0 bottom-0 left-[23px] w-px bg-slate-100"></div>
                     <div className="space-y-10">
                        {activities.map((act, i) => (
                           <div key={i} className="flex gap-8 group relative">
                              <div className="w-12 h-12 rounded-2xl bg-white shadow-lg flex-shrink-0 flex items-center justify-center text-slate-800 border border-slate-100 z-10 group-hover:scale-110 transition-transform"><i className="bi bi-shield-check"></i></div>
                              <div className="flex-1 bg-slate-50 rounded-[32px] p-8 border border-slate-100 group-hover:bg-white group-hover:shadow-2xl transition-all">
                                 <div className="flex flex-col sm:flex-row justify-between gap-4 mb-4">
                                    <div className="flex items-center gap-3">
                                       <span className="px-3 py-1 rounded-lg bg-indigo-500 text-white text-[10px] font-black uppercase tracking-widest">{act.activity_type}</span>
                                       <span className="text-slate-900 font-black">{act.full_name || 'System'}</span>
                                    </div>
                                    <div className="text-[10px] font-black uppercase text-slate-400 bg-white px-4 py-1.5 rounded-full">{new Date(act.created_at).toLocaleString()}</div>
                                 </div>
                                 <p className="text-slate-600 font-medium text-lg leading-relaxed">{act.description}</p>
                                 <div className="mt-6 pt-6 border-t border-slate-100 flex gap-6">
                                     <div className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-2"><i className="bi bi-laptop"></i> {act.ip_address}</div>
                                     <div className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-2"><i className="bi bi-hdd-network"></i> Node-X1</div>
                                 </div>
                              </div>
                           </div>
                        ))}
                     </div>
                  </div>
                  {activities.length === 0 && !loadingActivities && <div className="py-20 text-center text-slate-400"><i className="bi bi-journal-text text-5xl mb-4 block"></i><p className="font-bold">Audit archives are clear</p></div>}
                  {loadingActivities && <div className="py-20 flex flex-col items-center gap-4 text-slate-400"><LoadingSpinner size="medium" color="#6366f1" /> <span className="text-xs font-black uppercase tracking-widest">Scanning Logs...</span></div>}
               </div>
            </div>
          )}
        </div>
      </div>

      {/* ADD STAFF MODAL */}
      {showAddStaffModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
           <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-300 border border-white relative text-start">
              <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-indigo-500 to-blue-600"></div>
              <div className="p-10 pb-0 flex justify-between items-center mb-6">
                 <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center text-2xl"><i className="bi bi-person-plus-fill"></i></div>
                 <button onClick={() => setShowAddStaffModal(false)} className="w-10 h-10 rounded-full hover:bg-slate-50 flex items-center justify-center text-slate-400 border-0 bg-transparent"><i className="bi bi-x-lg"></i></button>
              </div>
              <div className="px-10 mb-8">
                 <h3 className="text-2xl font-black text-slate-900 tracking-tight">Add Staff Member</h3>
                 <p className="text-slate-500 text-sm font-medium">Provision new administrative or operational resources.</p>
              </div>
              <form onSubmit={handleAddStaff} className="p-10 pt-0 space-y-8">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-4">First Name</label>
                       <input type="text" className="w-full px-6 py-4 bg-slate-50 border-0 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500" required value={newStaff.fname} onChange={(e) => setNewStaff({...newStaff, fname: e.target.value})} placeholder="John" />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-4">Last Name</label>
                       <input type="text" className="w-full px-6 py-4 bg-slate-50 border-0 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500" required value={newStaff.lname} onChange={(e) => setNewStaff({...newStaff, lname: e.target.value})} placeholder="Doe" />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-4">Corporate Email</label>
                       <input type="email" className="w-full px-6 py-4 bg-slate-50 border-0 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500" required value={newStaff.email} onChange={(e) => setNewStaff({...newStaff, email: e.target.value})} placeholder="john.doe@corp.com" />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-4">Username</label>
                       <input type="text" className="w-full px-6 py-4 bg-slate-50 border-0 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500" required value={newStaff.user_name} onChange={(e) => setNewStaff({...newStaff, user_name: e.target.value})} placeholder="username" />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-4">Clearance Role</label>
                       <select className="w-full px-6 py-4 bg-slate-50 border-0 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500" value={newStaff.role_id} onChange={(e) => setNewStaff({...newStaff, role_id: parseInt(e.target.value)})}>
                          <option value={4}>Tenant Staff</option>
                          <option value={3}>Tenant Manager</option>
                       </select>
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-4">Password</label>
                       <input type="password" placeholder="••••••••" className="w-full px-6 py-4 bg-slate-50 border-0 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500" required value={newStaff.password} onChange={(e) => setNewStaff({...newStaff, password: e.target.value})} />
                    </div>
                 </div>
                 <div className="pt-6 flex gap-4">
                    <button type="button" onClick={() => setShowAddStaffModal(false)} className="flex-1 py-4 bg-slate-50 text-slate-500 rounded-2xl font-black uppercase text-xs tracking-widest border-0">Abort</button>
                    <button type="submit" disabled={addingStaff} className="flex-[2] py-4 bg-slate-900 text-white rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-slate-800 transition-all shadow-xl">
                       {addingStaff ? <LoadingSpinner size="small" color="white" /> : <><i className="bi bi-shield-lock-fill"></i> Deploy Personnel</>}
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
};

export default CurrentTenantProfile;
