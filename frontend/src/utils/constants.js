export const EMPLOYMENT_STATUSES = ['Active', 'Inactive', 'On Leave', 'Resigned', 'Terminated'];
export const GENDERS = ['Male', 'Female', 'Other'];
export const ROLES = [
  { value: 'admin', label: 'Administrator' },
  { value: 'hr_manager', label: 'HR Manager' },
  { value: 'employee', label: 'Employee' },
];

// Obsidian Charcoal + Terracotta Coral + Warm Amber + Alabaster + Crimson Rose
export const STATUS_STYLES = {
  Active: {
    bg: 'bg-champagne-tint',
    text: 'text-champagne-deep',
    border: 'border-champagne-light',
    dot: 'bg-champagne',
    chart: '#E05A3A',
  },
  Inactive: {
    bg: 'bg-ivory-warm',
    text: 'text-ink-secondary',
    border: 'border-line-strong',
    dot: 'bg-ink-muted',
    chart: '#8A90A0',
  },
  'On Leave': {
    bg: 'bg-amberaccent-tint',
    text: 'text-amberaccent',
    border: 'border-amberaccent-border',
    dot: 'bg-amberaccent',
    chart: '#D9822B',
  },
  Resigned: {
    bg: 'bg-plum-tint',
    text: 'text-plum-muted',
    border: 'border-plum-border',
    dot: 'bg-plum-light',
    chart: '#4C556B',
  },
  Terminated: {
    bg: 'bg-burgundy-tint',
    text: 'text-burgundy',
    border: 'border-burgundy-border',
    dot: 'bg-burgundy',
    chart: '#C8284B',
  },
};

export const ROLE_LABELS = {
  admin: 'Admin',
  hr_manager: 'HR Manager',
  employee: 'Employee',
};

export const CHART_PALETTE = ['#12141A', '#E05A3A', '#D9822B', '#4C556B', '#F08A6C', '#9E3223', '#6E768A', '#C8284B'];
