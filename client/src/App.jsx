// client/src/App.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Auth from './pages/Auth';
import { Dashboard, SubmitComplaint, MyComplaints, ReportViolation, MyPoints, Leaderboard } from './pages/Citizen';
import { AdminDashboard, AdminComplaints, AdminViolations, AdminUsers } from './pages/Admin';
import { PageWrap } from './components/Layout';
import { ToastContainer } from './components/UI';

// Sidebar nav items for each role
import Layout from './components/Layout';

export default function App() {
  const { user, loading } = useAuth();
  const [page, setPage]   = useState(null);
  const [pendingV, setPendingV] = useState(0);

  // Set default page when user logs in
  useEffect(() => {
    if (user) setPage(user.role === 'admin' ? 'admin-dashboard' : 'dashboard');
  }, [user?.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0e1117] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return (
    <>
      <Auth />
      <ToastContainer />
    </>
  );

  // Map page ID → component
  const citizenPages = {
    'dashboard':        <Dashboard onNavigate={setPage} />,
    'submit-complaint': <SubmitComplaint onSuccess={() => setPage('my-complaints')} />,
    'my-complaints':    <MyComplaints />,
    'report-violation': <ReportViolation onSuccess={() => setPage('my-points')} />,
    'my-points':        <MyPoints />,
    'leaderboard':      <Leaderboard />,
  };

  const adminPages = {
    'admin-dashboard':  <AdminDashboard />,
    'admin-complaints': <AdminComplaints />,
    'admin-violations': <AdminViolations />,
    'admin-users':      <AdminUsers />,
  };

  const pages   = user.role === 'admin' ? adminPages : citizenPages;
  const content = pages[page] || <div className="text-gray-500 p-8">Page not found</div>;

  return (
    <div className="min-h-screen bg-[#0e1117] flex">
      {/* Sidebar */}
      <Layout page={page} onNavigate={setPage} pendingV={pendingV} />

      {/* Page content — always rendered next to sidebar */}
      <PageWrap>
        {content}
      </PageWrap>

      <ToastContainer />
    </div>
  );
}
