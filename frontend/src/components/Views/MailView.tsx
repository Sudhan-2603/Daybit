import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  Inbox,
  LayoutGrid,
  LogOut,
  Mail,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  Tag,
  X,
} from 'lucide-react';
import type { Place, Task, User } from '../../types';
import { loadUserPrefs, type UserPreferencesState } from '../../services/userPrefs';
import {
  connectGmail,
  connectGmailWithToken,
  disconnectGmail,
  fetchGmailInbox,
  getStoredGmailSession,
  type GmailMessage,
} from '../../services/gmail';

export type MailSection = 'search' | 'inbox' | 'today' | 'upcoming' | 'filters' | 'completed';

interface MailViewProps {
  user?: User | null;
  tasks: Task[];
  onSelectTask: (task: Task) => void;
  onToggleComplete: (task: Task) => void;
  onBackToDashboard: () => void;
  onCreateTaskFromEmail?: (subject: string, snippet: string) => void;
}

const parseTags = (tags?: string[] | string): string[] => {
  if (Array.isArray(tags)) return tags;
  if (typeof tags === 'string') {
    try {
      const parsed = JSON.parse(tags);
      return Array.isArray(parsed) ? parsed : tags ? [tags] : [];
    } catch {
      return tags ? [tags] : [];
    }
  }
  return [];
};

export const MailView: React.FC<MailViewProps> = ({
  user,
  tasks,
  onSelectTask,
  onToggleComplete,
  onBackToDashboard,
  onCreateTaskFromEmail,
}) => {
  const [activeSection, setActiveSection] = useState<MailSection>('inbox');
  const [searchText, setSearchText] = useState('');
  const [selectedPlace, setSelectedPlace] = useState<Place | 'All'>('All');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sidebarPrefs, setSidebarPrefs] = useState<UserPreferencesState['sidebar']>(() => loadUserPrefs(user?.id).sidebar);

  useEffect(() => {
    setSidebarPrefs(loadUserPrefs(user?.id).sidebar);
    const onPrefsUpdated = () => setSidebarPrefs(loadUserPrefs(user?.id).sidebar);
    window.addEventListener('daybit:prefs-updated', onPrefsUpdated);
    return () => window.removeEventListener('daybit:prefs-updated', onPrefsUpdated);
  }, [user?.id]);

  // Gmail API state
  const storedGmail = getStoredGmailSession();
  const [gmailToken, setGmailToken] = useState<string | null>(storedGmail.accessToken);
  const [gmailEmail, setGmailEmail] = useState<string | null>(storedGmail.email);
  const [gmailMessages, setGmailMessages] = useState<GmailMessage[]>([]);
  const [gmailNextPageToken, setGmailNextPageToken] = useState<string | undefined>(undefined);
  const [selectedGmailMsg, setSelectedGmailMsg] = useState<GmailMessage | null>(null);
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [showTokenInput, setShowTokenInput] = useState(false);
  const [manualToken, setManualToken] = useState('');

  const connectedEmail = gmailEmail || user?.email || 'Not connected';

  const loadGmailMessages = useCallback(async (tokenToUse?: string | null, q?: string, pageToken?: string) => {
    const token = tokenToUse ?? gmailToken;
    if (!token) return;
    setGmailLoading(true);
    setGmailError(null);
    try {
      const page = await fetchGmailInbox(token, 25, q || 'in:inbox', pageToken);
      setGmailMessages((prev) => (pageToken ? [...prev, ...page.messages] : page.messages));
      setGmailNextPageToken(page.nextPageToken);
    } catch (err: any) {
      setGmailError(err?.message || 'Failed to load Gmail messages.');
      if (!getStoredGmailSession().accessToken) {
        setGmailToken(null);
        setGmailEmail(null);
      }
    } finally {
      setGmailLoading(false);
    }
  }, [gmailToken]);

  useEffect(() => {
    if (gmailToken) {
      loadGmailMessages(gmailToken);
    }
  }, [gmailToken, loadGmailMessages]);

  const handleConnectGmail = async () => {
    setGmailLoading(true);
    setGmailError(null);
    try {
      const session = await connectGmail();
      setGmailToken(session.accessToken);
      setGmailEmail(session.email);
      await loadGmailMessages(session.accessToken);
    } catch (err: any) {
      setGmailError(err?.message || 'Could not connect Gmail API.');
      setGmailLoading(false);
    }
  };

  const handleDisconnectGmail = () => {
    disconnectGmail();
    setGmailToken(null);
    setGmailEmail(null);
    setGmailMessages([]);
    setGmailError(null);
  };

  const handleManualTokenConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setGmailLoading(true);
    setGmailError(null);
    try {
      const session = await connectGmailWithToken(manualToken, user?.email);
      setGmailToken(session.accessToken);
      setGmailEmail(session.email);
      setManualToken('');
      setShowTokenInput(false);
      await loadGmailMessages(session.accessToken);
    } catch (err: any) {
      setGmailError(err?.message || 'Could not connect with access token.');
      setGmailLoading(false);
    }
  };

  const todayStart = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }, []);
  const tomorrowStart = todayStart + 86400000;

  const { inboxTasks, todayTasks, upcomingTasks, completedTasks, allTags } = useMemo(() => {
    const inbox: Task[] = [];
    const today: Task[] = [];
    const upcoming: Task[] = [];
    const completed: Task[] = [];
    const tagSet = new Set<string>();

    tasks.forEach((task) => {
      parseTags(task.tags).forEach((t) => tagSet.add(t));

      if (task.status === 'Complete') {
        completed.push(task);
        return;
      }

      inbox.push(task);

      if (task.due_at) {
        const dueTime = new Date(task.due_at).getTime();
        if (!isNaN(dueTime)) {
          if (dueTime >= todayStart && dueTime < tomorrowStart) {
            today.push(task);
          } else if (dueTime >= tomorrowStart) {
            upcoming.push(task);
          }
        }
      }
    });

    upcoming.sort((a, b) => new Date(a.due_at!).getTime() - new Date(b.due_at!).getTime());

    return {
      inboxTasks: inbox,
      todayTasks: today,
      upcomingTasks: upcoming,
      completedTasks: completed,
      allTags: Array.from(tagSet).sort(),
    };
  }, [tasks, todayStart, tomorrowStart]);

  const displayedTasks = useMemo(() => {
    switch (activeSection) {
      case 'search': {
        const q = searchText.trim().toLowerCase();
        if (!q) return tasks;
        return tasks.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            (t.description && t.description.toLowerCase().includes(q)) ||
            parseTags(t.tags).some((tag) => tag.toLowerCase().includes(q))
        );
      }
      case 'inbox':
        return inboxTasks;
      case 'today':
        return todayTasks;
      case 'upcoming':
        return upcomingTasks;
      case 'filters':
        return tasks.filter((t) => {
          const matchPlace = selectedPlace === 'All' || t.place === selectedPlace;
          const matchTag = !selectedTag || parseTags(t.tags).includes(selectedTag);
          return matchPlace && matchTag;
        });
      case 'completed':
        return completedTasks;
    }
  }, [activeSection, searchText, tasks, inboxTasks, todayTasks, upcomingTasks, completedTasks, selectedPlace, selectedTag]);

  const allNavItems: { id: MailSection; label: string; icon: React.ReactNode; count?: number; accent?: boolean; visible: boolean }[] = [
    { id: 'search', label: 'Search', icon: <Search className="w-4 h-4" />, visible: true },
    { id: 'inbox', label: 'Inbox', icon: <Inbox className="w-4 h-4" />, count: inboxTasks.length, visible: sidebarPrefs.inbox },
    { id: 'today', label: 'Today', icon: <Calendar className="w-4 h-4" />, count: todayTasks.length, accent: true, visible: sidebarPrefs.today },
    { id: 'upcoming', label: 'Upcoming', icon: <CalendarDays className="w-4 h-4" />, count: upcomingTasks.length, visible: sidebarPrefs.upcoming },
    { id: 'filters', label: 'Filters & Labels', icon: <LayoutGrid className="w-4 h-4" />, visible: sidebarPrefs.filters },
    { id: 'completed', label: 'Completed', icon: <CheckCircle2 className="w-4 h-4" />, count: completedTasks.length, visible: true },
  ];
  const navItems = allNavItems.filter((item) => item.visible);

  const activeTitle = navItems.find((n) => n.id === activeSection)?.label || 'Inbox';

  return (
    <section className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6">
      {/* Top Header with Back to Dashboard & Connected Mail Address */}
      <div
        style={{ animationDelay: '0ms' }}
        className="animate-module-enter mb-5 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-zinc-200/80 bg-white/75 p-4 shadow-xs backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/60"
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-white dark:bg-white dark:text-black">
            <Mail className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-bold text-black dark:text-white truncate">All Inbox</h2>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 truncate flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-black dark:bg-white shrink-0" />
              <span className="truncate">{connectedEmail}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {gmailToken ? (
            <>
              <button
                type="button"
                onClick={() => loadGmailMessages()}
                disabled={gmailLoading}
                title="Sync Gmail Inbox"
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${gmailLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sync Gmail</span>
              </button>
              <button
                type="button"
                onClick={handleDisconnectGmail}
                title="Disconnect Gmail"
                className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-black dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleConnectGmail}
              disabled={gmailLoading}
              className="inline-flex items-center gap-1.5 rounded-full bg-black px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-black"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{gmailLoading ? 'Connecting...' : 'Connect Gmail'}</span>
            </button>
          )}
          <span className="rounded-full bg-black px-3 py-1 text-[11px] font-semibold text-white dark:bg-white dark:text-black">
            {displayedTasks.length + (activeSection === 'inbox' ? gmailMessages.length : 0)}{' '}
            {displayedTasks.length + (activeSection === 'inbox' ? gmailMessages.length : 0) === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>

      {/* Main Split: Left Sidebar (Search, Inbox, Today, Upcoming, Filters & Labels, Completed) + Right Content */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr] items-start">
        {/* Left Sidebar (Icon-only on mobile, full labels on desktop) */}
        <aside
          style={{ animationDelay: '65ms' }}
          className="animate-module-enter rounded-3xl border border-zinc-200/80 bg-white/75 p-2 sm:p-2.5 shadow-sm backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/65"
        >
          <nav className="grid grid-cols-6 lg:grid-cols-1 gap-1">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => setActiveSection(item.id)}
                  className={`flex items-center justify-center lg:justify-between gap-2 rounded-2xl p-2.5 lg:px-3 lg:py-2.5 text-left text-xs sm:text-[13px] font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-black text-white dark:bg-white dark:text-black font-semibold shadow-xs'
                      : 'text-zinc-700 hover:bg-zinc-100/80 dark:text-zinc-300 dark:hover:bg-zinc-900/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={isActive ? 'text-white dark:text-black' : 'text-zinc-500 dark:text-zinc-400'}>
                      {item.icon}
                    </span>
                    <span className="hidden lg:inline truncate">{item.label}</span>
                  </span>
                  {sidebarPrefs.showTaskCount && typeof item.count === 'number' && item.count > 0 && (
                    <span
                      className={`hidden lg:inline-flex text-[11px] font-semibold px-1.5 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-white/20 text-white dark:bg-black/15 dark:text-black'
                          : item.accent
                          ? 'text-black dark:text-white font-bold'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Feed Panel */}
        <div
          style={{ animationDelay: '130ms' }}
          className="animate-module-enter rounded-3xl border border-zinc-200/80 bg-white/75 p-4 sm:p-6 shadow-sm backdrop-blur-xl dark:border-zinc-800/80 dark:bg-zinc-950/65 min-h-[420px]"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3 dark:border-zinc-800/80">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">{activeTitle}</h3>

            {activeSection === 'search' && (
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search tasks, notes, tags..."
                  className="w-full rounded-full border border-zinc-200 bg-zinc-50 py-1.5 pl-9 pr-3 text-xs text-black placeholder:text-zinc-400 focus:border-black focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
                />
              </div>
            )}
          </div>

          {/* Filters & Labels Controls */}
          {activeSection === 'filters' && (
            <div className="mb-4 space-y-3 rounded-2xl border border-zinc-200/70 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Place:</span>
                {(['All', 'Work', 'College', 'Personal'] as const).map((place) => (
                  <button
                    key={place}
                    type="button"
                    onClick={() => setSelectedPlace(place)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                      selectedPlace === place
                        ? 'bg-black text-white dark:bg-white dark:text-black'
                        : 'bg-white text-zinc-600 hover:bg-zinc-200/70 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {place}
                  </button>
                ))}
              </div>
              {allTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    <Tag className="h-3 w-3" /> Labels:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedTag(null)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      selectedTag === null
                        ? 'bg-black text-white dark:bg-white dark:text-black'
                        : 'bg-white text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    All Labels
                  </button>
                  {allTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        selectedTag === tag
                          ? 'bg-black text-white dark:bg-white dark:text-black'
                          : 'bg-white text-zinc-600 hover:bg-zinc-200/70 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Gmail API Inbox Section (Shown inside Inbox) */}
          {activeSection === 'inbox' && (
            <div className="mb-5">
              {!gmailToken ? (
                <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black text-white dark:bg-white dark:text-black">
                        <Mail className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-black dark:text-white">
                          Connect Gmail API
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Read your live Gmail inbox messages inside Daybit and turn emails into tasks.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowTokenInput((prev) => !prev)}
                        className="rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        {showTokenInput ? 'Hide Token' : 'Use OAuth Token'}
                      </button>
                      <button
                        type="button"
                        onClick={handleConnectGmail}
                        disabled={gmailLoading}
                        className="rounded-full bg-black px-4 py-2 text-xs font-semibold text-white transition-all hover:opacity-90 active:scale-95 disabled:opacity-50 dark:bg-white dark:text-black"
                      >
                        {gmailLoading ? 'Connecting...' : 'Connect Gmail'}
                      </button>
                    </div>
                  </div>

                  {gmailError && (
                    <div className="rounded-xl border border-zinc-300 bg-white p-3 text-xs text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
                      {gmailError}
                    </div>
                  )}

                  {showTokenInput && (
                    <form onSubmit={handleManualTokenConnect} className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="password"
                        value={manualToken}
                        onChange={(e) => setManualToken(e.target.value)}
                        placeholder="Paste Gmail OAuth 2.0 Access Token (ya29....)"
                        className="flex-1 rounded-full border border-zinc-200 bg-white px-4 py-2 text-xs text-black placeholder:text-zinc-400 focus:border-black focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-white dark:focus:border-white"
                      />
                      <button
                        type="submit"
                        disabled={gmailLoading || !manualToken.trim()}
                        className="rounded-full bg-black px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-black"
                      >
                        Connect Token
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Gmail Inbox · {gmailEmail}
                    </span>
                    <span className="text-[11px] font-medium text-zinc-400">
                      {gmailMessages.length} emails
                    </span>
                  </div>

                  {gmailError && (
                    <div className="rounded-2xl border border-zinc-300 bg-zinc-100 p-3 text-xs text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                      {gmailError}
                    </div>
                  )}

                  {gmailLoading && gmailMessages.length === 0 ? (
                    <div className="py-6 text-center text-xs text-zinc-400">Loading Gmail inbox...</div>
                  ) : (
                    gmailMessages.map((msg) => (
                      <div
                        key={msg.id}
                        onClick={() => setSelectedGmailMsg(msg)}
                        className="cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-zinc-200/80 bg-white/90 p-3.5 transition-all hover:border-black dark:border-zinc-800/80 dark:bg-zinc-900/60 dark:hover:border-white"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            {msg.unread && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-black dark:bg-white" />
                            )}
                            <p className="truncate text-xs sm:text-sm font-bold text-black dark:text-white">
                              {msg.subject}
                            </p>
                            {msg.attachments.length > 0 && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                                <Paperclip className="h-2.5 w-2.5" />
                                {msg.attachments.length}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                            {msg.from}
                          </p>
                          {msg.snippet && (
                            <p className="mt-1 line-clamp-1 text-[11px] text-zinc-400 dark:text-zinc-500">
                              {msg.snippet}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-[10px] font-medium text-zinc-400">
                            {msg.date ? new Date(msg.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : ''}
                          </span>
                          {onCreateTaskFromEmail && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onCreateTaskFromEmail(msg.subject, `From: ${msg.from}\n\n${msg.body || msg.snippet}`);
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-black px-2.5 py-1 text-[10px] font-semibold text-white transition hover:opacity-85 dark:bg-white dark:text-black"
                            >
                              <Plus className="h-3 w-3" />
                              Task
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}

                  {gmailNextPageToken && (
                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        disabled={gmailLoading}
                        onClick={() => loadGmailMessages(gmailToken, 'in:inbox', gmailNextPageToken)}
                        className="rounded-full border border-zinc-200 bg-white px-4 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        {gmailLoading ? 'Loading...' : 'Load More Emails'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Task List */}
          <div className="space-y-2">
            {displayedTasks.map((task, idx) => {
              const isDone = task.status === 'Complete';
              const taskTags = parseTags(task.tags);
              return (
                <div
                  key={task.id}
                  style={{ animationDelay: `${idx * 30}ms` }}
                  onClick={() => onSelectTask(task)}
                  className="animate-card-enter flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-zinc-200/70 bg-white/80 p-3.5 transition-all hover:border-zinc-300 hover:shadow-xs dark:border-zinc-800/80 dark:bg-zinc-900/50 dark:hover:border-zinc-700"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleComplete(task);
                      }}
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isDone
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-zinc-300 hover:border-black dark:border-zinc-600 dark:hover:border-white'
                      }`}
                    >
                      {isDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-xs sm:text-sm font-semibold truncate ${
                          isDone ? 'line-through text-zinc-400' : 'text-zinc-900 dark:text-white'
                        }`}
                      >
                        {task.name}
                      </p>
                      {task.description && (
                        <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-1">
                          {task.description}
                        </p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          {task.place}
                        </span>
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
                          {task.status}
                        </span>
                        {taskTags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="text-[11px] font-medium text-zinc-400">
                      {task.due_at
                        ? new Date(task.due_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
                        : 'No due date'}
                    </span>
                  </div>
                </div>
              );
            })}

            {displayedTasks.length === 0 && (
              <div className="rounded-2xl border border-dashed border-zinc-200 py-12 text-center text-xs text-zinc-400 dark:border-zinc-800">
                No tasks in {activeTitle}.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full Email Detail Modal */}
      {selectedGmailMsg && (
        <div
          onClick={() => setSelectedGmailMsg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md animate-linear-enter"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-module-enter flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-zinc-200/80 bg-white/95 shadow-2xl backdrop-blur-2xl dark:border-zinc-800 dark:bg-zinc-950/95"
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-200/70 px-6 py-4 dark:border-zinc-800">
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-bold text-black dark:text-white">
                  {selectedGmailMsg.subject}
                </h3>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  From: <span className="font-semibold text-zinc-800 dark:text-zinc-200">{selectedGmailMsg.from}</span>
                </p>
                {selectedGmailMsg.to && (
                  <p className="text-[11px] text-zinc-400">To: {selectedGmailMsg.to}</p>
                )}
                {selectedGmailMsg.date && (
                  <p className="text-[11px] text-zinc-400">{selectedGmailMsg.date}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedGmailMsg(null)}
                className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-black dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                {selectedGmailMsg.body || selectedGmailMsg.snippet}
              </pre>

              {selectedGmailMsg.attachments.length > 0 && (
                <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    Attachments ({selectedGmailMsg.attachments.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedGmailMsg.attachments.map((att, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                      >
                        <Paperclip className="h-3 w-3" />
                        {att.filename}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-zinc-200/70 px-6 py-3.5 dark:border-zinc-800">
              {onCreateTaskFromEmail && (
                <button
                  type="button"
                  onClick={() => {
                    onCreateTaskFromEmail(
                      selectedGmailMsg.subject,
                      `From: ${selectedGmailMsg.from}\n\n${selectedGmailMsg.body || selectedGmailMsg.snippet}`
                    );
                    setSelectedGmailMsg(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 dark:bg-white dark:text-black"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Convert to Task
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedGmailMsg(null)}
                className="rounded-full border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
