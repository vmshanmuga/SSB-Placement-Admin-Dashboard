import { useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { auth } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import OverviewPage from '@/components/pages/OverviewPage';
import StudentsPage from '@/components/pages/StudentsPage';
import CompaniesPage from '@/components/pages/CompaniesPage';
import AnalyticsPage from '@/components/pages/AnalyticsPage';
import ExportPage from '@/components/pages/ExportPage';

export default function Dashboard() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();
  const userInfo = auth.getCurrentUser();

  // Extract current page from URL
  const pathParts = location.pathname.split('/').filter(p => p);
  const currentPage = pathParts.length >= 2 ? pathParts[1] : 'overview';

  const handleLogout = async () => {
    try {
      await auth.signOut();
    } catch (error) {
      console.error('Logout error:', error);
      window.location.reload();
    }
  };

  return (
    <div className="flex h-screen" style={{ backgroundColor: 'var(--background)' }}>
      {/* Sidebar */}
      <Sidebar
        currentPage={currentPage}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header
          userName={userInfo?.name || 'User'}
          userRole={userInfo?.accessLevel || 'admin'}
          onLogout={handleLogout}
        />

        {/* Page Content */}
        <main className="flex-1 overflow-auto" style={{ backgroundColor: 'var(--background)' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/overview/overview" replace />} />
            <Route path="/overview" element={<Navigate to="/overview/overview" replace />} />
            <Route path="/overview/overview" element={<OverviewPage />} />
            <Route path="/overview/students" element={<StudentsPage />} />
            <Route path="/overview/companies" element={<CompaniesPage />} />
            <Route path="/overview/analytics" element={<AnalyticsPage />} />
            <Route path="/overview/export" element={<ExportPage />} />
            <Route path="*" element={<Navigate to="/overview/overview" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}