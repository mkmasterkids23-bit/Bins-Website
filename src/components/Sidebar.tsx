import React, { useState } from 'react';
import {
  LayoutDashboard,
  Inbox,
  Users,
  Kanban,
  CheckSquare,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  FileText,
  CalendarDays,
  MessageSquareText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  showAgentLeadsMenu?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  showAgentLeadsMenu = false,
}) => {
  const { user } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isAdmin = user?.role === 'admin';

  // Full CRM menu for admins: Dashboard, Leads, Complaint System, Deals,
  // Tasks, Reports, Schedule, Employees, Settings, Rules.
  // Employees get everything except Rules (admin-only routing config).
  // Employees menu = team stats + graphs + listing for admins (click one
  // employee for only their stats + chat history with all clients);
  // personal progress hub for staff.
  const navItems = isAdmin
    ? [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'leads', label: 'Leads', icon: Inbox },
        { id: 'complaints', label: 'Complaint System', icon: MessageSquareText },
        { id: 'deals', label: 'Deals', icon: Kanban },
        { id: 'tasks', label: 'Tasks', icon: CheckSquare },
        { id: 'reports', label: 'Reports', icon: BarChart3 },
        { id: 'schedule', label: 'Schedule', icon: CalendarDays },
        { id: 'employees', label: 'Employees', icon: Users },
        { id: 'settings', label: 'Settings', icon: Settings },
        { id: 'rules', label: 'Rules', icon: Kanban },
      ]
    : [
        { id: 'client-form', label: 'Client Form', icon: FileText },
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'leads', label: 'Leads', icon: Inbox },
        { id: 'complaints', label: 'Complaint System', icon: MessageSquareText },
      { id: 'deals', label: 'Deals', icon: Kanban },
      { id: 'tasks', label: 'Tasks', icon: CheckSquare },
      { id: 'reports', label: 'Reports', icon: BarChart3 },
      { id: 'schedule', label: 'Schedule', icon: CalendarDays },
      { id: 'employees', label: 'Employees', icon: Users },
      { id: 'settings', label: 'Settings', icon: Settings },
      ];

  return (
    <aside
      className={`shrink-0 border-r border-slate-200 bg-white min-h-[calc(100vh-4rem)] flex flex-col justify-between transition-all duration-200 ${
        isCollapsed ? 'w-16 p-2' : 'w-56 p-3'
      }`}
    >
      <div className="space-y-4">
        {/* Navigation List */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              currentView === item.id ||
              (item.id === 'leads' && currentView === 'lead-detail');

            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                id={`sidebar-nav-${item.id}`}
                title={isCollapsed ? item.label : undefined}
                className={`group flex w-full items-center rounded-lg px-2.5 py-2 text-xs font-semibold transition-all ${
                  isCollapsed ? 'justify-center' : 'justify-between'
                } ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer: Client Intake Form & Collapsible Sidebar Toggle */}
      <div className="space-y-2 pt-3 border-t border-slate-100">
        {!isAdmin && (
          <button
            onClick={() => onNavigate('public-form')}
            id="sidebar-client-form-btn"
            title={isCollapsed ? 'Client Intake Form' : undefined}
            className={`group flex w-full items-center rounded-lg px-2.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50/70 hover:bg-indigo-100/80 transition-all ${
              isCollapsed ? 'justify-center' : 'gap-3'
            }`}
          >
            <FileText className="h-4 w-4 shrink-0 text-indigo-600" />
            {!isCollapsed && <span className="truncate">Client Intake Form</span>}
          </button>
        )}

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          id="sidebar-collapse-toggle"
          className={`flex w-full items-center rounded-lg px-2.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {!isCollapsed && <span className="text-[11px]">Collapse sidebar</span>}
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>
    </aside>
  );
};
