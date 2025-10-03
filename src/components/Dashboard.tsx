import { useState } from 'react';
import { auth } from '@/lib/auth';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import OverviewPage from '@/components/pages/OverviewPage';
import StudentsPage from '@/components/pages/StudentsPage';
import CompaniesPage from '@/components/pages/CompaniesPage';
import EnterprisePage from '@/components/pages/EnterprisePage';
import AnalyticsPage from '@/components/pages/AnalyticsPage';
import ExportPage from '@/components/pages/ExportPage';

export default function Dashboard() {
  const [currentPage, setCurrentPage] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const userInfo = auth.getCurrentUser();

  const handleLogout = async () => {
    try {
      await auth.signOut();
    } catch (error) {
      console.error('Logout error:', error);
      window.location.reload();
    }
  };

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'overview':
        return <OverviewPage />;
      case 'students':
        return <StudentsPage />;
      case 'companies':
        return <CompaniesPage />;
      case 'enterprise':
        return <EnterprisePage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'export':
        return <ExportPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <div className="flex h-screen" style={{ backgroundColor: 'var(--background)' }}>
      {/* Sidebar */}
      <Sidebar
        currentPage={currentPage}
        onPageChange={setCurrentPage}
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
          {renderCurrentPage()}
        </main>
      </div>
    </div>
  );
}