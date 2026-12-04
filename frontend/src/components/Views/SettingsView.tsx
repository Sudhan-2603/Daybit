import React, { useEffect, useState } from 'react';
import { 
  Sun, 
  Moon, 
  Kanban, 
  List, 
  LayoutGrid, 
  Bell, 
  Check, 
  MessageSquare, 
  Type, 
  Globe, 
  Palette,
  CheckCircle2,
  Power,
  Laptop,
  Key,
  Copy,
  Eye,
  EyeOff,
  Trash2,
  Clock,
  ShieldCheck,
  Sparkles,
  X,
  Sidebar as SidebarIcon,
  PlusSquare,
  Award,
  AlarmClock,
  RotateCcw,
} from 'lucide-react';
import type { TasksViewMode } from '../Modals/SettingsModal';
import type { User } from '../../types';
import { LANGUAGES, SupportedLanguage } from '../../services/i18n';
import { UserPreferencesSections, type AppearancePrefSection } from './UserPreferencesSections';
import {
  DEFAULT_CUSTOM_THEME,
  loadCustomTheme,
  saveCustomTheme,
  type CustomThemeConfig,
} from '../../services/customTheme';

type AppearanceSectionId = 'theme' | AppearancePrefSection;

interface ApiKeyRecord {
  id: string;
  name: string;
  description: string;
  key: string;
  createdAt: string;
  scope: string;
}

interface SettingsViewProps {
  user?: User | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  tasksViewMode: TasksViewMode;
  onSelectTasksViewMode: (mode: TasksViewMode) => void;
  darkBg: string;
  onSelectDarkBg: (bg: string) => void;
  lightBg: string;
  onSelectLightBg: (bg: string) => void;
  fontFamily: string;
  onSelectFontFamily: (font: string) => void;
  language: SupportedLanguage;
  onSelectLanguage: (language: SupportedLanguage) => void;
  backgroundAccent: string;
  onSelectBackgroundAccent: (color: string) => void;
  whatsAppEnabled?: boolean;
  onToggleWhatsAppEnabled?: (val: boolean) => void;
  onOpenWhatsApp?: () => void;
  onOpenFeedbacks: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  darkMode,
  onToggleDarkMode,
  tasksViewMode,
  onSelectTasksViewMode,
  darkBg,
  onSelectDarkBg,
  lightBg,
  onSelectLightBg,
  fontFamily,
  onSelectFontFamily,
  language,
  onSelectLanguage,
  backgroundAccent: _backgroundAccent,
  onSelectBackgroundAccent: _onSelectBackgroundAccent,
  whatsAppEnabled: _whatsAppEnabled,
  onToggleWhatsAppEnabled: _onToggleWhatsAppEnabled,
  onOpenWhatsApp: _onOpenWhatsApp,
  onOpenFeedbacks,
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'appearance'>('general');
  const [appearanceSection, setAppearanceSection] = useState<AppearanceSectionId>('theme');
  const [appearanceAnim, setAppearanceAnim] = useState<'enter' | 'exit'>('enter');
  const [customTheme, setCustomTheme] = useState<CustomThemeConfig>(() => loadCustomTheme(user?.id));

  useEffect(() => {
    setCustomTheme(loadCustomTheme(user?.id));
  }, [user?.id]);

  const updateCustomTheme = (patch: Partial<CustomThemeConfig>) => {
    setCustomTheme((prev) => {
      const next = { ...prev, ...patch };
      saveCustomTheme(user?.id, next);
      return next;
    });
  };

  const switchAppearanceSection = (next: AppearanceSectionId) => {
    if (next === appearanceSection) return;
    setAppearanceAnim('exit');
    window.setTimeout(() => {
      setAppearanceSection(next);
      setAppearanceAnim('enter');
    }, 150);
  };
  const [notificationStatus, setNotificationStatus] = useState<string>(() => {
    if ('Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });

  const userScope = user?.id || 'default';
  const bootSysKey = `daybit_autostart_system.${userScope}`;
  const bootMinKey = `daybit_autostart_minimized.${userScope}`;
  const apiKeysStorageKey = `daybit_api_keys.${userScope}`;

  // Auto-start on system boot / startup (per user)
  const [startOnBoot, setStartOnBoot] = useState<boolean>(() => {
    return localStorage.getItem(bootSysKey) === 'true';
  });
  const [startMinimized, setStartMinimized] = useState<boolean>(() => {
    return localStorage.getItem(bootMinKey) === 'true';
  });
  const [bootStatusMsg, setBootStatusMsg] = useState<string>('');

  // API Keys for Day - Personal AI Assistance (per user)
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>(() => {
    try {
      const stored = localStorage.getItem(apiKeysStorageKey) || localStorage.getItem('daybit_api_keys');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setStartOnBoot(localStorage.getItem(bootSysKey) === 'true');
    setStartMinimized(localStorage.getItem(bootMinKey) === 'true');
    try {
      const stored = localStorage.getItem(apiKeysStorageKey) || localStorage.getItem('daybit_api_keys');
      setApiKeys(stored ? JSON.parse(stored) : []);
    } catch {
      setApiKeys([]);
    }
  }, [bootSysKey, bootMinKey, apiKeysStorageKey]);
  const [newKeyName, setNewKeyName] = useState<string>('');
  const [newKeyDescription, setNewKeyDescription] = useState<string>('');
  const [successNotification, setSuccessNotification] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
  const [visibleKeyId, setVisibleKeyId] = useState<string | null>(null);

  const handleGenerateApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) {
      setErrorMsg('Please enter an API Key name.');
      return;
    }
    setErrorMsg('');

    // Generate a secure high-entropy API key
    let randomHex = '';
    if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
      const bytes = new Uint8Array(20);
      window.crypto.getRandomValues(bytes);
      randomHex = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
    } else {
      randomHex = Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2) + Date.now().toString(36);
    }
    const generatedKey = `daybit_live_${randomHex}`;

    const now = new Date();
    const formattedDateTime = now.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const newRecord: ApiKeyRecord = {
      id: `key_${Date.now()}`,
      name: newKeyName.trim(),
      description: newKeyDescription.trim(),
      key: generatedKey,
      createdAt: formattedDateTime,
      scope: 'All Tasks (Read, Create, Update, Delete)',
    };

    const updated = [newRecord, ...apiKeys];
    setApiKeys(updated);
    try {
      localStorage.setItem(apiKeysStorageKey, JSON.stringify(updated));
    } catch (err) {
      console.warn('Failed to persist API keys to localStorage', err);
    }

    setNewKeyName('');
    setNewKeyDescription('');
    setSuccessNotification(`API Key "${newRecord.name}" successfully generated! Configured with full tasks access for Day - Personal AI Assistance.`);
    setTimeout(() => setSuccessNotification(''), 6000);
  };

  const handleCopyKey = (keyRecord: ApiKeyRecord) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(keyRecord.key);
      setCopiedKeyId(keyRecord.id);
      setTimeout(() => setCopiedKeyId(null), 2500);
    }
  };

  const handleRevokeKey = (id: string) => {
    const updated = apiKeys.filter((k) => k.id !== id);
    setApiKeys(updated);
    try {
      localStorage.setItem(apiKeysStorageKey, JSON.stringify(updated));
    } catch (err) {
      console.warn('Failed to update API keys in localStorage', err);
    }
  };

  const handleToggleStartOnBoot = (val: boolean) => {
    setStartOnBoot(val);
    localStorage.setItem(bootSysKey, String(val));
    setBootStatusMsg(val ? 'Startup enabled: Daybit will start when system turns on' : 'Startup disabled: Daybit will launch manually');
    setTimeout(() => setBootStatusMsg(''), 3000);
  };

  const handleToggleStartMinimized = (val: boolean) => {
    setStartMinimized(val);
    localStorage.setItem(bootMinKey, String(val));
    localStorage.setItem('daybit_autostart_minimized', String(val));
    setBootStatusMsg('Startup preference saved');
    setTimeout(() => setBootStatusMsg(''), 2500);
  };

  const requestNotification = async () => {
    if ('Notification' in window) {
      const res = await Notification.requestPermission();
      setNotificationStatus(res);
      if (res === 'granted') {
        new Notification('Daybit Notifications Active', {
          body: 'You will receive reminders for scheduled tasks.',
          icon: '/daybit-logo.png'
        });
      }
    } else {
      alert('Desktop notifications are not supported in this browser.');
    }
  };

  const fontOptions = [
    { id: 'Inter', name: 'Inter (Default)', style: `'Inter', sans-serif`, preview: 'Clean modern sans-serif' },
    { id: 'Roboto', name: 'Roboto', style: `'Roboto', sans-serif`, preview: 'Geometric neo-grotesque' },
    { id: 'Outfit', name: 'Outfit', style: `'Outfit', sans-serif`, preview: 'High-tech display curves' },
    { id: 'Plus Jakarta Sans', name: 'Plus Jakarta Sans', style: `'Plus Jakarta Sans', sans-serif`, preview: 'Contemporary geometric' },
    { id: 'JetBrains Mono', name: 'JetBrains Mono', style: `'JetBrains Mono', monospace`, preview: 'Developer monospaced' },
    { id: 'Poppins', name: 'Poppins', style: `'Poppins', sans-serif`, preview: 'Friendly geometric circular' },
    { id: 'Noto Sans Tamil', name: 'Noto Sans Tamil', style: `'Noto Sans Tamil', sans-serif`, preview: 'தமிழ் எழுத்துரு' },
    { id: 'Noto Sans Telugu', name: 'Noto Sans Telugu', style: `'Noto Sans Telugu', sans-serif`, preview: 'తెలుగు లిపి' },
    { id: 'Noto Sans Devanagari', name: 'Noto Sans Hindi', style: `'Noto Sans Devanagari', sans-serif`, preview: 'हिन्दी देवनागरी' },
  ];

  const darkColorCircles = [
    { id: 'pure-black', name: 'Pure Obsidian', hex: '#000000' },
    { id: 'deep-carbon', name: 'Deep Carbon', hex: '#09090b' },
    { id: 'slate-midnight', name: 'Slate Midnight', hex: '#0f172a' },
    { id: 'dark-navy', name: 'Dark Navy', hex: '#030712' },
    { id: 'deep-forest', name: 'Deep Forest', hex: '#051c14' },
    { id: 'deep-plum', name: 'Deep Plum', hex: '#180816' },
  ];

  const lightColorCircles = [
    { id: 'pure-white', name: 'Pure White', hex: '#ffffff' },
    { id: 'warm-cream', name: 'Warm Cream', hex: '#fafaf9' },
    { id: 'soft-mist', name: 'Soft Mist', hex: '#f8fafc' },
    { id: 'ice-blue', name: 'Ice Blue', hex: '#f0f9ff' },
    { id: 'mint-fresh', name: 'Mint Fresh', hex: '#f0fdf4' },
    { id: 'rose-whisper', name: 'Rose Whisper', hex: '#fff1f2' },
  ];

  const views: { id: TasksViewMode; label: string; desc: string; icon: React.ReactNode }[] = [
    { id: 'kanban', label: 'Kanban Columns', desc: 'Drag-and-drop workflow across 4 status stages', icon: <Kanban className="w-4 h-4" /> },
    { id: 'list', label: 'Compact List', desc: 'Dense table view with one-click completion checkboxes', icon: <List className="w-4 h-4" /> },
    { id: 'board', label: 'Card Grid Board', desc: 'Clean cards grid grouped with segmented progress', icon: <LayoutGrid className="w-4 h-4" /> },
  ];

  return (
    <div className="w-full max-w-none mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 animate-linear-enter">
      {/* Settings Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-zinc-400">Workspace Preferences</span>
          <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-black dark:text-white mt-0.5">
            Settings
          </h1>
        </div>

        {/* Section Tabs: General / Appearance */}
        <div className="flex items-center gap-1 p-1 rounded-full backdrop-blur-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('general')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ease-linear ${
              activeTab === 'general'
                ? 'bg-black text-white dark:bg-white dark:text-black shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
            }`}
          >
            General
          </button>
          <button
            onClick={() => setActiveTab('appearance')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ease-linear ${
              activeTab === 'appearance'
                ? 'bg-black text-white dark:bg-white dark:text-black shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
            }`}
          >
            Appearance
          </button>
        </div>
      </div>

      {/* Main Settings Panel (Full-Screen Width) */}
      <div className="w-full max-w-none space-y-4 sm:space-y-6">
        {/* 1. GENERAL SETTINGS */}
        {activeTab === 'general' && (
          <div className="space-y-4 sm:space-y-6 animate-linear-enter w-full">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Desktop Notifications */}
            <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">
                      Desktop Notifications
                    </h3>
                    <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                      Allow alerts for live task reminders, scheduled notifications, and focus alerts while Daybit is open.
                    </p>
                    <div className="mt-2 flex items-center gap-2 text-xs">
                      <span className="text-zinc-400 text-[11px]">Permission:</span>
                      <span className={`font-semibold uppercase tracking-wider text-[9.5px] px-2 py-0.5 rounded-full ${
                        notificationStatus === 'granted'
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                          : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}>
                        {notificationStatus}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={requestNotification}
                  className="self-start sm:self-auto px-4 py-1.5 sm:py-2 rounded-full bg-black dark:bg-white text-white dark:text-black text-xs font-semibold active:scale-95 transition-all shadow-xs shrink-0"
                >
                  {notificationStatus === 'granted' ? 'Test Alert' : 'Enable Access'}
                </button>
              </div>
            </div>

            {/* Start App When System Turns On (System Startup) */}
            <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs transition-all">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 mb-3 sm:mb-4">
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                    startOnBoot
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                  }`}>
                    <Power className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">
                        Start App When System Turns On
                      </h3>
                      <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full transition-all ${
                        startOnBoot 
                          ? 'bg-emerald-500 text-white shadow-xs' 
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                      }`}>
                        {startOnBoot ? 'Active on Boot' : 'Manual Launch Only'}
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                      Launch Daybit automatically on system startup so background task notifications and reminders are active.
                    </p>
                  </div>
                </div>

                {/* Main Toggle Switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={startOnBoot}
                  onClick={() => handleToggleStartOnBoot(!startOnBoot)}
                  className="self-start sm:self-auto inline-flex items-center gap-2.5 shrink-0 cursor-pointer"
                >
                  <span
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-150 ${
                      startOnBoot ? 'bg-black dark:bg-white' : 'bg-zinc-300 dark:bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform duration-150 ${
                        startOnBoot
                          ? 'translate-x-4.5 bg-white dark:bg-black'
                          : 'translate-x-1 bg-white dark:bg-zinc-200'
                      }`}
                    />
                  </span>
                  <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                    {startOnBoot ? 'On' : 'Off'}
                  </span>
                </button>
              </div>

              {/* Startup Options & Status Details */}
              <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400 text-[11px] sm:text-xs">
                    <Laptop className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <span>Start Minimized to Tray:</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={startMinimized}
                    disabled={!startOnBoot}
                    onClick={() => handleToggleStartMinimized(!startMinimized)}
                    className={`self-start sm:self-auto inline-flex items-center gap-2 transition-opacity ${
                      !startOnBoot ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    <span
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-150 ${
                        startMinimized && startOnBoot ? 'bg-black dark:bg-white' : 'bg-zinc-300 dark:bg-zinc-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform duration-150 ${
                          startMinimized && startOnBoot
                            ? 'translate-x-4.5 bg-white dark:bg-black'
                            : 'translate-x-1 bg-white dark:bg-zinc-200'
                        }`}
                      />
                    </span>
                    <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                      {startMinimized ? 'Minimized' : 'Full Window'}
                    </span>
                  </button>
                </div>

                {bootStatusMsg && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 animate-fadeIn">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{bootStatusMsg}</span>
                  </div>
                )}
              </div>
            </div>
            </div>

            {/* Day - Personal AI Assistance API Keys Section */}
            <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs transition-all">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 mb-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Key className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">
                        Connect Day - Personal AI Assistance
                      </h3>
                      <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        Full Tasks Access
                      </span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                      Generate and manage API keys for your Day Personal AI Assistant. These keys grant programmatic access to retrieve, create, update, and manage all your tasks.
                    </p>
                  </div>
                </div>
              </div>

              {/* Success Notification Alert */}
              {successNotification && (
                <div className="mb-4 flex items-center justify-between p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-300 text-xs animate-fadeIn">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{successNotification}</span>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setSuccessNotification('')}
                    className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-full"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Error Message */}
              {errorMsg && (
                <div className="mb-4 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 text-rose-600 dark:text-rose-400 text-xs">
                  {errorMsg}
                </div>
              )}

              {/* Generate API Key Form */}
              <form onSubmit={handleGenerateApiKey} className="space-y-3 mb-5 p-3.5 sm:p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-900/50 border border-zinc-200/60 dark:border-zinc-800/60">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      API Key Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                      placeholder="e.g., Day Personal Assistant"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-black dark:text-white placeholder:text-zinc-400 outline-none focus:ring-1 focus:ring-black dark:focus:ring-white transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Description <span className="text-zinc-400 font-normal">[ Optional ]</span>
                    </label>
                    <input
                      type="text"
                      value={newKeyDescription}
                      onChange={(e) => setNewKeyDescription(e.target.value)}
                      placeholder="e.g., Integration for automated task scheduling"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-black dark:text-white placeholder:text-zinc-400 outline-none focus:ring-1 focus:ring-black dark:focus:ring-white transition-all"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5 text-[10.5px] text-zinc-500 dark:text-zinc-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Grants full read & write access to all Tasks data</span>
                  </div>

                  {/* Generate Button: Black with white text */}
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 px-5 py-2 rounded-full bg-black text-white dark:bg-white dark:text-black text-xs font-semibold hover:opacity-90 active:scale-95 transition-all shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate API Key</span>
                  </button>
                </div>
              </form>

              {/* Stored API Keys List */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between text-xs font-bold text-black dark:text-white pb-1 border-b border-zinc-100 dark:border-zinc-800/80">
                  <span>Active API Keys ({apiKeys.length})</span>
                  <span className="text-[10px] font-normal text-zinc-400">Secure tokens stored locally</span>
                </div>

                {apiKeys.length === 0 ? (
                  <div className="text-center py-6 px-4 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 text-zinc-400 text-xs">
                    No API keys generated yet. Enter an API key name above and click "Generate API Key" to connect Day - Personal AI Assistance.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {apiKeys.map((record) => (
                      <div
                        key={record.id}
                        className="p-3.5 rounded-2xl bg-zinc-50/80 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/80 text-xs space-y-2"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-black dark:text-white text-xs">
                                {record.name}
                              </span>
                              <span className="text-[9.5px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                                Active
                              </span>
                            </div>
                            {record.description && (
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                                {record.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {/* Generation Date and Time */}
                            <div className="flex items-center gap-1 text-[10px] text-zinc-400 font-medium">
                              <Clock className="w-3 h-3" />
                              <span>{record.createdAt}</span>
                            </div>

                            {/* Revoke / Delete Button */}
                            <button
                              type="button"
                              onClick={() => handleRevokeKey(record.id)}
                              title="Revoke and delete this API key"
                              className="p-1 rounded-full text-zinc-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Key Display & Copy Action */}
                        <div className="flex items-center gap-2 pt-1 border-t border-zinc-200/50 dark:border-zinc-800/50">
                          <div className="flex-1 font-mono text-[11px] px-2.5 py-1 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 truncate">
                            {visibleKeyId === record.id ? record.key : `${record.key.slice(0, 16)}••••••••••••••••••••••••`}
                          </div>

                          {/* Reveal / Mask Key */}
                          <button
                            type="button"
                            onClick={() => setVisibleKeyId(visibleKeyId === record.id ? null : record.id)}
                            title={visibleKeyId === record.id ? 'Hide API Key' : 'Reveal API Key'}
                            className="p-1.5 rounded-full text-zinc-500 hover:text-black dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors shrink-0"
                          >
                            {visibleKeyId === record.id ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>

                          {/* Copy Key Button */}
                          <button
                            type="button"
                            onClick={() => handleCopyKey(record)}
                            title="Copy API Key"
                            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-zinc-200/80 dark:bg-zinc-800 text-black dark:text-white text-[11px] font-semibold hover:bg-zinc-300 dark:hover:bg-zinc-700 transition-colors shrink-0"
                          >
                            {copiedKeyId === record.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-500" />
                                <span className="text-emerald-500 font-bold">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Permissions & Scopes Indicator */}
                        <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 dark:text-zinc-400 pt-0.5">
                          <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                          <span>Scope: {record.scope}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Language Selection */}
            <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
              <div className="flex items-center gap-2 mb-1.5">
                <Globe className="w-4 h-4 text-zinc-500" />
                <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">
                  Interface Language / மொழி / భాష / भाषा
                </h3>
              </div>
              <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mb-3 sm:mb-4">
                Choose your preferred language across headers, views, statuses, and menus.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onSelectLanguage(lang.code)}
                    className={`p-2.5 sm:p-3 rounded-2xl border text-left transition-all duration-150 ${
                      language === lang.code
                        ? 'border-black dark:border-white bg-zinc-100 dark:bg-zinc-900 shadow-xs font-bold'
                        : 'border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-sm sm:text-base">{lang.flag}</span>
                      {language === lang.code && (
                        <Check className="w-3.5 h-3.5 text-black dark:text-white" />
                      )}
                    </div>
                    <span className="block text-[11px] sm:text-xs font-bold text-black dark:text-white truncate">
                      {lang.native}
                    </span>
                    <span className="block text-[9.5px] sm:text-[10px] text-zinc-400 truncate">
                      {lang.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Global Typography (Font Families) */}
            <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
              <div className="flex items-center gap-2 mb-1.5">
                <Type className="w-4 h-4 text-zinc-500" />
                <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">
                  Global Typography & Font Families
                </h3>
              </div>
              <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mb-3 sm:mb-4">
                Choose any font to change the entire application typography instantly.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                {fontOptions.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onSelectFontFamily(f.id)}
                    className={`p-3 rounded-2xl border text-left transition-all duration-150 ${
                      fontFamily === f.id
                        ? 'border-black dark:border-white bg-zinc-100 dark:bg-zinc-900 shadow-xs'
                        : 'border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-xs font-bold text-black dark:text-white">
                        {f.name}
                      </span>
                      {fontFamily === f.id && (
                        <Check className="w-3.5 h-3.5 text-black dark:text-white" />
                      )}
                    </div>
                    <span 
                      className="block text-[11px] text-zinc-500 dark:text-zinc-400 truncate"
                      style={{ fontFamily: f.style }}
                    >
                      {f.preview}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Default Tasks View Mode */}
            <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
              <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white mb-1">
                Default Tasks View
              </h3>
              <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mb-3 sm:mb-4">
                Select your preferred layout for viewing and managing tasks
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {views.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onSelectTasksViewMode(v.id)}
                    className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all duration-150 ${
                      tasksViewMode === v.id
                        ? 'border-black dark:border-white bg-zinc-50/90 dark:bg-zinc-900/80 shadow-sm'
                        : 'border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        tasksViewMode === v.id
                          ? 'bg-black text-white dark:bg-white dark:text-black'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                      }`}>
                        {v.icon}
                      </div>
                      {tasksViewMode === v.id && (
                        <Check className="w-4 h-4 text-black dark:text-white" />
                      )}
                    </div>
                    <div className="text-xs font-bold text-black dark:text-white">
                      {v.label}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-zinc-400 mt-0.5 sm:mt-1 leading-snug">
                      {v.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. APPEARANCE SETTINGS (Full-Screen Left Sidebar + Right Section Details with Entry/Exit Animation) */}
        {activeTab === 'appearance' && (
          <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5 items-start animate-linear-enter w-full">
            {/* Left Sidebar */}
            <aside className="rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 p-2 sm:p-2.5 shadow-xs lg:sticky lg:top-20">
              <nav className="flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
                {[
                  { id: 'theme' as const, label: 'Theme & Colors', icon: <Palette className="w-4 h-4 shrink-0" /> },
                  { id: 'sidebar' as const, label: 'Sidebar', icon: <SidebarIcon className="w-4 h-4 shrink-0" /> },
                  { id: 'quickAdd' as const, label: 'Quick Add', icon: <PlusSquare className="w-4 h-4 shrink-0" /> },
                  { id: 'productivity' as const, label: 'Productivity', icon: <Award className="w-4 h-4 shrink-0" /> },
                  { id: 'reminders' as const, label: 'Reminders', icon: <AlarmClock className="w-4 h-4 shrink-0" /> },
                  { id: 'notifications' as const, label: 'Notifications', icon: <Bell className="w-4 h-4 shrink-0" /> },
                ].map((item) => {
                  const isActive = appearanceSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => switchAppearanceSection(item.id)}
                      className={`shrink-0 flex items-center gap-2.5 px-3 py-2 sm:py-2.5 rounded-2xl text-xs font-semibold transition-all duration-150 ${
                        isActive
                          ? 'bg-black text-white dark:bg-white dark:text-black shadow-xs'
                          : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                      }`}
                    >
                      {item.icon}
                      <span className="whitespace-nowrap">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>

            {/* Right Section Details with Entry & Exit Animation */}
            <div className={`min-w-0 space-y-4 sm:space-y-6 ${appearanceAnim === 'exit' ? 'animate-linear-exit' : 'animate-module-enter'}`}>
              {appearanceSection === 'theme' ? (
                <>
                  {/* Theme Toggle */}
                  <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
                    <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white mb-1">
                      Appearance Theme
                    </h3>
                    <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mb-3 sm:mb-4">
                      Choose between high-contrast Pure White (#FFFFFF) or Obsidian Dark (#000000)
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => { if (darkMode) onToggleDarkMode(); }}
                        className={`flex items-center gap-2 sm:gap-3 p-3 sm:p-4 rounded-2xl border text-xs font-semibold transition-all ${
                          !darkMode
                            ? 'border-black bg-zinc-100 text-black shadow-sm'
                            : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:border-zinc-300'
                        }`}
                      >
                        <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500 shrink-0" />
                        <div className="text-left">
                          <span className="block font-bold text-xs sm:text-sm">Light Theme</span>
                          <span className="text-[9.5px] sm:text-[10px] text-zinc-400">Pure #FFFFFF</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => { if (!darkMode) onToggleDarkMode(); }}
                        className={`flex items-center gap-2 sm:gap-3 p-3 sm:p-4 rounded-2xl border text-xs font-semibold transition-all ${
                          darkMode
                            ? 'border-white bg-zinc-900 text-white shadow-sm'
                            : 'border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:border-zinc-300'
                        }`}
                      >
                        <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400 shrink-0" />
                        <div className="text-left">
                          <span className="block font-bold text-xs sm:text-sm">Dark Theme</span>
                          <span className="text-[9.5px] sm:text-[10px] text-zinc-400">Pure #000000</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Custom Theme Builder (Under Appearance Theme) */}
                  <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">
                          Custom Theme
                        </h3>
                        <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                          Customize each module, card, border, text, and button element with hex color codes
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            saveCustomTheme(user?.id, DEFAULT_CUSTOM_THEME);
                            setCustomTheme(DEFAULT_CUSTOM_THEME);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-800 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset
                        </button>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={customTheme.enabled}
                          onClick={() => updateCustomTheme({ enabled: !customTheme.enabled })}
                          className="inline-flex items-center gap-2 cursor-pointer"
                        >
                          <span
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-150 ${
                              customTheme.enabled ? 'bg-black dark:bg-white' : 'bg-zinc-300 dark:bg-zinc-700'
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform duration-150 ${
                                customTheme.enabled
                                  ? 'translate-x-4.5 bg-white dark:bg-black'
                                  : 'translate-x-1 bg-white dark:bg-zinc-200'
                              }`}
                            />
                          </span>
                          <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                            {customTheme.enabled ? 'On' : 'Off'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {[
                        { key: 'appBg' as const, label: 'App Background', desc: 'Main page background' },
                        { key: 'moduleBg' as const, label: 'Modules & Sections', desc: 'Headers, sidebars & panels' },
                        { key: 'cardBg' as const, label: 'Cards', desc: 'Task, dashboard & settings cards' },
                        { key: 'borderColor' as const, label: 'Borders & Dividers', desc: 'Card & input outlines' },
                        { key: 'textColor' as const, label: 'Text Elements', desc: 'Headings & body copy' },
                        { key: 'accentColor' as const, label: 'Buttons & Accents', desc: 'Primary buttons & badges' },
                        { key: 'accentTextColor' as const, label: 'Button Text', desc: 'Text inside primary buttons' },
                      ].map((item) => (
                        <div
                          key={item.key}
                          className="p-3 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 space-y-2"
                        >
                          <div>
                            <span className="text-xs font-bold text-black dark:text-white block">{item.label}</span>
                            <span className="text-[10px] text-zinc-400">{item.desc}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={/^#[0-9a-fA-F]{6}$/.test(customTheme[item.key]) ? customTheme[item.key] : '#000000'}
                              onChange={(e) => updateCustomTheme({ [item.key]: e.target.value, enabled: true })}
                              className="w-8 h-8 rounded-lg border border-zinc-200 dark:border-zinc-700 cursor-pointer bg-transparent p-0.5 shrink-0"
                            />
                            <input
                              type="text"
                              value={customTheme[item.key]}
                              onChange={(e) => updateCustomTheme({ [item.key]: e.target.value, enabled: true })}
                              placeholder="#000000"
                              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-black dark:text-white focus:outline-none focus:border-black dark:focus:border-white"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dark Theme Background Color Circles */}
                  <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
                    <div className="flex items-center gap-2 mb-1">
                      <Palette className="w-4 h-4 text-zinc-400" />
                      <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">
                        Dark Theme Background Colors
                      </h3>
                    </div>
                    <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mb-3 sm:mb-4">
                      Color circles for background tinting in Dark Mode
                    </p>

                    <div className="flex flex-wrap items-center gap-3 sm:gap-3.5 mb-1">
                      {darkColorCircles.map((circle) => (
                        <button
                          key={circle.id}
                          type="button"
                          title={circle.name}
                          onClick={() => onSelectDarkBg(circle.id)}
                          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 transition-all active:scale-90 flex items-center justify-center shadow-md ${
                            darkBg === circle.id
                              ? 'border-white ring-2 ring-white/60 scale-110'
                              : 'border-zinc-700/80 hover:scale-105'
                          }`}
                          style={{ backgroundColor: circle.hex }}
                        >
                          {darkBg === circle.id && (
                            <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white stroke-[3]" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Light Theme Background Color Circles */}
                  <div className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
                    <div className="flex items-center gap-2 mb-1">
                      <Palette className="w-4 h-4 text-zinc-400" />
                      <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">
                        Light Theme Background Colors
                      </h3>
                    </div>
                    <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mb-3 sm:mb-4">
                      Color circles for background tinting in Light Mode
                    </p>

                    <div className="flex flex-wrap items-center gap-3 sm:gap-3.5 mb-1">
                      {lightColorCircles.map((circle) => (
                        <button
                          key={circle.id}
                          type="button"
                          title={circle.name}
                          onClick={() => onSelectLightBg(circle.id)}
                          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 transition-all active:scale-90 flex items-center justify-center shadow-sm ${
                            lightBg === circle.id
                              ? 'border-black ring-2 ring-black/40 scale-110'
                              : 'border-zinc-300 hover:scale-105'
                          }`}
                          style={{ backgroundColor: circle.hex }}
                        >
                          {lightBg === circle.id && (
                            <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-black stroke-[3]" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <UserPreferencesSections
                  userId={user?.id}
                  userEmail={user?.email}
                  onlySection={appearanceSection}
                />
              )}
            </div>
          </div>
        )}

        {/* Community Feedback Capsule Footer */}
        <div className="pt-4 sm:pt-6 border-t border-zinc-200/80 dark:border-zinc-800/80 flex flex-col items-center text-center gap-2 pb-6">
          <button
            type="button"
            onClick={onOpenFeedbacks}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-black dark:bg-white text-white dark:text-black text-xs font-semibold shadow-xs hover:opacity-90 active:scale-95 transition-all"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Community Feedbacks & Reviews</span>
          </button>
          <div className="text-[10px] text-zinc-400 font-mono mt-1">
            Daybit v0.2.0 • React 19 • Rust Axum
          </div>
        </div>
      </div>
    </div>
  );
};
