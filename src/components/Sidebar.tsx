import React, { useState } from 'react';
import {
  LayoutDashboard,
  Inbox,
  User,
  Building2,
  Kanban,
  CheckSquare,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Zap,
  FileText,
  FileSpreadsheet,
  ClipboardList,
  Trash2,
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

  // Navigation items: Agent Leads is only shown to admin when admin adds it to leads to work on
  const navItems = [
    { id: 'client-form', label: 'Client Form', icon: ClipboardList },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'leads', label: 'Leads', icon: Inbox },
    ...(isAdmin
      ? [{ id: 'deleted-leads', label: 'Deleted Leads', icon: Trash2 }]
      : []),
    ...(isAdmin && showAgentLeadsMenu
      ? [
          {
            id: 'agent-leads',
            label: 'Agent Leads',
            icon: FileSpreadsheet,
            badge: 'sheet 1',
            accent: 'emerald',
          },
        ]
      : []),
    { id: 'contacts', label: 'Contacts', icon: User },
    { id: 'companies', label: 'Companies', icon: Building2 },
    { id: 'deals', label: 'Deals', icon: Kanban },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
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
            const isAgentLead = item.id === 'agent-leads';

            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                id={`sidebar-nav-${item.id}`}
                title={isCollapsed ? `${item.label} (Google Sheet: Leads / sheet 1)` : undefined}
                className={`group flex w-full items-center rounded-lg px-2.5 py-2 text-xs font-semibold transition-all ${
                  isCollapsed ? 'justify-center' : 'justify-between'
                } ${
                  isActive
                    ? isAgentLead
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-indigo-50 text-indigo-700'
                    : isAgentLead
                    ? 'text-emerald-800 bg-emerald-50/40 hover:bg-emerald-50 hover:text-emerald-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? isAgentLead
                          ? 'text-emerald-600'
                          : 'text-indigo-600'
                        : isAgentLead
                        ? 'text-emerald-600'
                        : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>
                {!isCollapsed && item.badge && (
                  <span className="rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.2 text-[10px] font-bold uppercase tracking-tight">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer: Client Intake Form & Collapsible Sidebar Toggle */}
      <div className="space-y-2 pt-3 border-t border-slate-100">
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
