import type { MainTab } from '../components/TabBar';

export interface SidebarModuleDef {
  id: MainTab;
  label: string;
  locked?: boolean;
}

export const ALL_SIDEBAR_MODULES: SidebarModuleDef[] = [
  { id: 'my-day', label: 'My Day' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'habits', label: 'Habits' },
  { id: 'goals', label: 'Goals' },
  { id: 'notes', label: 'Notes' },
  { id: 'focus', label: 'Focus' },
  { id: 'mail', label: 'Inbox' },
  { id: 'dashboard', label: 'Analytics' },
  { id: 'settings', label: 'Settings', locked: true },
];

const STORAGE_KEY = 'daybit.sidebarModules.v1';

export const loadVisibleSidebarModules = (): Record<string, boolean> => {
  const defaults: Record<string, boolean> = {};
  for (const m of ALL_SIDEBAR_MODULES) defaults[m.id] = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    const merged = { ...defaults, ...parsed };
    merged.settings = true;
    return merged;
  } catch {
    return defaults;
  }
};

export const saveVisibleSidebarModules = (map: Record<string, boolean>) => {
  try {
    const next = { ...map, settings: true };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('daybit:sidebar-modules-changed', { detail: next }));
  } catch {
    // ignore storage errors
  }
};
