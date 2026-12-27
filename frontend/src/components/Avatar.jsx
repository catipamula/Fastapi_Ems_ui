import React, { useState } from 'react';
import { getInitials, resolveAssetUrl } from '../utils/format';

export default function Avatar({ name, src, size = 'md', className = '' }) {
  const [imgError, setImgError] = useState(false);
  const url = resolveAssetUrl(src);

  const dims =
    size === 'xs'
      ? 'w-7 h-7 text-[11px]'
      : size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
      ? 'w-14 h-14 text-lg'
      : size === 'xl'
      ? 'w-20 h-20 text-2xl'
      : 'w-10 h-10 text-sm';

  if (url && !imgError) {
    return (
      <img
        src={url}
        alt={name || 'Profile'}
        onError={() => setImgError(true)}
        className={`${dims} rounded-full object-cover border border-line shrink-0 ${className}`}
      />
    );
  }

  return (
    <span
      className={`${dims} rounded-full bg-plum-tint text-plum-muted border border-plum-border font-heading font-semibold inline-flex items-center justify-center shrink-0 select-none ${className}`}
      aria-label={name || 'Profile'}
    >
      {getInitials(name)}
    </span>
  );
}
