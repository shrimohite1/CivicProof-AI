import { Link, Outlet } from 'react-router-dom';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { DemoBanner } from '../components/DemoBanner.jsx';

export function PublicLayout() {
  const { user, isAdmin } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#060d1f] text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-cyan-300"
      >
        Skip to main content
      </a>
      <DemoBanner />
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060d1f]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 shadow-glow">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white">CivicProof AI</span>
              <span className="hidden sm:block text-[10px] font-medium tracking-wide text-cyan-400 uppercase">
                From Civic Complaints to Verified Action
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-300">
            <a href="#how-it-works" className="hover:text-white transition">
              How It Works
            </a>
            <a href="#features" className="hover:text-white transition">
              Platform Capabilities
            </a>
            <a href="#impact" className="hover:text-white transition">
              Demo Impact
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="civic-btn-primary"
              >
                Open {isAdmin ? 'Admin Console' : 'Dashboard'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="civic-btn-secondary py-2">
                  Sign In
                </Link>
                <Link to="/register" className="civic-btn-primary py-2">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>

      <footer className="border-t border-slate-800/80 bg-[#040916] py-8 text-xs text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-blue-400" />
            <span className="font-semibold text-slate-200">CivicProof AI</span>
            <span>— From Civic Complaints to Verified Action.</span>
          </div>
          <p className="text-center sm:text-right">
            Demo datasets & AI triage scores represent fictional scenarios and automated estimates only.
          </p>
        </div>
      </footer>
    </div>
  );
}
