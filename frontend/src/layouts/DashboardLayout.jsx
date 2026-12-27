import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import Avatar from '../components/Avatar';
import { RoleBadge } from '../components/Badge';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { user, isAdmin, isHR, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const navItems = [
    ...(isHR ? [{ to: '/dashboard', label: 'Dashboard', icon: 'space_dashboard' }] : []),
    ...(isHR
      ? [{ to: '/employees', label: 'Employees', icon: 'groups' }]
      : [{ to: '/my-profile', label: 'My Profile', icon: 'badge' }]),
    { to: '/departments', label: 'Departments', icon: 'apartment' },
    ...(isHR ? [{ to: '/reports', label: 'Reports', icon: 'analytics' }] : []),
    ...(isHR ? [{ to: '/messages', label: 'Inquiries', icon: 'mail_outline' }] : []),
    ...(isAdmin ? [{ to: '/users', label: 'Users & Roles', icon: 'admin_panel_settings' }] : []),
    { to: '/account', label: 'Account', icon: 'manage_accounts' },
  ];

  const handleLogout = () => {
    logout();
    showToast('You have been signed out safely.');
    navigate('/login');
  };

  const SidebarContent = ({ mobile = false }) => (
    <div className="flex flex-col h-full bg-plum text-white">
      <div className={`h-16 flex items-center ${collapsed && !mobile ? 'justify-center px-2' : 'justify-between px-5'} border-b border-white/10`}>
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          {collapsed && !mobile ? (
            <span className="w-9 h-9 rounded-[10px] bg-champagne text-plum inline-flex items-center justify-center font-heading font-bold">
              P
            </span>
          ) : (
            <Logo light size="sm" />
          )}
        </Link>
        {mobile && (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-white/70 hover:text-white"
            aria-label="Close sidebar"
          >
            <span className="material-icons">close</span>
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-5 px-3 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setSidebarOpen(false)}
            title={collapsed && !mobile ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                collapsed && !mobile ? 'justify-center' : ''
              } ${
                isActive
                  ? 'bg-champagne text-plum shadow-soft font-semibold'
                  : 'text-ivory/80 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <span className="material-icons-outlined text-[20px] shrink-0">{item.icon}</span>
            {(!collapsed || mobile) && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2">
        {!mobile && (
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className={`hidden lg:flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-xs font-medium text-ivory/65 hover:bg-white/10 hover:text-white transition-colors ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            <span className="material-icons text-[18px]">
              {collapsed ? 'keyboard_double_arrow_right' : 'keyboard_double_arrow_left'}
            </span>
            {!collapsed && <span>Collapse sidebar</span>}
          </button>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className={`flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-ivory/80 hover:bg-burgundy/80 hover:text-white transition-colors ${
            collapsed && !mobile ? 'justify-center' : ''
          }`}
          title="Sign out"
        >
          <span className="material-icons-outlined text-[20px]">logout</span>
          {(!collapsed || mobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory">
      {/* Fixed Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col fixed inset-y-0 left-0 z-40 h-screen transition-all duration-200 no-print ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-plum/60 backdrop-blur-[2px]" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-[264px] max-w-[82vw] h-full shadow-elevated z-10">
            <SidebarContent mobile />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div
        className={`flex flex-col min-h-screen min-w-0 transition-all duration-200 print:pl-0 ${
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[252px]'
        }`}
      >
        <header
          className={`fixed top-0 right-0 left-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-line px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 transition-all duration-200 no-print ${
            collapsed ? 'lg:left-[76px]' : 'lg:left-[252px]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-10 h-10 rounded-[10px] border border-line bg-white flex items-center justify-center text-plum hover:bg-ivory-soft shrink-0"
              aria-label="Open menu"
            >
              <span className="material-icons">menu</span>
            </button>
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink-secondary truncate">
                PeopleFlow Workforce Portal
              </p>
              <p className="font-heading text-sm font-bold text-plum truncate">
                Welcome back, {user?.full_name?.split(' ')[0] || 'User'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-plum px-3 py-1.5 rounded-[8px] hover:bg-ivory-soft transition-colors"
            >
              <span className="material-icons-outlined text-[16px]">public</span>
              Landing Site
            </Link>
            <div className="h-6 w-px bg-line hidden sm:block" />
            <Link to="/account" className="flex items-center gap-2.5 group">
              <Avatar name={user?.full_name} size="sm" />
              <div className="hidden md:flex flex-col leading-tight">
                <span className="text-sm font-semibold text-plum group-hover:text-plum-muted transition-colors">
                  {user?.full_name}
                </span>
                <div className="mt-0.5">
                  <RoleBadge role={user?.role} />
                </div>
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 pt-[80px] sm:pt-[88px] lg:pt-[96px] pb-6 sm:pb-8 px-4 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto min-w-0 print:pt-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
