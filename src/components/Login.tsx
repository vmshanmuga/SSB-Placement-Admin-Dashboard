import { useState } from 'react';
import { auth } from '@/lib/auth';
import { Loader2 } from 'lucide-react';
import { placementService } from '@/services/placementService';

export default function Login() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    // Simple alert for now (you can enhance this later)
    if (type === 'success') {
      console.log('✅', message);
    } else {
      console.error('❌', message);
      alert(message);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError('');
    try {
      await auth.signInWithGoogle();
      showToast('Welcome to Admin Placement Dashboard', 'success');
      window.location.reload(); // Simple reload to trigger auth state change
    } catch (error) {
      const errorMessage = (error as Error).message || "Failed to sign in. Please try again.";
      console.error('Login error:', error);
      setError(`Debug: ${errorMessage}`);
      showToast("User not found - if you don't have an account ask shan!!", 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const testBackend = async () => {
    try {
      console.log('Testing backend connection...');
      const result = await placementService.testConnection();
      console.log('Backend test result:', result);
      showToast(result.success ? "✅ Backend working!" : "❌ Backend failed",
                result.success ? 'success' : 'error');
    } catch (error) {
      console.error('Backend test error:', error);
      showToast(`❌ Error: ${(error as Error).message}`, 'error');
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-black">
      {/* Main content container */}
      <div className="relative z-10 min-h-screen flex items-center justify-between px-16 py-8">
        {/* Left side - Logo and text */}
        <div className="flex-1 flex flex-col justify-center max-w-2xl pr-8">
          {/* Logo */}
          <div className="mb-8">
            <img
              src="https://d2beiqkhq929f0.cloudfront.net/public_assets/assets/000/090/511/original/Copy_of_Logo-White.png?1727164234"
              alt="SSB"
              className="h-20 filter drop-shadow-lg"
            />
          </div>

          {/* Main heading */}
          <div className="space-y-8">
            <h1 className="text-7xl font-bold text-white leading-tight">
              Admin<br />
              <span className="bg-gradient-to-r from-[#1d8f5b] to-[#ffc300] bg-clip-text text-transparent">
                Placement<br />
                Dashboard
              </span>
            </h1>

            <p className="text-2xl text-gray-300 max-w-xl leading-relaxed">
              Manage student placements, track applications, and oversee recruitment processes.
            </p>

            <p className="text-xl font-medium" style={{ color: 'var(--primary)' }}>
              SSB Administrative Portal
            </p>
          </div>
        </div>

        {/* Right side - Login card */}
        <div className="flex-1 flex items-center justify-center pl-8">
          <div className="w-full max-w-xl">
            {/* Transparent glassmorphism admin card */}
            <div
              className="backdrop-blur-2xl rounded-3xl p-16 shadow-2xl border"
              style={{
                background: 'rgba(0, 0, 0, 0.3)',
                borderColor: 'rgba(255, 255, 255, 0.1)',
                borderWidth: '1px',
                borderStyle: 'solid',
                boxShadow: `
                  0 60px 120px rgba(0, 0, 0, 0.8),
                  inset 0 1px 0 rgba(255, 255, 255, 0.1)
                `,
                backdropFilter: 'blur(20px)'
              }}
            >
              {/* Card content */}
              <div className="text-center space-y-8">
                <div className="space-y-4">
                  <h2 className="text-4xl font-bold text-white mb-3">Admin Login</h2>
                  <p className="text-gray-300 text-lg">Access placement management dashboard</p>
                </div>

                {/* Divider line */}
                <div className="w-16 h-0.5 bg-gradient-to-r from-[#1d8f5b] to-[#ffc300] mx-auto" />

                {/* Error message display */}
                {error && (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                    <div className="flex items-center gap-2 text-red-400">
                      <svg className="h-5 w-5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                      </svg>
                      <span className="text-sm font-medium">Login Failed</span>
                    </div>
                    <p className="mt-2 text-sm text-red-300 leading-relaxed">{error}</p>
                  </div>
                )}

                {/* Main action button */}
                <button
                  onClick={handleGoogleSignIn}
                  disabled={isLoading}
                  className="login-button w-full h-20 text-white font-bold rounded-2xl transition-all duration-300 transform hover:scale-[1.02] shadow-lg hover:shadow-xl flex items-center justify-center gap-4 text-xl"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-6 w-6 animate-spin" />
                      <span>Verifying Access...</span>
                    </>
                  ) : (
                    <>
                      <svg className="h-6 w-6" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                      </svg>
                      <span>Access Admin Dashboard</span>
                    </>
                  )}
                </button>

                {/* Security info */}
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-3 text-lg">
                    <div className="w-3 h-3 bg-green-400 rounded-full shadow-lg shadow-green-400/50" />
                    <span className="text-gray-200 font-medium">Secure Admin Access</span>
                  </div>
                  <p className="text-base text-gray-400">
                    Authorized personnel only
                  </p>

                  {/* Debug: Test Backend Button */}
                  <button
                    onClick={testBackend}
                    className="test-backend-button mt-4 px-4 py-2 text-white text-sm rounded transition-colors"
                  >
                    Test Backend Connection
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}