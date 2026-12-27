import React, { useCallback, useEffect, useState } from 'react';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/Feedback';
import { ConfirmDialog } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { contactService } from '../services/dashboardService';
import { extractErrorMessage, formatRelativeTime } from '../utils/format';

export default function MessagesPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setMessages(await contactService.list());
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load inquiries.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRead = async (msg) => {
    try {
      const updated = await contactService.markRead(msg.id, !msg.is_read);
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? updated : m)));
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await contactService.remove(deleteTarget.id);
      setMessages((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      showToast('Inquiry deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const unreadCount = messages.filter((m) => !m.is_read).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-plum">Contact Inquiries</h1>
        <p className="text-sm text-ink-secondary mt-1">
          Messages submitted through the public landing page ·{' '}
          <span className="font-semibold text-champagne-deep">{unreadCount} unread</span>
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {loading ? (
        <LoadingSpinner label="Loading inquiries..." />
      ) : messages.length === 0 ? (
        <div className="pf-card p-8">
          <EmptyState icon="mail_outline" title="Inbox is clear" description="New submissions from the Contact Us form will appear here." />
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`pf-card p-5 transition-colors ${!msg.is_read ? 'border-l-4 border-l-champagne bg-white' : 'bg-ivory-soft/70'}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading font-bold text-base text-plum">{msg.subject}</h3>
                    {!msg.is_read && (
                      <span className="px-2 py-0.5 rounded-full bg-champagne-tint border border-champagne-light text-[10px] font-bold uppercase tracking-wider text-champagne-deep">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-secondary">
                    From <strong className="text-plum">{msg.full_name}</strong> ({msg.email}) · {formatRelativeTime(msg.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleRead(msg)}
                    className="pf-btn-secondary py-1.5 px-3 text-xs"
                  >
                    <span className="material-icons-outlined text-[15px]">
                      {msg.is_read ? 'mark_email_unread' : 'done'}
                    </span>
                    {msg.is_read ? 'Mark Unread' : 'Mark Read'}
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(msg)}
                      className="w-8 h-8 rounded-[8px] border border-line bg-white text-ink-secondary hover:bg-burgundy-tint hover:text-burgundy hover:border-burgundy-border flex items-center justify-center"
                      aria-label="Delete inquiry"
                    >
                      <span className="material-icons-outlined text-[17px]">delete_outline</span>
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm text-ink mt-3 leading-relaxed whitespace-pre-line">{msg.message}</p>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete inquiry?"
        message="This will permanently remove the contact message from the inbox."
        confirmLabel="Delete"
        loading={deleting}
      />
    </div>
  );
}
