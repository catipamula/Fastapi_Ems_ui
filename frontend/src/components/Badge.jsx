import React from 'react';
import { ROLE_LABELS, STATUS_STYLES } from '../utils/constants';

export function StatusBadge({ status }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.Inactive;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${s.bg} ${s.text} ${s.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}

export function RoleBadge({ role }) {
  const styles = {
    admin: 'bg-plum text-champagne-light border-plum',
    hr_manager: 'bg-champagne-tint text-champagne-deep border-champagne-light',
    employee: 'bg-ivory-warm text-ink-secondary border-line-strong',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide border whitespace-nowrap ${
        styles[role] || styles.employee
      }`}
    >
      {ROLE_LABELS[role] || role}
    </span>
  );
}
