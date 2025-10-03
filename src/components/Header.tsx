import { useState, useEffect } from 'react';
import { Moon, Sun, Power } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  userName?: string;
  userRole?: string;
  onLogout: () => void;
}

export default function Header({ userName = 'User', userRole = 'admin', onLogout }: HeaderProps) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Check system preference or localStorage
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
      setIsDark(true);
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = !isDark;
    setIsDark(newTheme);

    if (newTheme) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    <header
      className="h-16 px-6 flex items-center justify-between border-b"
      style={{
        backgroundColor: 'var(--background)',
        borderColor: 'var(--border)'
      }}
    >
      {/* Left side - could add breadcrumbs or search here */}
      <div className="flex items-center">
        <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Hello, {userName} 👋
        </h2>
      </div>

      {/* Right side - Theme toggle and user actions */}
      <div className="flex items-center space-x-4">
        {/* Role badge */}
        <div
          className="px-3 py-1 rounded-full text-sm font-medium"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'white'
          }}
        >
          {userRole}
        </div>

        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          className="p-2"
          style={{ color: 'var(--text-secondary)' }}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        {/* Logout button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onLogout}
          className="p-2 hover:bg-red-50 hover:text-red-600"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Power className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}