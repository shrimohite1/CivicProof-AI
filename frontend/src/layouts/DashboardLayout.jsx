import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  PlusCircle,
  Map as MapIcon,
  BarChart3,
  Shield,
  LogOut,
  Menu,
  X,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { DemoBanner } from '../components/DemoBanner.jsx';

export function DashboardLayout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', label: 'Citizen Dashboard', icon: LayoutDashboard },
    { to: '/report', label: 'Report Issue', icon: PlusCircle },
    { to: '/map', label: 'Issue Map', icon: MapIcon },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  ];

  if (isAdmin) {
    navItems.push({ to: '/admin', label: 'Admin Console', icon: Shield });
  }

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30'
        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#060d1f] text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-cyan-300"
      >
        Skip to main content
      </a>
      <DemoBanner />

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-800/80 lg:bg-[#071022]">
          <div className="flex items-center gap-2.5 border-b border-slate-800/80 px-5 py-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">CivicProof AI</p>
                <p className="text-[10px] uppercase tracking-wider text-cyan-400">CivicOps Platform</p>
              </div>
            </Link>
          </div>

          <nav className="flex-1 space-y-1.5 px-3 py-4">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={linkClass}>
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-slate-800/80 p-4 space-y-3">
            <div className="rounded-lg border border-slate-800 bg-[#0b162c] p-3">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-cyan-400 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
                  <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
                </div>
              </div>
              <span
                className={`mt-2 inline-block rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  isAdmin
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                    : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                }`}
              >
                {user?.role}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Mobile Header + Content */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="flex items-center justify-between border-b border-slate-800/80 bg-[#071022] px-4 py-3 lg:hidden">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500">
                <ShieldCheck className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-bold text-white">CivicProof AI</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-menu"
            >
              {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </header>

          {mobileOpen && (
            <nav
              id="mobile-nav-menu"
              aria-label="Mobile navigation"
              className="border-b border-slate-800 bg-[#071022] px-4 py-3 space-y-1.5 lg:hidden"
            >
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={linkClass}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </NavLink>
              ))}
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  {user?.name} ({user?.role})
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </nav>
          )}

          <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto focus:outline-none">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
