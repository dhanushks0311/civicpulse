// client/src/pages/Admin.jsx
// All admin pages

import React, { useState, useEffect } from 'react';
import { PageHeader } from '../components/Layout';
import { Stat, Card, Badge, Button, Input, Select, Textarea, FormGroup, Modal, DetailRow, Spinner, Empty, toast } from '../components/UI';
import * as api from '../api';

// ─────────────────────────────────────────────────────────────────────────────
//  ADMIN DASHBOARD
// ─────────────────────────────────────────────────────────────────────────────
export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api.getStats().then(r => setStats(r.data)).catch(() => toast('Failed to load stats','error'));
  }, []);

  if (!stats) return <Spinner />;

  const catIcons = { Garbage:'🗑️', Water:'💧', Roads:'🛣️', 'Street Lights':'💡', Sewage:'🚰', Encroachment:'🚧', Other:'📌' };
  const maxCat   = Math.max(...(stats.byCategory?.map(c=>c.count) || [1]), 1);

  return (
    <>
      <PageHeader title="Admin Dashboard" subtitle="Municipal overview" />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        <Stat icon="📝" value={stats.total}      label="Total Complaints" color="#3b82f6" />
        <Stat icon="⏳" value={stats.pending}    label="Pending"          color="#f59e0b" />
        <Stat icon="🔧" value={stats.inProgress} label="In Progress"      color="#3b82f6" />
        <Stat icon="✅" value={stats.resolved}   label="Resolved"         color="#10b981" />
        <Stat icon="🚨" value={stats.violations} label="Violations"       color="#f59e0b" />
        <Stat icon="👥" value={stats.citizens}   label="Citizens"         color="#10b981" />
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {/* By Category */}
        <div className="bg-[#161b27] border border-white/8 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">📊 By Category</h3>
          {stats.byCategory?.map(c => (
            <div key={c.category} className="flex items-center gap-3 mb-3">
              <span className="text-base w-5">{catIcons[c.category]||'📌'}</span>
              <span className="text-xs text-gray-400 w-24">{c.category}</span>
              <div className="flex-1 bg-white/5 h-1.5 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all" style={{width:`${c.count/maxCat*100}%`}} />
              </div>
              <span className="text-xs font-bold text-white w-4 text-right">{c.count}</span>
            </div>
          ))}
        </div>

        {/* Recent activity */}
        <div className="bg-[#161b27] border border-white/8 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">⚡ Recent Activity</h3>
          {stats.recent?.map((c, i) => (
            <div key={i} className="py-2.5 border-b border-white/5 last:border-0">
              <p className="text-xs text-gray-600">{c.created_at?.split(' ')[0]}</p>
              <p className="text-sm text-gray-300"><span className="font-mono text-blue-400 text-xs">{c.ref_no}</span> — {c.title}</p>
              <p className="text-xs text-gray-600">by {c.citizen}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  ALL COMPLAINTS (admin)
// ─────────────────────────────────────────────────────────────────────────────
export function AdminComplaints() {
  const [list, setList]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [status, setStatus]     = useState('');
  const [selected, setSelected] = useState(null);
  const [saving, setSaving]     = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [note, setNote]           = useState('');

  const load = () => {
    setLoading(true);
    api.getAllComplaints({ search, status })
      .then(r => setList(r.data))
      .catch(() => toast('Failed to load','error'))
      .finally(() => setLoading(false));
  };
  useEffect(load, [search, status]);

  const open = async (id) => {
    try {
      const r = await api.getComplaint(id);
      setSelected(r.data);
      setNewStatus(r.data.status);
      setNote(r.data.admin_note || '');
    } catch { toast('Failed','error'); }
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.updateComplaintStatus(selected.id, { status: newStatus, note });
      toast(`✅ Updated to "${newStatus}"`, 'success');
      setSelected(null); load();
    } catch(e) { toast(e.response?.data?.error || 'Failed','error'); }
    finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="All Complaints" />
      <div className="flex gap-3 mb-5">
        <Input placeholder="🔍 Search..." value={search} onChange={e=>setSearch(e.target.value)} />
        <Select value={status} onChange={e=>setStatus(e.target.value)} className="w-40">
          <option value="">All Status</option>
          <option>Pending</option><option>In Progress</option><option>Resolved</option>
        </Select>
      </div>
      {loading ? <Spinner /> : list.length === 0 ? <Empty icon="📋" title="No complaints found" /> : (
        <div className="bg-[#161b27] border border-white/8 rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-white/8">
              {['Ref No','Title','Category','Citizen','Date','Status',''].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs text-gray-500 font-semibold uppercase tracking-wide">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {list.map(c => (
                <tr key={c.id} className="border-b border-white/5 hover:bg-white/2">
                  <td className="px-4 py-3 font-mono text-xs text-blue-400">{c.ref_no}</td>
                  <td className="px-4 py-3 text-white font-medium">{c.title}</td>
                  <td className="px-4 py-3 text-gray-400">{c.category}</td>
                  <td className="px-4 py-3 text-gray-400">{c.citizen}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{c.created_at?.split(' ')[0]}</td>
                  <td className="px-4 py-3"><Badge status={c.status} /></td>
                  <td className="px-4 py-3"><Button size="sm" variant="ghost" onClick={()=>open(c.id)}>Manage</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!selected} onClose={()=>setSelected(null)} title={`Manage: ${selected?.ref_no}`}
        footer={<><Button variant="ghost" onClick={()=>setSelected(null)}>Cancel</Button><Button variant="primary" loading={saving} onClick={save}>💾 Save Changes</Button></>}>
        {selected && <>
          <DetailRow label="Title"   value={selected.title} />
          <DetailRow label="Citizen" value={`${selected.citizen} (${selected.citizen_email})`} />
          <DetailRow label="Current" value={<Badge status={selected.status} />} />
          <FormGroup label="Update Status" children={
            <Select value={newStatus} onChange={e=>setNewStatus(e.target.value)}>
              <option>Pending</option><option>In Progress</option><option>Resolved</option>
            </Select>
          } />
          <FormGroup label="Admin Remarks" children={<Textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Add a note..." />} />
        </>}
      </Modal>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  VIOLATIONS (admin)
// ─────────────────────────────────────────────────────────────────────────────
export function AdminViolations() {
  const [list, setList]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus]   = useState('');
  const [sel, setSel]         = useState(null);
  const [pts, setPts]         = useState(50);
  const [extra, setExtra]     = useState('');
  const [note, setNote]       = useState('');
  const [saving, setSaving]   = useState(false);

  const load = () => {
    setLoading(true);
    api.getAllViolations({ status })
      .then(r => setList(r.data))
      .catch(() => toast('Failed','error'))
      .finally(() => setLoading(false));
  };
  useEffect(load, [status]);

  const open = (v) => { setSel(v); setPts(50); setExtra(''); setNote(v.admin_note||''); };

  const review = async (decision) => {
    setSaving(true);
    try {
      const r = await api.reviewViolation(sel.id, { decision, points: pts, note });
      toast(r.data.message, 'success');
      setSel(null); load();
    } catch(e) { toast(e.response?.data?.error||'Failed','error'); }
    finally { setSaving(false); }
  };

  const cancel = async () => {
    setSaving(true);
    try { await api.cancelPoints(sel.id); toast('Points cancelled. Report stays Approved.','success'); setSel(null); load(); }
    catch(e) { toast(e.response?.data?.error||'Failed','error'); }
    finally { setSaving(false); }
  };

  const addPts = async () => {
    const e = parseInt(extra);
    if (!e||e<=0||e>500) return toast('Enter 1–500 points.','error');
    setSaving(true);
    try { const r = await api.addPoints(sel.id, e); toast(`⬆️ Added ${e} pts! New total: ${r.data.newTotal}`,'success'); setSel(null); load(); }
    catch(e2) { toast(e2.response?.data?.error||'Failed','error'); }
    finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="Violation Reports" />
      <div className="flex gap-3 mb-5">
        <Select value={status} onChange={e=>setStatus(e.target.value)} className="w-48">
          <option value="">All Status</option>
          <option value="Pending">Pending Review</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
        </Select>
      </div>
      {loading ? <Spinner /> : list.length === 0 ? <Empty icon="🚨" title="No reports found" /> : (
        <div className="flex flex-col gap-3">
          {list.map(v => (
            <Card key={v.id} onClick={()=>open(v)}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-gray-600 font-mono">{v.ref_no}</p>
                  <p className="text-sm font-semibold text-white mt-0.5">🚨 {v.type}</p>
                  <div className="flex gap-2 mt-2 flex-wrap text-xs text-gray-500">
                    <span>👤 {v.citizen}</span>
                    <span>📅 {v.created_at?.split(' ')[0]}</span>
                    {v.status==='Approved' && <span className={v.points>0?'text-amber-400':'text-red-400'}>{v.points>0?`⭐ ${v.points} pts`:'🚫 Cancelled'}</span>}
                  </div>
                </div>
                <Badge status={v.status} />
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!sel} onClose={()=>setSel(null)} title={`Review: ${sel?.ref_no}`}
        footer={
          sel?.status === 'Pending' ? <>
            <Button variant="danger"   loading={saving} onClick={()=>review('Rejected')}>❌ Reject</Button>
            <Button variant="success"  loading={saving} onClick={()=>review('Approved')}>✅ Approve & Award</Button>
          </> : sel?.status === 'Approved' ? <>
            <Button variant="ghost"    onClick={()=>setSel(null)}>Close</Button>
            <Button variant="success"  loading={saving} size="sm" onClick={addPts}>⬆️ Add Points</Button>
            {sel.points > 0 && <Button variant="gold" loading={saving} size="sm" onClick={cancel}>🚫 Cancel Points</Button>}
          </> : <>
            <Button variant="ghost"   onClick={()=>setSel(null)}>Close</Button>
            <Button variant="success" loading={saving} onClick={()=>review('Approved')}>✅ Approve Instead</Button>
          </>
        }>
        {sel && <>
          <DetailRow label="Violation"  value={sel.type} />
          <DetailRow label="Citizen"    value={`${sel.citizen} (${sel.citizen_email})`} />
          <DetailRow label="Date"       value={sel.created_at?.split(' ')[0]} />
          <DetailRow label="Location"   value={`📍 ${sel.latitude}, ${sel.longitude}`} />
          {sel.description && <DetailRow label="Description" value={sel.description} />}
          {sel.image && <DetailRow label="Evidence" value={<a href={`/uploads/${sel.image}`} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">📎 View file</a>} />}
          {sel.admin_note && <DetailRow label="Admin Note" value={sel.admin_note} />}

          {sel.status === 'Pending' && <>
            <FormGroup label="Points to Award">
              <Input type="number" value={pts} min={1} max={500} onChange={e=>setPts(e.target.value)} />
            </FormGroup>
            <FormGroup label="Remarks">
              <Textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Verification notes..." />
            </FormGroup>
          </>}

          {sel.status === 'Approved' && (
            <div className="mt-4">
              <div className={`rounded-xl p-3 mb-4 text-sm ${sel.points>0?'bg-emerald-500/8 border border-emerald-500/20 text-emerald-400':'bg-red-500/8 border border-red-500/20 text-red-400'}`}>
                {sel.points>0 ? `⭐ ${sel.points} points currently awarded` : '🚫 Points cancelled (0 pts)'}
              </div>
              <FormGroup label="Add Extra Points">
                <Input type="number" value={extra} min={1} max={500} placeholder="e.g. 25" onChange={e=>setExtra(e.target.value)} />
              </FormGroup>
            </div>
          )}
        </>}
      </Modal>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  CITIZENS LIST (admin)
// ─────────────────────────────────────────────────────────────────────────────
export function AdminUsers() {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    api.getAllUsers().then(r=>setUsers(r.data)).catch(()=>toast('Failed','error'));
  }, []);

  return (
    <>
      <PageHeader title="Registered Citizens" />
      <div className="bg-[#161b27] border border-white/8 rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-white/8">
            {['Name','Email','Ward','Complaints','Points','Joined'].map(h=>(
              <th key={h} className="text-left px-4 py-3 text-xs text-gray-500 font-semibold uppercase tracking-wide">{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {users.map(u=>(
              <tr key={u.id} className="border-b border-white/5 hover:bg-white/2">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center text-xs text-white font-bold">{u.name.charAt(0)}</div>
                    <span className="text-white font-medium">{u.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-400">{u.email}</td>
                <td className="px-4 py-3 text-gray-400">{u.ward}</td>
                <td className="px-4 py-3 text-gray-400">{u.complaints}</td>
                <td className="px-4 py-3"><span className="text-amber-400 font-semibold">⭐ {u.points}</span></td>
                <td className="px-4 py-3 text-gray-500 text-xs">{u.created_at?.split(' ')[0]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <Empty icon="👥" title="No citizens registered yet" />}
      </div>
    </>
  );
}
