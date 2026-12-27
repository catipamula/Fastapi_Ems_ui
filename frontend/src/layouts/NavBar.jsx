import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navLinks = [
    { label: 'Home', hash: 'home' },
    { label: 'Features', hash: 'features' },
    { label: 'About Us', hash: 'about' },
    { label: 'Contact Us', hash: 'contact' },
  ];

  const handleSectionClick = (hash) => {
    setMenuOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${hash}`);
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return;
    }
    document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" onClick={() => setMenuOpen(false)} className="shrink-0">
          <Logo size="md" />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-7">
          {navLinks.map((item) => (
            <button
              key={item.hash}
              type="button"
              onClick={() => handleSectionClick(item.hash)}
              className="text-sm font-medium text-ink-secondary hover:text-plum transition-colors"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden md:flex items-center gap-2.5">
          {isAuthenticated ? (
            <Link to={user?.role === 'employee' ? '/my-profile' : '/dashboard'} className="pf-btn-primary">
              <span className="material-icons-outlined text-[18px]">space_dashboard</span>
              Open Workspace
            </Link>
          ) : (
            <>
              <Link to="/login" className="pf-btn-secondary">
                Login
              </Link>
              <Link to="/register" className="pf-btn-primary">
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="md:hidden w-10 h-10 rounded-[10px] border border-line bg-white flex items-center justify-center text-plum hover:bg-ivory-soft"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          <span className="material-icons">{menuOpen ? 'close' : 'menu'}</span>
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-line bg-white px-4 py-4 space-y-2 shadow-card">
          {navLinks.map((item) => (
            <button
              key={item.hash}
              type="button"
              onClick={() => handleSectionClick(item.hash)}
              className="block w-full text-left px-3 py-2.5 rounded-[10px] text-sm font-medium text-ink hover:bg-ivory-soft"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-line flex flex-col gap-2">
            {isAuthenticated ? (
              <Link
                to={user?.role === 'employee' ? '/my-profile' : '/dashboard'}
                onClick={() => setMenuOpen(false)}
                className="pf-btn-primary w-full"
              >
                Open Workspace
              </Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)} className="pf-btn-secondary w-full">
                  Login
                </Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="pf-btn-primary w-full">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
