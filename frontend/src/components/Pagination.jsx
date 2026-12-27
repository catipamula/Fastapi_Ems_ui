import React from 'react';

export default function Pagination({ page, totalPages, total, pageSize, onPageChange }) {
  if (!total || totalPages <= 1) {
    return total ? (
      <div className="text-xs text-ink-secondary">
        Showing <span className="font-semibold text-plum">{total}</span> {total === 1 ? 'record' : 'records'}
      </div>
    ) : null;
  }

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  const pages = [];
  for (let i = 1; i <= totalPages; i += 1) {
    if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== '...') {
      pages.push('...');
    }
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-line">
      <p className="text-xs text-ink-secondary">
        Showing <span className="font-semibold text-plum">{start}–{end}</span> of{' '}
        <span className="font-semibold text-plum">{total}</span> records
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="w-8 h-8 rounded-[8px] border border-line bg-white flex items-center justify-center text-ink hover:bg-ivory-soft disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Previous page"
        >
          <span className="material-icons text-[18px]">chevron_left</span>
        </button>
        {pages.map((p, idx) =>
          p === '...' ? (
            <span key={`e-${idx}`} className="px-1.5 text-xs text-ink-muted">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`min-w-[32px] h-8 px-2 rounded-[8px] text-xs font-medium transition-colors ${
                p === page
                  ? 'bg-plum text-white border border-plum'
                  : 'bg-white border border-line text-ink hover:bg-ivory-soft'
              }`}
            >
              {p}
            </button>
          )
        )}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="w-8 h-8 rounded-[8px] border border-line bg-white flex items-center justify-center text-ink hover:bg-ivory-soft disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Next page"
        >
          <span className="material-icons text-[18px]">chevron_right</span>
        </button>
      </div>
    </div>
  );
}
