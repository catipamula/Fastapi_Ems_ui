import React from 'react';

export default function Logo({ light = false, size = 'md', showTagline = false }) {
  const iconDim = size === 'sm' ? 'w-8 h-8 rounded-[9px]' : size === 'lg' ? 'w-11 h-11 rounded-[12px]' : 'w-9 h-9 rounded-[10px]';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${iconDim} ${
          light ? 'bg-champagne text-plum' : 'bg-plum text-champagne'
        } inline-flex items-center justify-center shadow-soft shrink-0`}
      >
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 19V7a2 2 0 0 1 2-2h5.5a4 4 0 0 1 0 8H5" />
          <path d="M13 13l4.5 6" />
          <circle cx="17.5" cy="6.5" r="2" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className={`font-heading font-bold tracking-tight ${textSize} ${light ? 'text-white' : 'text-plum'}`}>
          People<span className="text-champagne">Flow</span>
        </span>
        {showTagline && (
          <span className={`text-[10px] font-medium uppercase tracking-[0.16em] mt-1 ${light ? 'text-champagne-light/80' : 'text-ink-secondary'}`}>
            Workforce Suite
          </span>
        )}
      </span>
    </span>
  );
}
