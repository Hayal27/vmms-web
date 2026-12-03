import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { TenantsApi } from '../../../infrastructure/api';
import FormField from '../../../shared/components/atoms/FormField';

const TenantEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tenant, setTenant] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', status: '' });
  
  useEffect(() => {
    const fetchTenant = async () => {
      try {
        setLoading(true);
        const res = await TenantsApi.getById(id);
        const t = res.data?.data || res.data;
        if(t){
          setTenant(t);
          setFormData({ name: t.name||'', email: t.email||'', phone: t.phone||'', status: t.status||'active' });
        }
      } catch (e) {
        console.error("Failed to load tenant", e);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchTenant();
  }, [id]);

  const handleChange = (field, value) => setFormData(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await TenantsApi.update(id, formData);
      navigate(`/tenants/${id}`);
    } catch (e) {
      console.error("Failed to update tenant", e);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-screen"><div className="spinner-border text-primary" role="status"></div></div>;

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 overflow-hidden mt-8">
        <div className="bg-slate-900 border-b border-slate-800 px-8 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">Edit Tenant</h1>
            <p className="text-slate-400 text-sm">Update organization details for {tenant?.name}</p>
          </div>
          <button onClick={() => navigate(`/tenants/${id}`)} className="text-slate-400 hover:text-white transition-colors">
            <i className="bi bi-x-lg text-xl"></i>
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <FormField
            type="text" label="Organization Name" value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)} required icon="bi-building"
          />
          <FormField
            type="email" label="Contact Email" value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)} required icon="bi-envelope"
          />
          <FormField
            type="tel" label="Contact Phone" value={formData.phone}
            onChange={(e) => handleChange('phone', e.target.value)} required icon="bi-telephone"
          />
          <FormField
            type="select" label="Status" value={formData.status}
            onChange={(e) => handleChange('status', e.target.value)}
            options={[{value:'active', label:'Active'}, {value:'pending', label:'Pending'}, {value:'suspended', label:'Suspended'}]}
          />
          
          <div className="pt-6 flex gap-4 border-t border-slate-100">
            <button type="button" onClick={() => navigate(`/tenants/${id}`)} className="flex-1 px-6 py-3 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex-1 px-6 py-3 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default TenantEdit;
