import React from 'react';
import { getPasswordStrength } from '../utils/format';

export default function PasswordStrength({ password }) {
  const { label, barClass, width } = getPasswordStrength(password);
  if (!password) return null;

  return (
    <div className="mt-2 space-y-1">
      <div className="h-1.5 w-full rounded-full bg-ivory-warm overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barClass}`}
          style={{ width }}
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-ink-secondary">
        <span>Strength: <strong className="text-plum">{label}</strong></span>
        <span>Min 8 chars, letters & numbers</span>
      </div>
    </div>
  );
}
