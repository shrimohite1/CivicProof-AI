import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(name, email, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 shadow-glow">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-white">Create Citizen Account</h1>
          <p className="mt-1 text-sm text-slate-400">
            Submit civic reports, track AI triage status, and view verified repairs
          </p>
        </div>

        <form onSubmit={handleSubmit} className="civic-card space-y-4 p-6">
          {error && (
            <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="register-name" className="mb-1.5 block text-xs font-medium text-slate-300">Full Name</label>
            <input
              id="register-name"
              type="text"
              required
              autoComplete="name"
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Rivera"
              className="civic-input"
            />
          </div>

          <div>
            <label htmlFor="register-email" className="mb-1.5 block text-xs font-medium text-slate-300">Email Address</label>
            <input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="civic-input"
            />
          </div>

          <div>
            <label htmlFor="register-password" className="mb-1.5 block text-xs font-medium text-slate-300">
              Password (minimum 6 characters)
            </label>
            <input
              id="register-password"
              type="password"
              required
              autoComplete="new-password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a secure password"
              className="civic-input"
            />
          </div>

          <button type="submit" disabled={submitting} className="civic-btn-primary w-full py-2.5">
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>

          <p className="text-center text-xs text-slate-400">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-blue-400 hover:underline">
              Sign in instead
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
