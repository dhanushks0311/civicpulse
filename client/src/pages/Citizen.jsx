// client/src/pages/Citizen.jsx
// All citizen-facing pages in one file — easy to follow

import React, { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { PageHeader } from '../components/Layout';
import { Stat, Card, Badge, Button, Input, Select, Textarea, FormGroup, Modal, DetailRow, Spinner, Empty, toast } from '../components/UI';
import * as api from '../api';

// ─────────────────────────────────────────────────────────────────────────────
//  DASHBOARD
// ─────────────────────────────────────────────────────────────────────────────
export function Dashboard({ onNavigate }) {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [points, setPoints]         = useState(0);
  const [loading, setLoading]       = useState(true);

  useEffect(() => {
    Promise.all([api.getMyComplaints(), api.getMyViolations()])
      .then(([cr, vr]) => {
        setComplaints(cr.data);
        setPoints(vr.data.totalPoints);
      })
      .catch(() => toast('Failed to load', 'error'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  const pending  = complaints.filter(c => c.status === 'Pending').length;
  const resolved = complaints.filter(c => c.status === 'Resolved').length;

  return (
    <>
      <PageHeader title={`Welcome back, ${user?.name?.split(' ')[0]} 👋`} subtitle="Here's your civic activity overview" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Stat icon="📝" value={complaints.length} label="Total Complaints" color="#3b82f6" />
        <Stat icon="⏳" value={pending}           label="Pending"          color="#f59e0b" />
        <Stat icon="✅" value={resolved}          label="Resolved"         color="#10b981" />
        <Stat icon="⭐" value={points}            label="Points Earned"    color="#f59e0b" />
      </div>
      <div className="bg-[#161b27] border border-white/8 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white mb-4">📋 Recent Complaints</h3>
        {complaints.length === 0
          ? <Empty icon="📝" title="No complaints yet" subtitle="Submit your first complaint using the sidebar" />
          : complaints.slice(0, 4).map(c => (
              <div key={c.id} className="flex items-center justify-between py-3 border-b border-white/5 last:border-0 cursor-pointer hover:opacity-80" onClick={() => onNavigate('my-complaints')}>
                <div>
                  <p className="text-xs text-gray-500 font-mono">{c.ref_no}</p>
                  <p className="text-sm text-white font-medium">{c.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{c.category} · {c.created_at?.split(' ')[0]}</p>
                </div>
                <Badge status={c.status} />
              </div>
            ))}
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  SUBMIT COMPLAINT
// ─────────────────────────────────────────────────────────────────────────────
export function SubmitComplaint({ onSuccess }) {
  const [form, setForm] = useState({ title:'', category:'', description:'', priority:'Medium' });
  const [loc, setLoc]   = useState({ lat:'', lng:'', label:'Click to capture location' });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const captureGPS = () => {
    if (!navigator.geolocation) { simulateLoc(); return; }
    toast('Capturing GPS...', 'info');
    navigator.geolocation.getCurrentPosition(
      p  => { setLoc({ lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6), label: 'GPS Verified ✓' }); toast('Location captured!', 'success'); },
      () => simulateLoc()
    );
  };
  const simulateLoc = () => {
    setLoc({ lat: (12.9716 + Math.random() * 0.01).toFixed(6), lng: (77.5946 + Math.random() * 0.01).toFixed(6), label: 'Simulated (demo)' });
    toast('Using simulated location', 'info');
  };

  const submit = async () => {
    if (!form.title || !form.category || !form.description) return toast('Please fill all required fields.', 'error');
    if (!loc.lat) return toast('Please capture your location.', 'error');
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k, v));
      fd.append('latitude', loc.lat); fd.append('longitude', loc.lng);
      if (file) fd.append('image', file);
      const res = await api.submitComplaint(fd);
      toast(`✅ Complaint ${res.data.ref_no} submitted!`, 'success');
      setForm({ title:'', category:'', description:'', priority:'Medium' });
      setLoc({ lat:'', lng:'', label:'Click to capture location' });
      setFile(null);
      onSuccess();
    } catch (e) {
      toast(e.response?.data?.error || 'Submission failed.', 'error');
    } finally { setLoading(false); }
  };

  return (
    <>
      <PageHeader title="Submit a Complaint" subtitle="Report a municipal issue in your area" />
      <div className="bg-[#161b27] border border-white/8 rounded-2xl p-6 max-w-2xl">
        <FormGroup label="Title *"><Input placeholder="Brief title of the issue" value={form.title} onChange={e => set('title', e.target.value)} /></FormGroup>
        <div className="grid grid-cols-2 gap-4">
          <FormGroup label="Category *">
            <Select value={form.category} onChange={e => set('category', e.target.value)}>
              <option value="">Select...</option>
              {['Garbage','Water','Roads','Street Lights','Sewage','Encroachment','Other'].map(c => <option key={c}>{c}</option>)}
            </Select>
          </FormGroup>
          <FormGroup label="Priority">
            <Select value={form.priority} onChange={e => set('priority', e.target.value)}>
              <option>Low</option><option>Medium</option><option>High</option>
            </Select>
          </FormGroup>
        </div>
        <FormGroup label="Description *"><Textarea placeholder="Describe the issue in detail..." value={form.description} onChange={e => set('description', e.target.value)} /></FormGroup>
        <FormGroup label="Location *">
          <div className="bg-[#1e2435] border border-white/8 rounded-xl p-3 flex items-center gap-3 cursor-pointer hover:border-blue-500/50 transition" onClick={captureGPS}>
            <span className="text-xl">📍</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-white">{loc.lat ? `${loc.lat}°N, ${loc.lng}°E` : 'Click to capture location'}</p>
              <p className="text-xs text-gray-500">{loc.label}</p>
            </div>
            <Button variant="primary" size="sm" type="button" onClick={e => { e.stopPropagation(); captureGPS(); }}>📡 GPS</Button>
          </div>
        </FormGroup>
        <FormGroup label="Upload Photo (optional)">
          <label className="flex flex-col items-center gap-2 border-2 border-dashed border-white/10 rounded-xl p-6 cursor-pointer hover:border-blue-500/40 transition">
            <span className="text-2xl">{file ? '✅' : '📎'}</span>
            <span className="text-sm text-gray-400">{file ? file.name : 'Click to upload photo or video'}</span>
            <input type="file" accept="image/*,video/*" className="hidden" onChange={e => setFile(e.target.files[0])} />
          </label>
        </FormGroup>
        <Button variant="primary" loading={loading} onClick={submit} className="w-full">🚀 Submit Complaint</Button>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  MY COMPLAINTS
// ─────────────────────────────────────────────────────────────────────────────
export function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [status, setStatus]         = useState('');
  const [selected, setSelected]     = useState(null);

  const load = () => {
    setLoading(true);
    api.getMyComplaints({ search, status })
      .then(r => setComplaints(r.data))
      .catch(() => toast('Failed to load', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [search, status]);

  const open = async (id) => {
    try { const r = await api.getComplaint(id); setSelected(r.data); }
    catch { toast('Failed to load', 'error'); }
  };

  return (
    <>
      <PageHeader title="My Complaints" subtitle="Track the status of all your submissions" />
      <div className="flex gap-3 mb-5">
        <Input placeholder="🔍 Search..." value={search} onChange={e => setSearch(e.target.value)} />
        <Select value={status} onChange={e => setStatus(e.target.value)} className="w-40">
          <option value="">All Status</option>
          <option>Pending</option><option>In Progress</option><option>Resolved</option>
        </Select>
      </div>
      {loading ? <Spinner /> : complaints.length === 0 ? <Empty icon="📋" title="No complaints found" /> : (
        <div className="flex flex-col gap-3">
          {complaints.map(c => (
            <Card key={c.id} onClick={() => open(c.id)}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-gray-600 font-mono">{c.ref_no}</p>
                  <p className="text-sm font-semibold text-white mt-0.5">{c.title}</p>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    <span className="text-xs bg-white/5 text-gray-400 px-2 py-0.5 rounded-full">📁 {c.category}</span>
                    <span className="text-xs bg-white/5 text-gray-400 px-2 py-0.5 rounded-full">🔥 {c.priority}</span>
                    <span className="text-xs bg-white/5 text-gray-400 px-2 py-0.5 rounded-full">📅 {c.created_at?.split(' ')[0]}</span>
                  </div>
                </div>
                <Badge status={c.status} />
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.ref_no}>
        {selected && <>
          <DetailRow label="Title"       value={selected.title} />
          <DetailRow label="Status"      value={<Badge status={selected.status} />} />
          <DetailRow label="Category"    value={selected.category} />
          <DetailRow label="Priority"    value={selected.priority} />
          <DetailRow label="Date"        value={selected.created_at?.split(' ')[0]} />
          <DetailRow label="Description" value={selected.description} />
          {selected.admin_note && <DetailRow label="Admin Note" value={selected.admin_note} />}
          {selected.timeline?.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Timeline</p>
              <div className="relative pl-4 border-l border-white/10">
                {selected.timeline.map((t, i) => (
                  <div key={i} className="mb-3 relative">
                    <div className="absolute -left-[17px] top-1 w-2 h-2 rounded-full bg-blue-500 border-2 border-[#161b27]" />
                    <p className="text-xs text-gray-600">{t.at?.split(' ')[0]}</p>
                    <p className="text-sm text-gray-300"><strong className="text-white">{t.status}</strong> — {t.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>}
      </Modal>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  REPORT VIOLATION
// ─────────────────────────────────────────────────────────────────────────────
export function ReportViolation({ onSuccess }) {
  const [form, setForm] = useState({ type:'', description:'' });
  const [loc, setLoc]   = useState({ lat:'', lng:'', label:'Location required for reward' });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (k,v) => setForm(p => ({...p, [k]:v}));
  const captureGPS = () => {
    if (!navigator.geolocation) { simulateLoc(); return; }
    navigator.geolocation.getCurrentPosition(
      p  => { setLoc({ lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6), label: 'GPS Verified ✓' }); toast('Location captured!', 'success'); },
      () => simulateLoc()
    );
  };
  const simulateLoc = () => { setLoc({ lat:(12.9716+Math.random()*0.01).toFixed(6), lng:(77.5946+Math.random()*0.01).toFixed(6), label:'Simulated (demo)' }); toast('Using simulated location','info'); };

  const submit = async () => {
    if (!form.type)  return toast('Select a violation type.', 'error');
    if (!loc.lat)    return toast('Location is mandatory.', 'error');
    if (!file)       return toast('Photo/video evidence required.', 'error');
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k,v));
      fd.append('latitude', loc.lat); fd.append('longitude', loc.lng);
      fd.append('image', file);
      const res = await api.submitViolation(fd);
      toast(`📤 Report ${res.data.ref_no} submitted! Pending review.`, 'success');
      setForm({ type:'', description:'' }); setLoc({ lat:'', lng:'', label:'Location required for reward' }); setFile(null);
      onSuccess();
    } catch(e) { toast(e.response?.data?.error || 'Failed.', 'error'); }
    finally { setLoading(false); }
  };

  return (
    <>
      <PageHeader title="Report Waste Violation" subtitle="Earn points by reporting illegal dumping and littering" />
      {/* Hero banner */}
      <div className="bg-amber-500/8 border border-amber-500/20 rounded-2xl p-5 mb-6 flex items-center gap-4">
        <span className="text-4xl">🎯</span>
        <div className="flex-1">
          <h3 className="font-semibold text-white">Earn Points for Clean Cities</h3>
          <p className="text-sm text-gray-400 mt-0.5">Each verified report earns reward points!</p>
        </div>
        <div className="text-center bg-amber-500/15 border border-amber-500/30 rounded-xl px-4 py-2">
          <p className="text-2xl font-bold text-amber-400">50</p>
          <p className="text-[10px] text-gray-500 uppercase">pts/report</p>
        </div>
      </div>
      <div className="bg-[#161b27] border border-white/8 rounded-2xl p-6 max-w-2xl">
        <FormGroup label="Violation Type *">
          <Select value={form.type} onChange={e => set('type', e.target.value)}>
            <option value="">Select type...</option>
            {['Public Littering','Illegal Dumping','Burning Waste','Drain Dumping','Other'].map(t=><option key={t}>{t}</option>)}
          </Select>
        </FormGroup>
        <FormGroup label="Description (optional)"><Textarea placeholder="Describe what you witnessed..." value={form.description} onChange={e => set('description', e.target.value)} /></FormGroup>
        <FormGroup label="📍 GPS Location * (Mandatory)">
          <div className="bg-[#1e2435] border border-white/8 rounded-xl p-3 flex items-center gap-3 cursor-pointer hover:border-amber-500/40 transition" onClick={captureGPS}>
            <span className="text-xl">📡</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-white">{loc.lat ? `${loc.lat}°N, ${loc.lng}°E` : 'Tap to capture GPS'}</p>
              <p className="text-xs text-gray-500">{loc.label}</p>
            </div>
            <Button variant="gold" size="sm" type="button" onClick={e => { e.stopPropagation(); captureGPS(); }}>Capture</Button>
          </div>
        </FormGroup>
        <FormGroup label="Photo/Video Evidence *">
          <label className="flex flex-col items-center gap-2 border-2 border-dashed border-white/10 rounded-xl p-6 cursor-pointer hover:border-amber-500/30 transition">
            <span className="text-2xl">{file ? '✅' : '📸'}</span>
            <span className="text-sm text-gray-400">{file ? file.name : 'Upload clear photo or video'}</span>
            <input type="file" accept="image/*,video/*" className="hidden" onChange={e => setFile(e.target.files[0])} />
          </label>
        </FormGroup>
        <div className="bg-amber-500/8 border border-amber-500/20 rounded-xl p-3 mb-4 text-xs text-gray-400">
          ⚠️ <strong className="text-amber-400">Notice:</strong> Reports reviewed in 24–48 hrs. Points awarded after verification only.
        </div>
        <Button variant="success" loading={loading} onClick={submit} className="w-full">📤 Submit Report</Button>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  MY POINTS
// ─────────────────────────────────────────────────────────────────────────────
export function MyPoints() {
  const [data, setData] = useState(null);
  useEffect(() => {
    api.getMyViolations()
      .then(r => setData(r.data))
      .catch(() => toast('Failed to load', 'error'));
  }, []);

  if (!data) return <Spinner />;
  return (
    <>
      <PageHeader title="My Reward Points" />
      <div className="bg-gradient-to-br from-blue-500/10 to-emerald-500/10 border border-blue-500/20 rounded-2xl p-8 text-center mb-6">
        <p className="text-6xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">{data.totalPoints}</p>
        <p className="text-gray-400 text-sm mt-2">Total Points Earned</p>
      </div>
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Stat icon="✅" value={data.approved} label="Approved"  color="#10b981" />
        <Stat icon="⏳" value={data.pending}  label="Pending"   color="#f59e0b" />
        <Stat icon="❌" value={data.list?.filter(v=>v.status==='Rejected').length || 0} label="Rejected" color="#ef4444" />
      </div>
      <div className="bg-[#161b27] border border-white/8 rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-white mb-4">📜 History</h3>
        {data.list?.length === 0
          ? <Empty icon="⭐" title="No reports yet" subtitle="Report a violation to start earning" />
          : data.list.map(v => (
              <div key={v.id} className="flex items-center gap-3 py-3 border-b border-white/5 last:border-0">
                <span className="text-xl">{v.status==='Approved'?'🏅':v.status==='Pending'?'⏳':'❌'}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-white">{v.ref_no}: {v.type}</p>
                  <p className="text-xs text-gray-500">{v.created_at?.split(' ')[0]} {v.admin_note ? '· '+v.admin_note : ''}</p>
                </div>
                <Badge status={v.status} />
                {v.status==='Approved' && <span className="text-amber-400 font-bold text-sm">+{v.points} pts</span>}
              </div>
            ))}
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  LEADERBOARD
// ─────────────────────────────────────────────────────────────────────────────
export function Leaderboard() {
  const { user } = useAuth();
  const [board, setBoard] = useState([]);
  useEffect(() => {
    api.getLeaderboard().then(r => setBoard(r.data)).catch(() => toast('Failed', 'error'));
  }, []);

  const medals = ['🥇','🥈','🥉'];
  return (
    <>
      <PageHeader title="Top Contributors 🏆" subtitle="Citizens making the biggest impact" />
      <div className="bg-[#161b27] border border-white/8 rounded-2xl p-5">
        {board.map((u, i) => (
          <div key={u.id} className={`flex items-center gap-3 p-3 rounded-xl mb-2 transition ${u.id === user?.id ? 'bg-blue-500/10 border border-blue-500/20' : 'hover:bg-white/3'}`}>
            <span className="text-xl w-6 text-center">{medals[i] || <span className="text-xs text-gray-600 font-bold">{i+1}</span>}</span>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center text-white font-bold text-sm">{u.name.charAt(0)}</div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-white">{u.name} {u.id===user?.id && <span className="text-blue-400 text-xs">(You)</span>}</p>
              <p className="text-xs text-gray-500">{u.ward} · {u.reports || 0} verified reports</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-amber-400">{u.totalPoints}</p>
              <p className="text-[10px] text-gray-600">pts</p>
            </div>
          </div>
        ))}
        {board.length === 0 && <Empty icon="🏆" title="No data yet" subtitle="Report violations to appear here" />}
      </div>
    </>
  );
}
