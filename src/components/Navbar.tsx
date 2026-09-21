import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  LogOut,
  User as UserIcon,
  ExternalLink,
  CheckCheck,
  Shield,
  Briefcase,
  ChevronDown,
  UserCheck,
  RefreshCw,
  Search,
  FileText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Notification } from '../types';
import { GlobalSearchModal } from './GlobalSearchModal';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string, leadId?: number) => void;
}

const DEMO_USERS = [
  { name: 'Admin', email: 'admin@company.com', pass: 'Admin@123', role: 'admin', territory: 'All System' },
  { name: 'Sarah (Emp 1)', email: 'sarah@company.com', pass: 'Employee@123', role: 'employee', territory: 'West Region' },
  { name: 'Employee 2', email: 'emp2@company.com', pass: 'Employee@123', role: 'employee', territory: 'East Region' },
  { name: 'Employee 3', email: 'emp3@company.com', pass: 'Employee@123', role: 'employee', territory: 'North & South' },
];

export const Navbar: React.FC<NavbarProps> = ({ currentView, onNavigate }) => {
  const { user, logout, authFetch, login } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showBellDropdown, setShowBellDropdown] = useState(false);
  const [showSwitchDropdown, setShowSwitchDropdown] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const switchRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    try {
      const res = await authFetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 10000); // Polling every 10s
      return () => clearInterval(interval);
    }
  }, [user]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setShowBellDropdown(false);
      }
      if (switchRef.current && !switchRef.current.contains(target)) {
        setShowSwitchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkAllRead = async () => {
    try {
      await authFetch('/api/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    } catch (err) {
      console.error('Error marking notifications read:', err);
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
      console.error('Failed to mark notification read:', err);
    }
    setShowBellDropdown(false);
    if (notif.lead_id) {
      onNavigate('lead-detail', notif.lead_id);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6 shadow-xs">
      <div className="flex items-center gap-3">
        <button
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2.5 text-left focus:outline-hidden"
          id="navbar-brand-button"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-bold tracking-tight text-slate-900">
                LeadTrack
              </span>
              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-semibold text-indigo-700">
                CRM
              </span>
            </div>
          </div>
        </button>

        {/* Universal Global Search input button */}
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="hidden md:flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-400 hover:border-slate-300 hover:bg-slate-100 transition-colors w-64 lg:w-72"
        >
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <span className="flex-1 text-left">Search CRM records...</span>
          <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
            ⌘K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Client Details Intake Form Button */}
        <button
          type="button"
          onClick={() => onNavigate('public-form')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-2xs"
          title="Open Client Details Intake Form"
          id="nav-client-form-btn"
        >
          <FileText className="h-3.5 w-3.5 text-indigo-600" />
          <span className="hidden sm:inline">Client Form</span>
        </button>

        {/* Mobile Search Button */}
        <button
          type="button"
          onClick={() => setIsSearchOpen(true)}
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          title="Search CRM"
        >
          <Search className="h-5 w-5" />
        </button>

        {/* Notification Bell Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowBellDropdown(!showBellDropdown)}
            className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            title="Notifications"
            id="nav-notifications-bell-btn"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow-xs">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showBellDropdown && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white p-2 shadow-xl z-50">
              <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                      {unreadCount} unread
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark read
                  </button>
                )}
              </div>

              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto py-1">
                {notifications.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    No notifications yet
                  </div>
                ) : (
                  notifications.slice(0, 8).map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      className={`cursor-pointer px-3 py-2.5 transition-colors hover:bg-slate-50 ${
                        !notif.is_read ? 'bg-indigo-50/40' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-xs ${!notif.is_read ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>
                          {notif.message}
                        </p>
                        {!notif.is_read && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {new Date(notif.created_at).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-slate-100 pt-1.5 text-center">
                <button
                  onClick={() => {
                    setShowBellDropdown(false);
                    onNavigate('notifications');
                  }}
                  className="w-full rounded-md py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                  id="view-all-notifications-link"
                >
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Badge & Profile with Quick Switcher */}
        <div className="flex items-center gap-2 border-l border-slate-200 pl-3 sm:pl-4">
          <div className="relative" ref={switchRef}>
            <button
              onClick={() => setShowSwitchDropdown(!showSwitchDropdown)}
              className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100 transition-colors text-left"
              title="Click to switch demo account"
              id="nav-switch-user-btn"
            >
              <div className="flex flex-col text-right">
                <span className="text-xs font-semibold text-slate-900 leading-tight flex items-center gap-1 justify-end">
                  {user?.name}
                  <ChevronDown className="h-3 w-3 text-slate-400" />
                </span>
                <div className="flex items-center justify-end gap-1">
                  {user?.role === 'admin' ? (
                    <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 uppercase tracking-wide">
                      <Shield className="h-2.5 w-2.5" />
                      Admin
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700 uppercase tracking-wide">
                      Employee
                    </span>
                  )}
                </div>
              </div>
            </button>

            {showSwitchDropdown && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl z-50 animate-in fade-in duration-150">
                <div className="border-b border-slate-100 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Switch Active Account
                </div>
                <div className="divide-y divide-slate-50 py-1">
                  {DEMO_USERS.map((demo) => (
                    <button
                      key={demo.email}
                      onClick={async () => {
                        setShowSwitchDropdown(false);
                        await login(demo.email, demo.pass);
                        onNavigate('dashboard');
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                        user?.email === demo.email
                          ? 'bg-indigo-50 font-bold text-indigo-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate">{demo.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono truncate">{demo.email}</p>
                      </div>
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-600">
                        {demo.territory}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-1 rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            title="Log out"
            id="nav-logout-button"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={onNavigate}
      />
    </header>
  );
};
