import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { auth } from '@/lib/auth';
import Login from '@/components/Login';
import Dashboard from '@/components/Dashboard';
import { Toaster } from '@/components/ui/toaster';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check authentication status
    const checkAuth = () => {
      const authStatus = auth.isAuthenticated();
      console.log('🔐 Auth Status:', authStatus);
      setIsAuthenticated(authStatus);
      setIsLoading(false);
    };

    checkAuth();

    // Listen for auth state changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'ssb_auth_session') {
        console.log('🔄 Auth session changed, rechecking...');
        checkAuth();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    // Check periodically for same-tab changes
    const interval = setInterval(checkAuth, 5000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-primary flex items-center justify-center">
        <div className="text-center animate-fadeIn">
          <div className="text-accent text-2xl mb-4">🔐 SSB Admin Dashboard</div>
          <div className="text-primary text-lg">Checking authentication...</div>
          <div className="mt-6">
            <div className="animate-spin inline-block w-8 h-8 border-[3px] border-current border-t-transparent text-accent rounded-full" role="status" aria-label="loading">
              <span className="sr-only">Loading...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Routes>
        <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/overview" replace />} />
        <Route path="/*" element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" replace />} />
      </Routes>
      <Toaster />
    </div>
  );
}

export default App;