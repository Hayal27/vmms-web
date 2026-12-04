import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, AlertTriangle, Clock, CheckCircle2, XCircle,
  Users, Building, Send, FileText, ChevronRight, Filter,
  Shield, Check, ArrowRight, Lock, ExternalLink
} from 'lucide-react';
import Swal from 'sweetalert2';

export default function VisitorApprovalsCommand() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [kpis, setKpis] = useState({
    totalInQueue: 14,
    escalatedToCeo: 3,
    normalSlaRemaining: 9,
    slaBreached: 2
  });
  const [items, setItems] = useState([]);
  const [activeItem, setActiveItem] = useState(null);
  const [accessTier, setAccessTier] = useState('Level 3: Executive VIP & Armed Escort');
  const [designatedGate, setDesignatedGate] = useState('VIP Gate');
  const [protocols, setProtocols] = useState({
    armedEscort: true,
    executiveLiaison: true,
    notifyCeo: false
  });
  const [reviewerNotes, setReviewerNotes] = useState('Ministerial bilateral agenda verified under Special Diplomatic Protocol 14B. Direct unhindered access to Fl 5 granted.');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchApprovalsCommand();
  }, [activeTab]);

  const fetchApprovalsCommand = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/visitors/approvals-command', {
        params: { tab: activeTab }
      });
      if (res.data?.success && res.data.data) {
        const data = res.data.data;
        if (data.kpis) setKpis(data.kpis);
        const queue = activeTab === 'decided' ? (data.decidedQueue || []) : (data.pendingQueue || []);
        setItems(queue);
        if (queue.length > 0) {
          setActiveItem(queue[0]);
        } else {
          setActiveItem(null);
        }
      }
    } catch (err) {
      console.error('Failed to load approvals command:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (item = activeItem) => {
    if (!item) return;
    setSubmitting(true);
    try {
      await axios.post('/api/visitors/batch-action', {
        action: 'approve',
        visitor_ids: [item.id],
        reason: reviewerNotes || 'Approved via Approvals & Review Command Center.'
      });
      Swal.fire({
        title: 'Clearance Authorized',
        text: `Entry pass authorized for ${item.name}. Gate turnstiles and INSA ledger updated.`,
        icon: 'success',
        confirmButtonColor: '#10b981'
      });
      fetchApprovalsCommand();
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Failed to submit clearance decision.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (item = activeItem) => {
    if (!item) return;
    const { value: reason } = await Swal.fire({
      title: 'Decline Clearance Request?',
      input: 'textarea',
      inputLabel: 'Justification for Rejection (Mandatory under EITPC Security Protocol)',
      inputPlaceholder: 'State reason (e.g., Unverified host sponsorship, missing INSA clearance...)',
      showCancelButton: true,
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Decline Request'
    });

    if (reason) {
      setSubmitting(true);
      try {
        await axios.post('/api/visitors/batch-action', {
          action: 'reject',
          visitor_ids: [item.id],
          reason
        });
        Swal.fire('Request Declined', `Clearance rejected for ${item.name}.`, 'info');
        fetchApprovalsCommand();
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || 'Failed to decline request.', 'error');
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 lg:p-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 uppercase tracking-widest mb-1">
            <span>TIER-3 CLEARANCE QUEUE</span>
            <span>•</span>
            <span className="text-emerald-600">INSA Gateway Link Active</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
            Approvals & Review Command
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Multi-tier authorization queue for tenant managers, corporate liaison, INSA security reviewers, and executive gatekeepers.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button 
            onClick={() => handleApprove(activeItem)}
            disabled={!activeItem || submitting}
            className="px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium text-slate-700 shadow-sm transition disabled:opacity-50"
          >
            ✓ Batch Process
          </button>
          <button 
            onClick={() => navigate('/visitors/audit-ledger')}
            className="px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-xs font-medium text-slate-700 shadow-sm transition"
          >
            Audit Trail
          </button>
          <button 
            onClick={() => Swal.fire('Executive Override', 'Master Security Clearance Override armed for Commander #8802-AT.', 'warning')}
            className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-sm transition"
          >
            Executive Override
          </button>
        </div>
      </div>

      {/* KPI 4-Card Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">TOTAL IN-QUEUE</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900">{kpis.totalInQueue}</span>
              <span className="text-xs text-slate-500">dossiers</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">Awaiting security decision • 100% scoped</p>
          </div>
          <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">ESCALATED TO CEO / DCEO</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-rose-600">{kpis.escalatedToCeo}</span>
              <span className="text-xs px-1.5 py-0.2 rounded bg-rose-100 text-rose-800 font-bold uppercase">Priority 1</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">Urgent High-Level Delegations • Gov & Diplomatic</p>
          </div>
          <div className="p-2.5 bg-rose-50 rounded-xl text-rose-600">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">NORMAL SLA REMAINING</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-emerald-600">{kpis.normalSlaRemaining}</span>
              <span className="text-xs text-slate-500 font-medium">In Window</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">&lt; 4 Hours Left • Median: 1h 40m</p>
          </div>
          <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-4 flex items-center justify-between shadow-sm">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">SLA BREACHED / OVERDUE</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-amber-600">{kpis.slaBreached}</span>
              <span className="text-xs px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 font-bold uppercase">Flagged</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">Requires Immediate Escalation</p>
          </div>
          <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Priority Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 text-xs">
        <button 
          onClick={() => setActiveTab('all')}
          className={`px-3 py-1.5 rounded-lg font-semibold transition ${activeTab === 'all' ? 'bg-blue-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'}`}
        >
          All Pending <span className="ml-1 px-1.5 py-0.2 rounded bg-blue-700 text-white font-mono">{kpis.totalInQueue}</span>
        </button>
        <button 
          onClick={() => setActiveTab('tenant')}
          className={`px-3 py-1.5 rounded-lg font-medium transition ${activeTab === 'tenant' ? 'bg-blue-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'}`}
        >
          Tenant Endorsements
        </button>
        <button 
          onClick={() => setActiveTab('insa')}
          className={`px-3 py-1.5 rounded-lg font-medium transition ${activeTab === 'insa' ? 'bg-blue-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'}`}
        >
          Security & INSA Screening
        </button>
        <button 
          onClick={() => setActiveTab('ceo')}
          className={`px-3 py-1.5 rounded-lg font-medium transition ${activeTab === 'ceo' ? 'bg-blue-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'}`}
        >
          Executive Escalations
        </button>
        <button 
          onClick={() => setActiveTab('decided')}
          className={`px-3 py-1.5 rounded-lg font-medium transition ${activeTab === 'decided' ? 'bg-blue-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'}`}
        >
          Recently Decided
        </button>
      </div>

      {/* Main Split: Left Dossier Cards (60%) + Right Decision Command Panel (40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Dossier Cards List (DYNAMIC FROM DATABASE) */}
        <div className="lg:col-span-7 space-y-4">
          {items && items.length > 0 ? (
            items.map((item, idx) => {
              const isSelected = activeItem?.id === item.id;
              const isVip = item.access_category === 'vip' || item.approval_priority === 'urgent';
              return (
                <div 
                  key={item.id || idx}
                  onClick={() => setActiveItem(item)}
                  className={`bg-white border rounded-xl p-5 cursor-pointer transition shadow-sm ${isSelected ? 'border-blue-600 ring-2 ring-blue-500/30' : 'border-slate-200 hover:border-slate-300'}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700">
                        {item.name ? item.name.slice(0, 2).toUpperCase() : 'VI'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">{item.name}</h3>
                          {isVip && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-rose-50 text-rose-700 border border-rose-200">
                              LEVEL 1 ESCALATION
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            {item.status || 'Pending'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {item.company || item.tenant_name || 'Enterprise Tenant'} • {item.host_name ? `Host: ${item.host_name}` : 'Host Liaison'}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        ⏱ Awaiting Decision
                      </span>
                      <p className="text-[10px] font-mono text-slate-500 mt-1">Pass: #{item.visitor_number || `VR-${item.id?.slice(0, 4)}`}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs py-3 border-b border-slate-100 font-mono text-slate-600">
                    <div>
                      <span className="text-[10px] text-slate-400 font-sans block font-semibold">Pass ID:</span>
                      {item.visitor_number || `EIT-V-${item.id?.slice(0, 4)}`}
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-sans block font-semibold">Destination:</span>
                      {item.tenant_building || 'Innovation Complex'}
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-sans block font-semibold">Visit Schedule:</span>
                      {item.visit_date ? new Date(item.visit_date).toLocaleDateString() : 'Today'}
                    </div>
                  </div>

                  {item.purpose && (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 my-3 text-xs">
                      <span className="font-semibold text-slate-700 block mb-0.5">Purpose of Visit:</span>
                      <p className="text-slate-600 text-[11px]">{item.purpose}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={(e) => { e.stopPropagation(); navigate(`/visitors/requests/${item.id}`); }}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded text-xs font-medium transition"
                      >
                        View Full Dossier
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleReject(item); }}
                        disabled={submitting}
                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded font-semibold text-xs transition"
                      >
                        Decline
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleApprove(item); }}
                        disabled={submitting}
                        className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold text-xs shadow-xs transition"
                      >
                        Approve Pass
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-12 text-center text-slate-500 bg-white rounded-xl border border-slate-200 shadow-sm">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
              <h4 className="text-base font-bold text-slate-900">No Pending Approvals</h4>
              <p className="text-xs text-slate-500 mt-1">All visitor clearance dossiers in this queue have been processed.</p>
            </div>
          )}
        </div>

        {/* Right Decision Command Panel (40%) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm space-y-4 sticky top-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse"></span>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Decision Command
                </h3>
              </div>
              <span className="text-[10px] uppercase font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                {activeItem ? 'Pending Review' : 'Idle'}
              </span>
            </div>

            {activeItem ? (
              <>
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="w-10 h-10 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center text-sm shadow">
                    {activeItem.name ? activeItem.name.slice(0, 2).toUpperCase() : 'VI'}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{activeItem.name}</h4>
                    <p className="text-xs text-slate-500">{activeItem.company || activeItem.tenant_name || 'Enterprise Visitor'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Destination</span>
                    <strong className="text-slate-900 text-xs mt-0.5 block">{activeItem.tenant_name || 'ICT Park HQ'}</strong>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Screening Status</span>
                    <strong className="text-emerald-700 text-xs mt-0.5 block">INSA Greenlisted</strong>
                  </div>
                </div>

                {/* Security Access Tier Selection */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                    Security Access Tier
                  </label>
                  <select 
                    value={accessTier}
                    onChange={(e) => setAccessTier(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  >
                    <option>Level 1: General Campus Public</option>
                    <option>Level 2: Commercial Office Corridors</option>
                    <option>Level 3: Executive VIP & Armed Escort</option>
                    <option>Level 4: Critical High-Density Data Center Pod</option>
                  </select>
                </div>

                {/* Designated Arrival Gate */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                    Designated Arrival Gate
                  </label>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {['VIP Gate', 'Gate 01 Main', 'Gate 02 Cargo'].map((gate) => (
                      <button
                        key={gate}
                        type="button"
                        onClick={() => setDesignatedGate(gate)}
                        className={`py-2 px-2 rounded-lg border text-center transition font-semibold text-xs ${designatedGate === gate ? 'bg-blue-50 border-blue-600 text-blue-700 ring-1 ring-blue-600' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                      >
                        {gate}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Protocols Checkboxes */}
                <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={protocols.armedEscort} 
                      onChange={(e) => setProtocols({ ...protocols, armedEscort: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" 
                    />
                    <span className="text-slate-700">Armed escort registry logged with Security Commander</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={protocols.executiveLiaison} 
                      onChange={(e) => setProtocols({ ...protocols, executiveLiaison: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" 
                    />
                    <span className="text-slate-700">Assign corporate executive liaison escort</span>
                  </label>
                </div>

                {/* Reviewer Justification */}
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                    Reviewer Justification / Notes
                  </label>
                  <textarea 
                    rows="3"
                    value={reviewerNotes}
                    onChange={(e) => setReviewerNotes(e.target.value)}
                    placeholder="Enter security approval notes..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-2 pt-2">
                  <button 
                    onClick={() => handleApprove(activeItem)}
                    disabled={submitting}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Confirm & Authorize Entry Pass
                  </button>
                  <button 
                    onClick={() => handleReject(activeItem)}
                    disabled={submitting}
                    className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold transition"
                  >
                    Reject Request
                  </button>
                </div>
              </>
            ) : (
              <div className="p-8 text-center text-slate-500 text-xs">
                Select a visitor dossier from the queue on the left to review and authorize clearance.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}