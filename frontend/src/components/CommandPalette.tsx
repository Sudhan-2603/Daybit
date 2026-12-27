import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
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
  Plus,
  Moon,
  Sparkles,
  ArrowRight,
  X,
} from 'lucide-react';
import type { MainTab } from './TabBar';
import type { Task } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: MainTab) => void;
  onNewTask: () => void;
  onToggleDarkMode: () => void;
  darkMode: boolean;
  onOpenAssistant: () => void;
  tasks: Task[];
  onSelectTask: (task: Task) => void;
}

interface CommandItem {
  id: string;
  label: string;
  group: 'Actions' | 'Navigation' | 'Tasks';
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
  hint?: string;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onNewTask,
  onToggleDarkMode,
  darkMode,
  onOpenAssistant,
  tasks,
  onSelectTask,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      { id: 'act-new', label: 'Create new task', group: 'Actions', icon: Plus, action: onNewTask, hint: 'New' },
      { id: 'act-ai', label: 'Open AI Productivity Assistant', group: 'Actions', icon: Sparkles, action: onOpenAssistant, hint: 'AI' },
      { id: 'act-theme', label: darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode', group: 'Actions', icon: darkMode ? Sun : Moon, action: onToggleDarkMode, hint: 'Theme' },
      { id: 'nav-day', label: 'Go to My Day', group: 'Navigation', icon: Sun, action: () => onNavigate('my-day') },
      { id: 'nav-tasks', label: 'Go to Tasks', group: 'Navigation', icon: CheckSquare, action: () => onNavigate('tasks') },
      { id: 'nav-cal', label: 'Go to Calendar', group: 'Navigation', icon: Calendar, action: () => onNavigate('calendar') },
      { id: 'nav-habits', label: 'Go to Habits', group: 'Navigation', icon: Repeat, action: () => onNavigate('habits') },
      { id: 'nav-goals', label: 'Go to Goals', group: 'Navigation', icon: Target, action: () => onNavigate('goals') },
      { id: 'nav-notes', label: 'Go to Notes & Journal', group: 'Navigation', icon: FileText, action: () => onNavigate('notes') },
      { id: 'nav-focus', label: 'Go to Focus Mode', group: 'Navigation', icon: Timer, action: () => onNavigate('focus') },
      { id: 'nav-mail', label: 'Go to Smart Inbox', group: 'Navigation', icon: Inbox, action: () => onNavigate('mail') },
      { id: 'nav-analytics', label: 'Go to Analytics', group: 'Navigation', icon: BarChart2, action: () => onNavigate('dashboard') },
      { id: 'nav-settings', label: 'Go to Settings', group: 'Navigation', icon: Settings, action: () => onNavigate('settings') },
    ];

    const taskItems: CommandItem[] = tasks.slice(0, 10).map((task) => ({
      id: `task-${task.id}`,
      label: task.name,
      group: 'Tasks',
      icon: CheckSquare,
      action: () => onSelectTask(task),
      hint: task.status,
    }));

    const q = query.trim().toLowerCase();
    const all = [...base, ...taskItems];
    if (!q) return all;
    return all.filter((item) => item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q));
  }, [darkMode, onNavigate, onNewTask, onOpenAssistant, onSelectTask, onToggleDarkMode, query, tasks]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].action();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, items, onClose, selectedIndex]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center pt-[12vh] px-4 bg-black/50 backdrop-blur-sm animate-linear-enter"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, page, or task..."
            className="flex-1 bg-transparent text-sm text-black dark:text-white placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-black dark:hover:text-white"
            aria-label="Close command palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2 space-y-0.5">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-400">
              No matching commands or tasks
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const selected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left text-xs transition-colors ${
                    selected
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 opacity-80" />
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0 text-[10px] opacity-60">
                    <span>{item.hint || item.group}</span>
                    {selected && <ArrowRight className="w-3 h-3" />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
