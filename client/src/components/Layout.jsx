// client/src/components/Layout.jsx
import React from 'react';
import { useAuth } from '../AuthContext';

const citizenNav = [
  { id: 'dashboard',         icon: '📊', label: 'Dashboard'        },
  { id: 'submit-complaint',  icon: '📝', label: 'Submit Complaint'  },
  { id: 'my-complaints',     icon: '📋', label: 'My Complaints'     },
  { id: 'report-violation',  icon: '📸', label: 'Report Violation', badge: '+50 pts' },
  { id: 'my-points',         icon: '⭐', label: 'My Points'         },
  { id: 'leaderboard',       icon: '🏆', label: 'Leaderboard'       },
];

const adminNav = [
  { id: 'admin-dashboard',   icon: '📊', label: 'Dashboard'         },
  { id: 'admin-complaints',  icon: '📋', label: 'All Complaints'    },
  { id: 'admin-violations',  icon: '🚨', label: 'Violations',       badgeKey: 'pendingV' },
  { id: 'admin-users',       icon: '👥', label: 'Citizens'          },
];

export default function Layout({ page, onNavigate, pendingV = 0 }) {
  const { user, signOut } = useAuth();
  const nav = user?.role === 'admin' ? adminNav : citizenNav;

  return (
    <div className="flex min-h-screen bg-[#0e1117]">
      {/* Sidebar */}
      <aside className="w-56 bg-[#161b27] border-r border-white/8 flex flex-col fixed top-0 left-0 h-full py-5 px-3">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-2 mb-7">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-emerald-500 rounded-lg flex items-center justify-center text-sm">🏛️</div>
          <span className="font-bold text-white text-base">CivicPulse</span>
        </div>

        {/* Nav items */}
        <nav className="flex-1 flex flex-col gap-0.5">
          {nav.map(item => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all text-left w-full
                ${page === item.id ? 'bg-blue-500/15 text-blue-400' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
            >
              <span className="text-base w-4 text-center">{item.icon}</span>
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className="text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded-full font-bold">{item.badge}</span>
              )}
              {item.badgeKey === 'pendingV' && pendingV > 0 && (
                <span className="text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded-full font-bold">{pendingV}</span>
              )}
            </button>
          ))}
        </nav>

        {/* User footer */}
        <div className="border-t border-white/8 pt-4 mt-4">
          <div className="flex items-center gap-2.5 px-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {user?.name?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
            </div>
            <button onClick={signOut} title="Sign out" className="text-gray-500 hover:text-red-400 transition text-base">⎋</button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="ml-56 flex-1 p-7 min-w-0">
        {/* empty — children rendered by parent */}
      </main>
    </div>
  );
}

// Wrap main content with correct margin
export function PageWrap({ children }) {
  return <div className="ml-56 flex-1 p-7 min-w-0">{children}</div>;
}

export function PageHeader({ title, subtitle }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-white">{title}</h1>
      {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
    </div>
  );
}
