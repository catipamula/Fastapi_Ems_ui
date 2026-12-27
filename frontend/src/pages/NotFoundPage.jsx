import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-ivory flex flex-col items-center justify-center p-6 text-center">
      <Logo size="md" />
      <div className="font-heading text-7xl font-extrabold text-champagne mt-8">404</div>
      <h1 className="font-heading text-2xl font-bold text-plum mt-2">Page not found</h1>
      <p className="text-sm text-ink-secondary max-w-sm mt-2">
        The page you are looking for doesn’t exist or may have been moved.
      </p>
      <div className="flex items-center gap-3 mt-6">
        <Link to="/" className="pf-btn-primary">Return Home</Link>
        <Link to="/dashboard" className="pf-btn-secondary">Go to Dashboard</Link>
      </div>
    </div>
  );
}
