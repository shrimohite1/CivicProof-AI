import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, LogIn, User, Shield } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

export function LoginPage() {
  const { login, systemMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from?.pathname;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const performLogin = async (targetEmail, targetPassword) => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(targetEmail, targetPassword);
      if (fromPath) {
        navigate(fromPath, { replace: true });
      } else {
        navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    performLogin(email, password);
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 shadow-glow">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-white">Sign in to CivicProof AI</h1>
          <p className="mt-1 text-sm text-slate-400">
            Access Citizen Reporting, Geospatial Triage, or Admin Verification
          </p>
        </div>

        {systemMode?.isDemoMode && (
          <div className="civic-card border-cyan-500/30 bg-cyan-950/15 p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              One-Click Demo Access (Fictional Accounts)
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => performLogin('citizen@civicproof.demo', 'CitizenDemo!2026')}
                className="flex items-center justify-center gap-2 rounded-lg border border-blue-500/40 bg-blue-600/20 px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-600/30 transition"
              >
                <User className="h-3.5 w-3.5" />
                Demo Citizen
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => performLogin('admin@civicproof.demo', 'AdminDemo!2026')}
                className="flex items-center justify-center gap-2 rounded-lg border border-purple-500/40 bg-purple-600/20 px-3 py-2 text-xs font-semibold text-purple-200 hover:bg-purple-600/30 transition"
              >
                <Shield className="h-3.5 w-3.5" />
                Demo Admin
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="civic-card space-y-4 p-6">
          {error && (
            <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-slate-300">Email Address</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="civic-input"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-xs font-medium text-slate-300">Password</label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="civic-input"
            />
          </div>

          <button type="submit" disabled={submitting} className="civic-btn-primary w-full py-2.5">
            <LogIn className="h-4 w-4" />
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>

          <p className="text-center text-xs text-slate-400">
            New citizen reporter?{' '}
            <Link to="/register" className="font-semibold text-blue-400 hover:underline">
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
