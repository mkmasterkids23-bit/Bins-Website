import React, { useState, useEffect } from 'react';
import { Bell, CheckCheck, Inbox, ArrowRight, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Notification } from '../types';

interface NotificationsPageProps {
  onNavigate: (view: string, leadId?: number) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({ onNavigate }) => {
  const { authFetch } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Keep the list fresh without the loading spinner flashing: poll quietly
    // and refetch instantly on focus/visibility so new client notifications
    // appear while this page is open.
    const refresh = async () => {
      try {
        const res = await authFetch('/api/notifications');
        if (res.ok) {
          const data = await res.json();
          setNotifications(data.notifications || []);
        }
      } catch {
        // Background refresh failure is non-fatal; keep the last list.
      }
    };
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, 10000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await authFetch('/api/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  };

  const handleNotificationClick = async (notif: Notification) => {
    try {
      if (!notif.is_read) {
        await authFetch(`/api/notifications/${notif.id}/read`, { method: 'PATCH' });
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, is_read: 1 } : n))
        );
      }
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
    if (notif.lead_id) {
      onNavigate('lead-detail', notif.lead_id);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Notifications</h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Real-time territory lead assignments and re-routing alerts.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            id="notif-mark-all-read-btn"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 shadow-2xs hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors"
          >
            <CheckCheck className="h-4 w-4" />
            <span>Mark all as read</span>
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-16 text-center">
            <Inbox className="mx-auto h-8 w-8 text-slate-300" />
            <h3 className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-100">No notifications</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              You will be alerted here whenever a new lead is assigned to your territory.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                onClick={() => handleNotificationClick(notif)}
                className={`flex items-center justify-between p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors ${
                  !notif.is_read ? 'bg-indigo-50/40' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      !notif.is_read
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                  </div>

                  <div>
                    <p
                      className={`text-xs ${
                        !notif.is_read ? 'font-bold text-slate-900' : 'text-slate-700'
                      }`}
                    >
                      {notif.message}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
                      <Clock className="h-3 w-3" />
                      {new Date(notif.created_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {!notif.is_read && (
                    <span className="h-2 w-2 rounded-full bg-indigo-600 shrink-0" />
                  )}
                  <ArrowRight className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
