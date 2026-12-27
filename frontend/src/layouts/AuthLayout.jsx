import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-ivory flex flex-col lg:flex-row">
      {/* Left luxury editorial panel */}
      <div className="hidden lg:flex lg:w-[46%] xl:w-[44%] bg-plum text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-plum-muted/40 pointer-events-none" />
        <div className="absolute -bottom-28 -left-20 w-96 h-96 rounded-full bg-champagne/10 pointer-events-none" />

        <div className="relative z-10">
          <Link to="/">
            <Logo light size="lg" showTagline />
          </Link>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-champagne-light">
            <span className="material-icons text-[14px]">verified_user</span>
            Enterprise Workforce Platform
          </span>
          <h1 className="font-heading text-4xl font-bold leading-tight text-white">
            Thoughtful structure for modern organizations.
          </h1>
          <p className="text-sm text-ivory/75 leading-relaxed">
            Replace fragile spreadsheets with a unified command center for employee records, department architecture, role-based access, and executive workforce insights.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/15">
            <div>
              <div className="font-heading text-2xl font-bold text-champagne-light">RBAC</div>
              <div className="text-[11px] text-ivory/70 mt-0.5">Role-enforced APIs</div>
            </div>
            <div>
              <div className="font-heading text-2xl font-bold text-champagne-light">JWT</div>
              <div className="text-[11px] text-ivory/70 mt-0.5">Bcrypt & token auth</div>
            </div>
            <div>
              <div className="font-heading text-2xl font-bold text-champagne-light">Live</div>
              <div className="text-[11px] text-ivory/70 mt-0.5">Real-time analytics</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-ivory/55">
          <span>© {new Date().getFullYear()} PeopleFlow EMS</span>
          <span>Modern Classic Enterprise Edition</span>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col justify-center items-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[440px]">
          <div className="flex items-center justify-between mb-8 lg:hidden">
            <Link to="/">
              <Logo size="md" />
            </Link>
            <Link to="/" className="text-xs font-medium text-ink-secondary hover:text-plum inline-flex items-center gap-1">
              <span className="material-icons text-[16px]">arrow_back</span>
              Home
            </Link>
          </div>

          <div className="hidden lg:flex justify-end mb-6">
            <Link to="/" className="text-xs font-medium text-ink-secondary hover:text-plum inline-flex items-center gap-1.5 transition-colors">
              <span className="material-icons text-[16px]">arrow_back</span>
              Back to home
            </Link>
          </div>

          <div className="pf-card p-7 sm:p-9">
            <div className="mb-6">
              <h2 className="font-heading text-2xl font-bold text-plum">{title}</h2>
              {subtitle && <p className="text-sm text-ink-secondary mt-1.5">{subtitle}</p>}
            </div>
            {children}
          </div>

          {footer && <div className="mt-5 text-center text-sm text-ink-secondary">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
