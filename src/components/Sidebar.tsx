import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  BarChart3,
  Download,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface SidebarProps {
  currentPage: string;
  onPageChange: (page: string) => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

const navigationItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'companies', label: 'Companies', icon: Building2 },
  { id: 'enterprise', label: 'Enterprise', icon: Briefcase },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'export', label: 'Export', icon: Download },
];

export default function Sidebar({ currentPage, onPageChange, collapsed = false, onToggleCollapsed }: SidebarProps) {
  return (
    <div
      className={`h-screen transition-all duration-300 flex flex-col border-r ${
        collapsed ? 'w-16' : 'w-64'
      }`}
      style={{
        backgroundColor: 'var(--sidebar-bg)',
        borderColor: 'var(--border)'
      }}
    >
      {/* Logo Section */}
      <div className="p-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center justify-between">
          {collapsed ? (
            // When collapsed, show large expand button
            <div className="w-full flex justify-center">
              {onToggleCollapsed && (
                <button
                  onClick={onToggleCollapsed}
                  className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-gray-800 transition-colors"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  <ChevronRight className="w-6 h-6 text-white" />
                </button>
              )}
            </div>
          ) : (
            // When expanded, show logo and collapse button
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center mr-3"
                  style={{ backgroundColor: 'var(--primary)' }}
                >
                  <img
                    src="https://d2beiqkhq929f0.cloudfront.net/public_assets/assets/000/090/511/original/Copy_of_Logo-White.png?1727164234"
                    alt="SSB"
                    className="w-5 h-5"
                  />
                </div>
                <div>
                  <h1 className="text-lg font-bold" style={{ color: 'var(--sidebar-text)' }}>
                    SSB Admin
                  </h1>
                  <p className="text-xs" style={{ color: 'var(--sidebar-text-muted)' }}>
                    Placement Dashboard
                  </p>
                </div>
              </div>
              {onToggleCollapsed && (
                <button
                  onClick={onToggleCollapsed}
                  className="p-2 rounded hover:bg-gray-800 transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" style={{ color: 'var(--sidebar-text-muted)' }} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <div className="space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onPageChange(item.id)}
                className={`w-full flex items-center rounded-lg transition-all duration-200 group relative ${
                  collapsed ? 'justify-center px-3 py-3' : 'px-3 py-2.5'
                }`}
                style={{
                  backgroundColor: isActive ? 'var(--primary)' : 'transparent',
                  color: isActive ? 'white' : 'var(--sidebar-text)',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'var(--sidebar-hover)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }
                }}
              >
                <Icon className={`${collapsed ? 'w-6 h-6' : 'w-5 h-5 mr-3'}`} />
                {!collapsed && (
                  <span className="font-medium">{item.label}</span>
                )}
                {collapsed && (
                  <div className="absolute left-16 bg-gray-900 text-white px-3 py-2 rounded-lg text-sm opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 whitespace-nowrap">
                    {item.label}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className={`flex items-center ${collapsed ? 'justify-center' : ''}`}>
          <div
            className={`rounded-full flex items-center justify-center ${collapsed ? 'w-10 h-10' : 'w-8 h-8 mr-3'}`}
            style={{ backgroundColor: 'var(--primary)' }}
          >
            <span className={`text-white font-semibold ${collapsed ? 'text-base' : 'text-sm'}`}>S</span>
          </div>
          {!collapsed && (
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--sidebar-text)' }}>
                SSB Dashboard
              </p>
              <p className="text-xs" style={{ color: 'var(--sidebar-text-muted)' }}>
                v2.0.0
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}