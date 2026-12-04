import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Smartphone,
  Monitor,
  Laptop,
  Settings,
  LogOut,
  Wifi,
  Link2,
  ExternalLink,
  Plus,
  Trash2,
  Check,
  Clock,
  Terminal,
} from 'lucide-react';
import type { User, Task } from '../../types';
import {
  clearPreviousSessions,
  getOrCreateDeviceId,
  recordActiveDeviceSession,
  revokeDeviceSession,
  type DeviceCategory,
  type DeviceSessionRecord,
} from '../../services/deviceSession';

interface ProfileViewProps {
  user: User | null;
  tasks: Task[];
  wsConnected: boolean;
  onOpenSettings: () => void;
  onLogout: () => void;
}

interface CustomConnection {
  id: string;
  label: string;
  url: string;
}

interface ProfileConnections {
  github: string;
  unity: string;
  figma: string;
  custom: CustomConnection[];
}

const DEFAULT_CONNECTIONS: ProfileConnections = {
  github: '',
  unity: '',
  figma: '',
  custom: [],
};

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  tasks,
  wsConnected,
  onOpenSettings,
  onLogout,
}) => {
  const currentDeviceId = getOrCreateDeviceId();
  const [sessionState, setSessionState] = useState<{
    activeDevices: DeviceSessionRecord[];
    previousSessions: DeviceSessionRecord[];
  }>(() => recordActiveDeviceSession(user?.id));

  useEffect(() => {
    setSessionState(recordActiveDeviceSession(user?.id));
  }, [user?.id]);

  const getDeviceIcon = (category: DeviceCategory) => {
    switch (category) {
      case 'Mobile':
        return <Smartphone className="w-5 h-5" />;
      case 'Linux':
        return <Terminal className="w-5 h-5" />;
      case 'macOS':
        return <Laptop className="w-5 h-5" />;
      case 'Windows':
      default:
        return <Monitor className="w-5 h-5" />;
    }
  };

  const handleRevokeDevice = (sessionId: string) => {
    setSessionState(revokeDeviceSession(user?.id, sessionId));
  };

  const handleClearPrevious = () => {
    const empty = clearPreviousSessions(user?.id);
    setSessionState((prev) => ({ ...prev, previousSessions: empty }));
  };

  const completedCount = tasks.filter((t) => t.status === 'Complete').length;

  const storageKey = `daybit.connections.${user?.id || 'default'}`;
  const [connections, setConnections] = useState<ProfileConnections>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? { ...DEFAULT_CONNECTIONS, ...JSON.parse(saved) } : DEFAULT_CONNECTIONS;
    } catch {
      return DEFAULT_CONNECTIONS;
    }
  });
  const [customLabel, setCustomLabel] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setConnections(saved ? { ...DEFAULT_CONNECTIONS, ...JSON.parse(saved) } : DEFAULT_CONNECTIONS);
    } catch {
      setConnections(DEFAULT_CONNECTIONS);
    }
  }, [storageKey]);

  const persistConnections = (next: ProfileConnections) => {
    setConnections(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const label = customLabel.trim();
    const url = customUrl.trim();
    if (!label || !url) return;
    const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    const next: ProfileConnections = {
      ...connections,
      custom: [
        ...connections.custom,
        { id: Date.now().toString(36), label, url: normalizedUrl },
      ],
    };
    persistConnections(next);
    setCustomLabel('');
    setCustomUrl('');
  };

  const handleRemoveCustom = (id: string) => {
    persistConnections({
      ...connections,
      custom: connections.custom.filter((c) => c.id !== id),
    });
  };

  const formatHref = (raw: string) => (/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6">
      {/* Page Header */}
      <div style={{ animationDelay: '0ms' }} className="animate-module-enter flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-black dark:text-white">
            My Profile
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-2 px-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/70 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-all duration-150"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Workspace Settings</span>
          </button>

          <button
            onClick={onLogout}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-semibold text-rose-600 dark:text-rose-400 transition-all duration-150"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: User Card, Workspace Summary & Connections */}
        <div className="space-y-6">
          {/* Main User Card */}
          <div style={{ animationDelay: '50ms' }} className="animate-module-enter p-6 rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
            <div className="flex items-center gap-4 mb-5">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-2 border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 shadow-md flex items-center justify-center text-xl font-bold text-zinc-800 dark:text-white">
                  {(user?.email.charAt(0) || 'D').toUpperCase()}
                </div>
                <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-black" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-black dark:text-white">
                  {user?.email ? user.email.split('@')[0] : 'User'}
                </h2>
                <p className="text-xs text-zinc-400 font-mono">
                  {user?.email || 'demo@daybit.app'}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-zinc-800/80 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Security Encryption</span>
                <span className="font-semibold text-black dark:text-white flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Argon2 Hash</span>
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Token Authorization</span>
                <span className="font-semibold text-black dark:text-white">Pure-Rust HS256 JWT</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Live Sync Engine</span>
                <span className={`font-semibold flex items-center gap-1 ${wsConnected ? 'text-emerald-500' : 'text-amber-500'}`}>
                  <Wifi className="w-3.5 h-3.5" />
                  <span>{wsConnected ? 'WebSocket Connected' : 'Realtime Standby'}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div style={{ animationDelay: '100ms' }} className="animate-module-enter p-6 rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-4">
              Workspace Summary
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-zinc-800/70">
                <span className="text-[10px] text-zinc-400 font-semibold block mb-0.5">Total Tasks</span>
                <span className="text-2xl font-black text-black dark:text-white">{tasks.length}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-zinc-800/70">
                <span className="text-[10px] text-zinc-400 font-semibold block mb-0.5">Completed</span>
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{completedCount}</span>
              </div>
            </div>
          </div>

          {/* Connections Section (Under Workspace Summary) */}
          <div style={{ animationDelay: '150ms' }} className="animate-module-enter p-6 rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Connections
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Link your account to external platforms
                </p>
              </div>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 rounded-full bg-black text-white dark:bg-white dark:text-black px-2.5 py-0.5 text-[10px] font-semibold">
                  <Check className="w-3 h-3" />
                  Saved
                </span>
              )}
            </div>

            <div className="space-y-3">
              {/* GitHub Link */}
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55 0-.27-.01-1.18-.02-2.14-3.2.69-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                  </svg>
                  <span>GitHub Link</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="url"
                    value={connections.github}
                    onChange={(e) => persistConnections({ ...connections, github: e.target.value })}
                    placeholder="https://github.com/username"
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-black dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-black dark:focus:border-white"
                  />
                  {connections.github.trim() && (
                    <a
                      href={formatHref(connections.github)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open GitHub link"
                      className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Unity Link */}
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                    <path d="m12 1.5 9 5.2v10.6l-9 5.2-9-5.2V6.7l9-5.2Zm0 2.3L5.6 7.5 12 11.2l6.4-3.7L12 3.8Zm-7 5.4v7l6 3.5v-7L5 9.2Zm14 0-6 3.5v7l6-3.5v-7Z" />
                  </svg>
                  <span>Unity Link</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="url"
                    value={connections.unity}
                    onChange={(e) => persistConnections({ ...connections, unity: e.target.value })}
                    placeholder="https://play.unity.com/u/username"
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-black dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-black dark:focus:border-white"
                  />
                  {connections.unity.trim() && (
                    <a
                      href={formatHref(connections.unity)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open Unity link"
                      className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Figma Link */}
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-none stroke-current stroke-2" aria-hidden="true">
                    <path d="M9 3h3v6H9a3 3 0 0 1 0-6Zm3 0h3a3 3 0 0 1 0 6h-3V3Zm0 6h3a3 3 0 1 1 0 6h-3V9ZM9 9h3v6H9a3 3 0 0 1 0-6Zm0 6h3v3a3 3 0 1 1-3-3Z" />
                  </svg>
                  <span>Figma Link</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="url"
                    value={connections.figma}
                    onChange={(e) => persistConnections({ ...connections, figma: e.target.value })}
                    placeholder="https://www.figma.com/@username"
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-black dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-black dark:focus:border-white"
                  />
                  {connections.figma.trim() && (
                    <a
                      href={formatHref(connections.figma)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open Figma link"
                      className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Custom Links */}
              <div className="pt-3 mt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Custom Links</span>
                </label>

                <form onSubmit={handleAddCustom} className="space-y-2">
                  <input
                    type="text"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder="Platform name (e.g., Portfolio, Notion, Dribbble)"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-black dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-black dark:focus:border-white"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      placeholder="https://your-platform-link.com"
                      className="flex-1 px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-black dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-black dark:focus:border-white"
                    />
                    <button
                      type="submit"
                      disabled={!customLabel.trim() || !customUrl.trim()}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold hover:opacity-90 disabled:opacity-40 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </form>

                {connections.custom.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {connections.custom.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-black dark:text-white block truncate">
                            {item.label}
                          </span>
                          <span className="text-[10px] text-zinc-400 block truncate">
                            {item.url}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-zinc-500 hover:text-black dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleRemoveCustom(item.id)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right 2 Columns: Connected Devices & Previous Sessions */}
        <div className="lg:col-span-2 space-y-6">
          <div style={{ animationDelay: '120ms' }} className="animate-module-enter p-6 rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-bold text-black dark:text-white">
                  Connected Devices & Sessions
                </h3>
                <p className="text-xs text-zinc-400">
                  Real connected devices across Windows, Linux, and Mobile
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                {sessionState.activeDevices.length} Active {sessionState.activeDevices.length === 1 ? 'Device' : 'Devices'}
              </span>
            </div>

            <div className="space-y-3.5">
              {sessionState.activeDevices.map((device) => {
                const isCurrent = device.id === currentDeviceId;
                return (
                  <div
                    key={device.id}
                    className={`p-4 rounded-2xl border transition-all duration-150 ${
                      isCurrent
                        ? 'border-black dark:border-white bg-zinc-50/90 dark:bg-zinc-900/80 shadow-sm'
                        : 'border-zinc-200/80 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isCurrent
                            ? 'bg-black text-white dark:bg-white dark:text-black'
                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                        }`}>
                          {getDeviceIcon(device.category)}
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-bold text-black dark:text-white">
                              {device.name}
                            </h4>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                              {device.category}
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                                Current Device
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {device.platform}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 text-xs pt-2 sm:pt-0 border-t sm:border-0 border-zinc-100 dark:border-zinc-800">
                        <div className="text-right">
                          <span className={`block text-xs font-semibold ${
                            isCurrent ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-500 dark:text-zinc-400'
                          }`}>
                            {isCurrent ? 'Active now' : new Date(device.lastActiveAt).toLocaleString()}
                          </span>
                          <span className="text-[10px] text-zinc-400 font-mono">
                            {device.client}
                          </span>
                        </div>

                        {!isCurrent && (
                          <button
                            type="button"
                            onClick={() => handleRevokeDevice(device.id)}
                            className="px-3 py-1 rounded-full text-[11px] font-semibold border border-zinc-200 dark:border-zinc-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 transition-colors"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Previous Sessions Section (Under Connected Devices) */}
          <div style={{ animationDelay: '180ms' }} className="animate-module-enter p-6 rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-bold text-black dark:text-white">
                  Previous Sessions
                </h3>
                <p className="text-xs text-zinc-400">
                  Previously connected devices and signed-out sessions
                </p>
              </div>
              {sessionState.previousSessions.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearPrevious}
                  className="text-[11px] font-semibold px-3 py-1 rounded-full border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  Clear History
                </button>
              )}
            </div>

            {sessionState.previousSessions.length > 0 ? (
              <div className="space-y-3">
                {sessionState.previousSessions.map((prev, idx) => (
                  <div
                    key={`${prev.id}-${prev.endedAt || idx}`}
                    className="p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 flex items-center justify-center shrink-0">
                        {getDeviceIcon(prev.category)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-black dark:text-white">
                            {prev.name}
                          </h4>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                            {prev.category}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {prev.platform}
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right text-xs text-zinc-400 flex items-center sm:block gap-2">
                      <span className="inline-flex items-center gap-1 font-medium text-zinc-500 dark:text-zinc-400">
                        <Clock className="w-3 h-3" />
                        {prev.endedAt
                          ? new Date(prev.endedAt).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : new Date(prev.lastActiveAt).toLocaleString()}
                      </span>
                      <span className="block text-[10px] text-zinc-400">Ended session</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 py-8 text-center text-xs text-zinc-400">
                No previous sessions recorded yet. Signing out or revoking a device will appear here.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
