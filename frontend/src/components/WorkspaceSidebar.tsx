import React, { useEffect, useState } from 'react';
import {
  Sun,
  CheckSquare,
  Calendar,
  Repeat,
  Target,
  FileText,
  Timer,
  Inbox,
  BarChart2,
  Settings,
  Sparkles,
  Search,
} from 'lucide-react';
import type { MainTab } from './TabBar';
import { loadVisibleSidebarModules } from '../services/sidebarModules';

interface NavItem {
  id: MainTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'my-day', label: 'My Day', icon: Sun },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'habits', label: 'Habits', icon: Repeat },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'notes', label: 'Notes', icon: FileText },
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'mail', label: 'Inbox', icon: Inbox },
  { id: 'dashboard', label: 'Analytics', icon: BarChart2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_IDS: MainTab[] = ['my-day', 'tasks', 'habits', 'focus', 'dashboard'];

interface WorkspaceSidebarProps {
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenCommandPalette: () => void;
  onOpenAssistant: () => void;
}

export const WorkspaceSidebar: React.FC<WorkspaceSidebarProps> = ({
  activeTab,
  onChangeTab,
  onOpenCommandPalette,
  onOpenAssistant,
}) => {
  const [visibleMap, setVisibleMap] = useState<Record<string, boolean>>(() =>
    loadVisibleSidebarModules()
  );

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<Record<string, boolean>>).detail;
      if (detail) setVisibleMap(detail);
      else setVisibleMap(loadVisibleSidebarModules());
    };
    window.addEventListener('daybit:sidebar-modules-changed', handler);
    return () => window.removeEventListener('daybit:sidebar-modules-changed', handler);
  }, []);

  const displayedItems = NAV_ITEMS.filter((item) => visibleMap[item.id] !== false);
  const mobileItems = MOBILE_PRIMARY_IDS.filter((id) => visibleMap[id] !== false);

  return (
    <>
      {/* Desktop Floating Capsule Sidebar — collapsed by default, expands smoothly on hover only */}
      <div className="hidden md:block shrink-0 w-[68px] relative z-30">
        <aside className="group fixed left-3 top-1/2 -translate-y-1/2 w-[52px] hover:w-[208px] flex flex-col gap-1.5 p-1.5 rounded-[28px] backdrop-blur-2xl bg-white/85 dark:bg-zinc-900/85 border border-zinc-200/90 dark:border-zinc-800 shadow-[0_12px_36px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.5)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] overflow-hidden">
          {/* Quick Search / Command Palette */}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Command Palette (Ctrl+K)"
            className="w-full flex items-center gap-3 px-2.5 py-2.5 rounded-full text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-black dark:hover:text-white transition-colors"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-1 text-left">
              Search
            </span>
            <kbd className="px-1.5 py-0.5 text-[9px] font-semibold rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shrink-0">
              Ctrl K
            </kbd>
          </button>

          <div className="h-px mx-2 bg-zinc-200/70 dark:bg-zinc-800/80" />

          {/* Navigation Capsule Items */}
          <nav className="flex flex-col gap-0.5 max-h-[62vh] overflow-y-auto no-scrollbar">
            {displayedItems.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeTab(id)}
                  className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-full text-[13px] transition-all duration-150 ${
                    isActive
                      ? 'bg-black text-white dark:bg-white dark:text-black font-semibold shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-black dark:hover:text-white font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 truncate">
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="h-px mx-2 bg-zinc-200/70 dark:bg-zinc-800/80" />

          {/* AI Assistant Pill */}
          <button
            type="button"
            onClick={onOpenAssistant}
            title="AI Assistant"
            className="w-full flex items-center gap-3 px-2.5 py-2.5 rounded-full text-[13px] font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-100/90 dark:bg-zinc-800/80 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 transition-colors"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 truncate">
              AI Assistant
            </span>
          </button>
        </aside>
      </div>

      {/* Mobile Floating Capsule Bottom Navigation */}
      <nav className="md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 max-w-[95vw]">
        <div className="flex items-center gap-1 p-1.5 rounded-full backdrop-blur-2xl bg-white/95 dark:bg-zinc-900/95 border border-zinc-200/90 dark:border-zinc-800 shadow-xl">
          {mobileItems.map((id) => {
            const item = NAV_ITEMS.find((n) => n.id === id);
            if (!item) return null;
            const Icon = item.icon;
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                title={item.label}
                aria-label={item.label}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-black text-white dark:bg-white dark:text-black shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-black dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {isActive && <span className="max-[380px]:hidden">{item.label}</span>}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="More & Search"
            aria-label="Open command palette"
            className="p-2 rounded-full text-zinc-500 dark:text-zinc-400 hover:text-black dark:hover:text-white"
          >
            <Search className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </nav>
    </>
  );
};
