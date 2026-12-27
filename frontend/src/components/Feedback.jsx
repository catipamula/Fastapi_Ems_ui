import React from 'react';

export function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-ink-secondary">
      <div className="w-8 h-8 rounded-full border-2 border-line border-t-champagne animate-spin" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
  if (fullScreen) {
    return <div className="min-h-screen bg-ivory flex items-center justify-center">{content}</div>;
  }
  return content;
}

export function EmptyState({ icon = 'inbox', title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <span className="w-12 h-12 rounded-full bg-ivory-warm border border-line flex items-center justify-center text-champagne-dark mb-3">
        <span className="material-icons-outlined text-[24px]">{icon}</span>
      </span>
      <h3 className="font-heading text-base font-semibold text-plum">{title}</h3>
      {description && <p className="text-sm text-ink-secondary mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-3 p-4 rounded-card bg-burgundy-tint border border-burgundy-border text-burgundy text-sm">
      <span className="material-icons text-[20px] shrink-0 mt-0.5">error_outline</span>
      <div className="flex-1">
        <p className="font-medium">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="text-xs font-semibold underline hover:no-underline shrink-0"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function StatCard({ icon, label, value, hint, accent = 'champagne' }) {
  const accentMap = {
    champagne: 'bg-champagne-tint text-champagne-deep border-champagne-light/70',
    plum: 'bg-plum-tint text-plum-muted border-plum-border/70',
    dark: 'bg-plum text-champagne border-plum',
    ivory: 'bg-ivory-warm text-ink-secondary border-line',
    burgundy: 'bg-burgundy-tint text-burgundy border-burgundy-border/70',
  };

  return (
    <div className="pf-card p-5 flex flex-col justify-between gap-3 transition-all duration-200 hover:shadow-elevated hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">{label}</span>
        <span
          className={`w-10 h-10 rounded-[10px] border inline-flex items-center justify-center shrink-0 ${
            accentMap[accent] || accentMap.champagne
          }`}
        >
          <span className="material-icons-outlined text-[20px]">{icon}</span>
        </span>
      </div>
      <div>
        <div className="font-heading text-3xl font-bold text-plum leading-tight">{value}</div>
        {hint && <p className="text-xs text-ink-secondary mt-1">{hint}</p>}
      </div>
    </div>
  );
}
