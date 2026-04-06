// client/src/components/UI.jsx
// Small reusable pieces — buttons, badges, cards, spinner

import React from 'react';

// ── Button ─────────────────────────────────────────────────────────────────
export function Button({ children, variant = 'primary', size = 'md', loading, ...props }) {
  const base  = 'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed';
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2.5 text-sm', lg: 'px-6 py-3 text-base' };
  const vars  = {
    primary:  'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20',
    success:  'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20',
    danger:   'bg-red-600 hover:bg-red-500 text-white',
    ghost:    'bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10',
    gold:     'bg-amber-500 hover:bg-amber-400 text-black font-bold',
  };
  return (
    <button className={`${base} ${sizes[size]} ${vars[variant]}`} disabled={loading || props.disabled} {...props}>
      {loading && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
      {children}
    </button>
  );
}

// ── Badge ──────────────────────────────────────────────────────────────────
export function Badge({ status }) {
  const map = {
    'Pending':     'bg-amber-500/15 text-amber-400',
    'In Progress': 'bg-blue-500/15 text-blue-400',
    'Resolved':    'bg-emerald-500/15 text-emerald-400',
    'Approved':    'bg-emerald-500/15 text-emerald-400',
    'Rejected':    'bg-red-500/15 text-red-400',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wide ${map[status] || 'bg-gray-500/15 text-gray-400'}`}>
      {status}
    </span>
  );
}

// ── Card ───────────────────────────────────────────────────────────────────
export function Card({ children, className = '', onClick }) {
  return (
    <div
      onClick={onClick}
      className={`bg-[#161b27] border border-white/8 rounded-2xl p-5 ${onClick ? 'cursor-pointer hover:border-blue-500/50 hover:translate-x-1 transition-all' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

// ── Stat card ──────────────────────────────────────────────────────────────
export function Stat({ icon, value, label, color = '#3b82f6' }) {
  return (
    <div className="bg-[#161b27] border border-white/8 rounded-2xl p-4 relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: color }} />
      <div className="text-2xl mb-2">{icon}</div>
      <div className="text-3xl font-bold text-white">{value}</div>
      <div className="text-xs text-gray-500 mt-1 uppercase tracking-wide">{label}</div>
    </div>
  );
}

// ── Input / Select / Textarea ──────────────────────────────────────────────
const inputClass = 'w-full bg-[#1e2435] border border-white/8 text-white rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition placeholder-gray-600';

export function Input(props)    { return <input    className={inputClass} {...props} />; }
export function Select({ children, ...props }) { return <select className={inputClass} {...props}>{children}</select>; }
export function Textarea(props) { return <textarea className={`${inputClass} resize-none`} rows={3} {...props} />; }

export function Label({ children }) {
  return <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">{children}</label>;
}

export function FormGroup({ label, children }) {
  return <div className="mb-4"><Label>{label}</Label>{children}</div>;
}

// ── Spinner ────────────────────────────────────────────────────────────────
export function Spinner() {
  return <div className="flex justify-center py-12"><div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" /></div>;
}

// ── Empty state ────────────────────────────────────────────────────────────
export function Empty({ icon = '📭', title, subtitle }) {
  return (
    <div className="text-center py-16 text-gray-500">
      <div className="text-5xl mb-3 opacity-40">{icon}</div>
      <p className="text-white font-medium mb-1">{title}</p>
      {subtitle && <p className="text-sm">{subtitle}</p>}
    </div>
  );
}

// ── Modal ──────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-[#161b27] border border-white/8 rounded-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto animate-in">
        <div className="flex items-center justify-between p-5 border-b border-white/8">
          <h3 className="font-semibold text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-red-400 transition text-lg">✕</button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="p-5 pt-0 flex gap-2">{footer}</div>}
      </div>
    </div>
  );
}

// ── Detail row (in modals) ─────────────────────────────────────────────────
export function DetailRow({ label, value }) {
  return (
    <div className="flex gap-3 py-2.5 border-b border-white/5 last:border-0">
      <span className="text-xs text-gray-500 min-w-[90px]">{label}</span>
      <span className="text-sm text-white font-medium">{value}</span>
    </div>
  );
}

// ── Toast (simple, no library needed) ─────────────────────────────────────
let toastFn = null;
export function setToastFn(fn) { toastFn = fn; }
export function toast(msg, type = 'info') { toastFn?.(msg, type); }

export function ToastContainer() {
  const [toasts, setToasts] = React.useState([]);
  React.useEffect(() => {
    setToastFn((msg, type) => {
      const id = Date.now();
      setToasts(p => [...p, { id, msg, type }]);
      setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4000);
    });
  }, []);
  const colors = { success: 'border-l-emerald-500', error: 'border-l-red-500', info: 'border-l-blue-500' };
  const icons  = { success: '✅', error: '❌', info: 'ℹ️' };
  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2">
      {toasts.map(t => (
        <div key={t.id} className={`bg-[#161b27] border border-white/10 border-l-2 ${colors[t.type]} rounded-xl px-4 py-2.5 text-sm text-white flex items-center gap-2 shadow-xl animate-in`}>
          <span>{icons[t.type]}</span> {t.msg}
        </div>
      ))}
    </div>
  );
}
