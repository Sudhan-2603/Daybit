import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { isNativeAndroid, restoreNativeGoogle, signOutNativeGoogle } from './services/nativeGoogleAuth';
import { PartyPopper, Sparkles } from 'lucide-react';
import { Navbar } from './components/Navbar';
import type { MainTab } from './components/TabBar';
import { WorkspaceSidebar } from './components/WorkspaceSidebar';
import { CommandPalette } from './components/CommandPalette';
import { KanbanBoard } from './components/Kanban/KanbanBoard';
import { BoardView } from './components/Views/BoardView';
import { ListView } from './components/Views/ListView';
import { EmptyTasksView } from './components/Views/EmptyTasksView';
import { CalendarView } from './components/Views/CalendarView';
import { DashboardView } from './components/Views/DashboardView';
import { MailView } from './components/Views/MailView';
import { ProfileView } from './components/Views/ProfileView';
import { SettingsView } from './components/Views/SettingsView';
import { MyDayView } from './components/Views/MyDayView';
import { HabitsView } from './components/Views/HabitsView';
import { GoalsView } from './components/Views/GoalsView';
import { NotesView } from './components/Views/NotesView';
import { FocusView } from './components/Views/FocusView';

import { TaskModal } from './components/Modals/TaskModal';
import { ReminderNotificationModal } from './components/Modals/ReminderNotificationModal';
import { CalculatorModal } from './components/Modals/CalculatorModal';
import { TimerModal } from './components/Modals/TimerModal';
import { WhatsAppModal } from './components/Modals/WhatsAppModal';
import { AuthModal } from './components/Modals/AuthModal';
import { InviteModal } from './components/Modals/InviteModal';
import { ProfileModal } from './components/Modals/ProfileModal';
import { SettingsModal } from './components/Modals/SettingsModal';
import type { TasksViewMode } from './components/Modals/SettingsModal';
import { SuccessToast } from './components/Modals/SuccessToast';
import { FeedbackModal } from './components/Modals/FeedbackModal';
import { AIAssistantModal } from './components/Modals/AIAssistantModal';

import type { Task, Place, TaskStatus, User, DashboardStats, CreateTaskDto, UpdateTaskDto } from './types';
import { api } from './services/api';
import { applyCustomTheme, loadCustomTheme } from './services/customTheme';
import { archiveCurrentDeviceSession, recordActiveDeviceSession } from './services/deviceSession';
import { loadUserPrefs, shouldSkipRemindersToday } from './services/userPrefs';
import { wsService } from './services/websocket';
import { getRedirectResult } from 'firebase/auth';
import { firebaseAuth } from './services/firebase';
import {
  loadProductivityData,
  saveProductivityData,
  getTodayKey,
  type ProductivityData,
  type Habit,
  type Goal,
  type NoteItem,
  type FocusSession,
} from './services/productivityStore';

const mergeTasksById = (...groups: (Task[] | undefined | null)[]): Task[] => {
  const unique = new Map<string, Task>();
  groups.forEach((group) => {
    if (Array.isArray(group)) {
      group.forEach((task) => {
        if (task && typeof task === 'object' && typeof task.id === 'string' && !unique.has(task.id)) {
          unique.set(task.id, task);
        }
      });
    }
  });
  return [...unique.values()];
};

export function App() {
  // App & User State
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  // Tab State: My Day, Tasks, Calendar, Habits, Goals, Notes, Focus, Inbox, Analytics, Settings
  const [activeTab, setActiveTab] = useState<MainTab>('my-day');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('daybit.sidebarCollapsed') === 'true');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [prodData, setProdData] = useState<ProductivityData>(() => loadProductivityData(null));
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlace, setSelectedPlace] = useState<Place | 'All'>('All');

  // Modals State
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus | undefined>();
  const [defaultDate, setDefaultDate] = useState<string | undefined>();

  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [reminderTask, setReminderTask] = useState<Task | null>(null);

  const [calcModalOpen, setCalcModalOpen] = useState(false);
  const [timerModalOpen, setTimerModalOpen] = useState(false);
  const [whatsAppModalOpen, setWhatsAppModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteTask, setInviteTask] = useState<Task | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [successToastOpen, setSuccessToastOpen] = useState(false);
  const [celebrationTaskName, setCelebrationTaskName] = useState<string | null>(null);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [sectionTransition, setSectionTransition] = useState<'enter' | 'exit'>('enter');
  const sectionTransitionTimer = useRef<number | null>(null);
  const wsUnsubscribe = useRef<(() => void) | null>(null);
  const [tasksViewMode, setTasksViewMode] = useState<TasksViewMode>(() =>
    (localStorage.getItem('daybit.tasksViewMode') as TasksViewMode) || 'kanban'
  );
  const [darkBg, setDarkBg] = useState(() => localStorage.getItem('daybit.darkBg') || 'pure-black');
  const [lightBg, setLightBg] = useState(() => localStorage.getItem('daybit.lightBg') || 'pure-white');
  const [fontFamily, setFontFamily] = useState(() => localStorage.getItem('daybit.fontFamily') || 'Inter');
  const [language, setLanguage] = useState(() => localStorage.getItem('daybit.language') || 'en');
  const [backgroundAccent, setBackgroundAccent] = useState(() => localStorage.getItem('daybit.backgroundAccent') || 'neutral');
  const [whatsAppEnabled, setWhatsAppEnabled] = useState(() => localStorage.getItem('daybit.whatsapp_enabled') === 'true');

  // Load user-scoped productivity data (Habits, Goals, Notes, Focus Sessions, Task Metadata)
  useEffect(() => {
    setProdData(loadProductivityData(user?.id));
  }, [user?.id]);

  const updateProdData = useCallback(
    (updater: (prev: ProductivityData) => ProductivityData) => {
      setProdData((prev) => {
        const next = updater(prev);
        saveProductivityData(user?.id, next);
        return next;
      });
    },
    [user?.id]
  );

  const toggleHabitDate = useCallback(
    (habitId: string, dateKey: string) => {
      updateProdData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => {
          if (h.id !== habitId) return h;
          const exists = h.completedDates.includes(dateKey);
          return {
            ...h,
            completedDates: exists
              ? h.completedDates.filter((d) => d !== dateKey)
              : [...h.completedDates, dateKey],
          };
        }),
      }));
    },
    [updateProdData]
  );

  // Global Command Palette shortcut (Ctrl+K / Cmd+K)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const fonts: Record<string, string> = {
      Inter: "'Inter', sans-serif",
      Roboto: "'Roboto', sans-serif",
      Outfit: "'Outfit', sans-serif",
      'Plus Jakarta Sans': "'Plus Jakarta Sans', sans-serif",
      'JetBrains Mono': "'JetBrains Mono', monospace",
      Poppins: "'Poppins', sans-serif",
      'Noto Sans Tamil': "'Noto Sans Tamil', sans-serif",
      'Noto Sans Telugu': "'Noto Sans Telugu', sans-serif",
      'Noto Sans Devanagari': "'Noto Sans Devanagari', sans-serif",
    };
    const selectedFont = fonts[fontFamily] || fonts.Inter;
    document.documentElement.style.fontFamily = selectedFont;
    document.body.style.fontFamily = selectedFont;
    document.documentElement.style.setProperty('--app-font', selectedFont);
    document.documentElement.lang = language;
  }, [fontFamily, language]);

  useEffect(() => {
    const darkColorHex: Record<string, string> = {
      'pure-black': '#000000',
      'deep-carbon': '#09090b',
      'slate-midnight': '#0f172a',
      'dark-navy': '#030712',
      'deep-forest': '#051c14',
      'deep-plum': '#180816',
    };
    const lightColorHex: Record<string, string> = {
      'pure-white': '#ffffff',
      'warm-cream': '#fafaf9',
      'soft-mist': '#f8fafc',
      'ice-blue': '#f0f9ff',
      'mint-fresh': '#f0fdf4',
      'rose-whisper': '#fff1f2',
    };
    const activeColor = darkMode ? (darkColorHex[darkBg] || '#000000') : (lightColorHex[lightBg] || '#ffffff');
    document.documentElement.style.backgroundColor = activeColor;
    document.body.style.backgroundColor = activeColor;
  }, [darkMode, darkBg, lightBg]);

  useEffect(() => {
    applyCustomTheme(loadCustomTheme(user?.id));
  }, [user?.id]);
  const accentHex: Record<string, string> = { blue: '#3b82f6', green: '#22c55e', amber: '#f59e0b', rose: '#f43f5e', violet: '#8b5cf6' };
  const accentOverlay = accentHex[backgroundAccent] ? `radial-gradient(ellipse at top right, ${accentHex[backgroundAccent]}20, transparent 55%)` : undefined;

  // Toggle Dark Mode
  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return next;
    });
  };

  const setupWebSocket = useCallback(() => {
    const token = api.getToken();
    if (!token) return;

    wsUnsubscribe.current?.();
    wsService.connect(token);
    wsService.onConnected(() => setWsConnected(true));
    wsService.onDisconnected(() => setWsConnected(false));

    wsUnsubscribe.current = wsService.subscribe((event) => {
      switch (event.type) {
        case 'TaskCreated':
          if (event.payload) {
            setTasks((prev) => mergeTasksById([event.payload], prev));
            refreshDashboard();
          }
          break;

        case 'TaskUpdated':
          if (event.payload) {
            setTasks((prev) =>
              mergeTasksById([event.payload], prev.filter((task) => task.id !== event.payload.id))
            );
            refreshDashboard();
          }
          break;

        case 'TaskDeleted':
          if (event.payload?.id) {
            setTasks((prev) => prev.filter((t) => t.id !== event.payload.id));
            refreshDashboard();
          }
          break;

        case 'TaskReminder': {
          const activeUserId = api.getUser()?.id;
          if (event.payload?.task && !shouldSkipRemindersToday(activeUserId)) {
            setReminderTask(event.payload.task);
            setReminderModalOpen(true);
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(`Daybit reminder: ${event.payload.task.name}`, {
                body: 'Your task reminder is due.',
              });
            }
          }
          break;
        }
      }
    });
  }, []);

  // Load Initial Data
  const initialize = useCallback(async () => {
    setLoading(true);
    try {
      // Complete browser OAuth redirects before checking the backend session.
      if (!isNativeAndroid() && !api.isDesktopApp()) {
        try {
          const redirectRes = await getRedirectResult(firebaseAuth);
          if (redirectRes?.user) {
            const idToken = await redirectRes.user.getIdToken();
            try {
              const res = await api.signInWithFirebase(idToken);
              api.setTokens(res);
              if (res.user) {
                api.setUser(res.user);
              }
            } catch (e) {
              console.warn('Redirect sync error:', e);
            }
          }
        } catch (redirectErr) {
          console.warn('Redirect auth check completed:', redirectErr);
        }
      }

      // Android may recreate the WebView while the native Google account chooser
      // is open. If that happens, the original sign-in promise is gone even
      // though Firebase has saved the native user. Resume the backend session.
      if (!api.getToken() && isNativeAndroid()) {
        try {
          const session = await restoreNativeGoogle();
          if (session.idToken) await api.signInWithFirebase(session.idToken);
        } catch (nativeAuthErr) {
          console.warn('Restoring the native Firebase session failed:', nativeAuthErr);
        }
      }

      const token = api.getToken();
      let currentUser = api.getUser();
      if (!token) {
        api.clearTokens();
        setUser(null);
        setTasks([]);
        setStats(null);
        setAuthModalOpen(false);
        return;
      }

      try {
        const fetchedUser = await api.getMe();
        if (fetchedUser) {
          currentUser = fetchedUser;
          api.setUser(fetchedUser);
        }
      } catch (meErr) {
        console.warn('api.getMe background sync deferred:', meErr);
        if (!currentUser) {
          api.clearTokens();
          setUser(null);
          setTasks([]);
          setStats(null);
          setAuthModalOpen(false);
          return;
        }
      }

      setUser(currentUser);
      if (currentUser?.id) {
        recordActiveDeviceSession(currentUser.id);
      }
      setAuthModalOpen(false);

      try {
        const [tasksRes, statsRes] = await Promise.allSettled([
          api.getTasks(),
          api.getDashboardStats(),
        ]);
        if (tasksRes.status === 'fulfilled') {
          setTasks(mergeTasksById(tasksRes.value));
        } else {
          console.warn('Initial task sync deferred:', tasksRes.reason);
        }
        if (statsRes.status === 'fulfilled') {
          setStats(statsRes.value);
        }
      } catch (loadErr) {
        console.warn('Initial task sync deferred:', loadErr);
      }

      setupWebSocket();
    } catch (err) {
      console.error('Initialization error:', err);
      api.clearTokens();
      setUser(null);
      setTasks([]);
      setStats(null);
      setAuthModalOpen(false);
    } finally {
      setLoading(false);
    }
  }, [setupWebSocket]);

  useEffect(() => {
    initialize();

    return () => {
      wsService.disconnect();
      wsUnsubscribe.current?.();
      wsUnsubscribe.current = null;
      if (sectionTransitionTimer.current !== null) window.clearTimeout(sectionTransitionTimer.current);
    };
  }, [initialize]);

  const changeTabWithTransition = (tab: MainTab) => {
    if (tab === activeTab) return;
    if (sectionTransitionTimer.current !== null) window.clearTimeout(sectionTransitionTimer.current);
    setSectionTransition('exit');
    sectionTransitionTimer.current = window.setTimeout(() => {
      setActiveTab(tab);
      setSectionTransition('enter');
      sectionTransitionTimer.current = null;
    }, 180);
  };

  const refreshDashboard = async () => {
    try {
      const updated = await api.getDashboardStats();
      setStats(updated);
    } catch {
      // Ignored
    }
  };

  // Filtering Logic
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const tagsArray: string[] = Array.isArray(task.tags)
        ? task.tags
        : typeof task.tags === 'string'
        ? (() => {
            try {
              const p = JSON.parse(task.tags);
              return Array.isArray(p) ? p : [task.tags];
            } catch {
              return [task.tags];
            }
          })()
        : [];

      const matchSearch =
        searchQuery === '' ||
        task.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        tagsArray.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchPlace =
        selectedPlace === 'All' || task.place === selectedPlace;

      return matchSearch && matchPlace;
    });
  }, [tasks, searchQuery, selectedPlace]);

  // Handler: Status Update (via Drag and Drop)
  const handleUpdateTaskStatus = async (taskId: string, newStatus: TaskStatus) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      const updated = await api.updateTask(taskId, { status: newStatus });
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? updated : t))
      );
      refreshDashboard();
    } catch (err) {
      console.error('Failed to update task status:', err);
      const fresh = await api.getTasks();
      setTasks(mergeTasksById(fresh));
    }
  };

  // Handler: Save Task
  const handleSaveTask = async (
    taskData: CreateTaskDto | UpdateTaskDto,
    isEdit: boolean,
    taskId?: string
  ) => {
    try {
      if (isEdit && taskId) {
        const updated = await api.updateTask(taskId, taskData as UpdateTaskDto);
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? updated : t))
        );
      } else {
        const created = await api.createTask(taskData as CreateTaskDto);
        setTasks((prev) => mergeTasksById([created], prev));
      }
      if (!isEdit) setSuccessToastOpen(true);
      refreshDashboard();
    } catch (err: any) {
      alert(`Error saving task: ${err.message}`);
    }
  };

  const handleToggleComplete = useCallback((task: Task) => {
    const status: TaskStatus = task.status === 'Complete' ? 'In Progress' : 'Complete';
    const previousStatus = task.status;
    const previousProgress = task.progress_done;
    const progress_done = status === 'Complete' ? (task.progress_total || 4) : 0;
    // Instant 0ms optimistic response
    setTasks((prev) => prev.map((item) => item.id === task.id ? { ...item, status, progress_done } : item));
    if (status === 'Complete' && loadUserPrefs(user?.id).productivity.goalCelebrations) {
      setCelebrationTaskName(task.name);
      window.setTimeout(() => setCelebrationTaskName(null), 2800);
    }
    // Asynchronous background persistence
    api.updateTask(task.id, { status, progress_done }).catch((err) => {
      console.error('Failed to sync task completion:', err);
      setTasks((prev) => prev.map((item) => item.id === task.id ? { ...item, status: previousStatus, progress_done: previousProgress } : item));
    });
  }, [user?.id]);

  const handleRequestNotification = async (task: Task) => {
    if (shouldSkipRemindersToday(user?.id)) {
      alert('Reminders are paused today due to your Days Off or Vacation Mode settings.');
      return;
    }
    if (!('Notification' in window)) {
      alert('Notifications are not supported in this browser.');
      return;
    }
    const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    if (permission === 'granted') {
      new Notification('Daybit notifications enabled', { body: `Reminders for “${task.name}” can now appear here.` });
    } else {
      alert('Notifications are blocked. Enable them in your browser settings to receive task reminders.');
    }
  };

  // Handler: Delete Task
  const handleDeleteTask = async (id: string): Promise<boolean> => {
    if (!window.confirm('Delete this task?')) return false;
    try {
      await api.deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      refreshDashboard();
      return true;
    } catch (err: any) {
      alert(`Error deleting task: ${err.message}`);
      return false;
    }
  };

  // Handler: Reminder Responses (Accept, Remind, Reject)
  const handleReminderAction = async (taskId: string, action: 'accept' | 'remind' | 'reject') => {
    try {
      const updated = await api.respondToReminder(taskId, action);
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? updated : t))
      );
      setReminderModalOpen(false);
      setReminderTask(null);
      refreshDashboard();
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleAuthSuccess = (account: User) => {
    const token = api.getToken();
    setUser(account);
    setAuthModalOpen(false);
    recordActiveDeviceSession(account.id);
    setupWebSocket();
    api.getTasks().then((items) => {
      if (api.getToken() === token) setTasks(mergeTasksById(items));
    }).catch(console.warn);
    api.getDashboardStats().then((dashboard) => {
      if (api.getToken() === token) setStats(dashboard);
    }).catch(console.warn);
  };

  const handleLogout = async () => {
    archiveCurrentDeviceSession(user?.id);
    api.logout();
    setUser(null);
    setTasks([]);
    setStats(null);
    setAuthModalOpen(false);
    await signOutNativeGoogle();
  };

  return (
    <div
      className="min-h-screen text-zinc-900 dark:text-zinc-100 flex flex-col transition-colors duration-250 ease-linear antialiased selection:bg-zinc-200 dark:selection:bg-zinc-800"
      style={{
        backgroundColor: darkMode ? (darkBg === 'pure-black' ? '#000000' : '#18181b') : (lightBg === 'pure-white' ? '#ffffff' : '#f4f4f5'),
        backgroundImage: [accentOverlay, darkMode
          ? darkBg === 'dark-mesh' ? 'linear-gradient(135deg, #18181b, #000000, #27272a)' : undefined
          : lightBg === 'light-mist' ? 'linear-gradient(135deg, #ffffff, #f4f4f5, #e4e4e7)' : undefined].filter(Boolean).join(', ') || undefined,
      }}
    >
      {/* Loading Skeleton Screen (shown before login/workspace resolves) */}
      {loading ? (
        <div className="min-h-screen w-full p-4 sm:p-6 space-y-6 animate-pulse">
          <div className="max-w-[1280px] mx-auto h-12 rounded-full bg-zinc-200/80 dark:bg-zinc-900" />
          <div className="max-w-[1280px] mx-auto flex gap-6 pt-2">
            <div className="hidden md:flex flex-col gap-3 w-12 shrink-0 pt-6">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="w-12 h-12 rounded-full bg-zinc-200/80 dark:bg-zinc-900" />
              ))}
            </div>
            <div className="flex-1 space-y-5">
              <div className="h-8 w-56 rounded-xl bg-zinc-200/80 dark:bg-zinc-900" />
              <div className="h-12 w-full rounded-2xl bg-zinc-200/70 dark:bg-zinc-900" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-24 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900" />
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 h-64 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900" />
                <div className="h-64 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900" />
              </div>
            </div>
          </div>
        </div>
      ) : !user ? (
        <AuthModal
          isOpen={true}
          standalone
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          onClose={() => {}}
          onSuccess={handleAuthSuccess}
        />
      ) : (
        <>
          {/* Frosted Glass Header with Compact Search & Filter */}
          <Navbar
        user={user}
        onOpenNewTask={() => {
          setTaskToEdit(null);
          setDefaultStatus(undefined);
          setDefaultDate(undefined);
          setTaskModalOpen(true);
        }}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        wsConnected={wsConnected}
        onOpenProfile={() => changeTabWithTransition('profile')}
        onOpenSettings={() => changeTabWithTransition('settings')}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedPlace={selectedPlace}
        onPlaceChange={setSelectedPlace}
        searchResults={filteredTasks}
        onSelectSearchResult={(task) => {
          setTaskToEdit(task);
          setTaskModalOpen(true);
          setSearchQuery('');
        }}
      />

      {/* Collapsible Sidebar + Main Workspace Layout */}
      <div className="flex-1 flex w-full min-h-0">
        <WorkspaceSidebar
          activeTab={activeTab}
          onChangeTab={changeTabWithTransition}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => {
            setSidebarCollapsed((prev) => {
              const next = !prev;
              localStorage.setItem('daybit.sidebarCollapsed', String(next));
              return next;
            });
          }}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onOpenAssistant={() => setAssistantOpen(true)}
        />

      {/* Main Workspace Section */}
      <main className={`flex-1 flex flex-col w-full min-w-0 overflow-x-hidden pb-24 md:pb-8 animate-linear-${sectionTransition}`}>
        {loading ? (
          <div className="max-w-[1280px] mx-auto w-full px-4 sm:px-6 py-6 space-y-5 animate-pulse">
            <div className="h-8 w-48 rounded-xl bg-zinc-200/80 dark:bg-zinc-900" />
            <div className="h-12 w-full rounded-2xl bg-zinc-200/70 dark:bg-zinc-900" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900" />
              ))}
            </div>
            <div className="h-64 rounded-2xl bg-zinc-200/70 dark:bg-zinc-900" />
          </div>
        ) : (
          <>
            {/* 0. My Day Dashboard */}
            {activeTab === 'my-day' && (
              <MyDayView
                user={user}
                tasks={tasks}
                habits={prodData.habits}
                focusSessions={prodData.focusSessions}
                taskMeta={prodData.taskMeta}
                onQuickAddTask={(name) => {
                  handleSaveTask(
                    { name, place: 'Personal', status: 'To Do', due_at: getTodayKey() },
                    false
                  );
                }}
                onToggleComplete={handleToggleComplete}
                onEditTask={(task) => {
                  setTaskToEdit(task);
                  setTaskModalOpen(true);
                }}
                onToggleHabitToday={(habitId) => toggleHabitDate(habitId, getTodayKey())}
                onOpenFocus={() => changeTabWithTransition('focus')}
                onOpenHabits={() => changeTabWithTransition('habits')}
                onOpenAssistant={() => setAssistantOpen(true)}
              />
            )}

            {/* 1. Tasks Section (Unified from Kanban/Board/List) */}
            {activeTab === 'tasks' && tasks.length === 0 && (
              <EmptyTasksView onAddTask={() => {
                setTaskToEdit(null);
                setDefaultStatus(undefined);
                setDefaultDate(undefined);
                setTaskModalOpen(true);
              }} />
            )}

            {activeTab === 'tasks' && tasks.length > 0 && tasksViewMode === 'kanban' && (
              <KanbanBoard
                tasks={filteredTasks}
                onUpdateTaskStatus={handleUpdateTaskStatus}
                onAddTask={(status) => {
                  setTaskToEdit(null);
                  setDefaultStatus(status);
                  setDefaultDate(undefined);
                  setTaskModalOpen(true);
                }}
                onEditTask={(task) => {
                  setTaskToEdit(task);
                  setTaskModalOpen(true);
                }}
                onDeleteTask={handleDeleteTask}
                onInviteTask={(task) => {
                  setInviteTask(task);
                  setInviteModalOpen(true);
                }}
                onTriggerReminder={(task) => {
                  setReminderTask(task);
                  setReminderModalOpen(true);
                }}
                onToggleComplete={handleToggleComplete}
                onRequestNotification={handleRequestNotification}
              />
            )}

            {activeTab === 'tasks' && tasks.length > 0 && tasksViewMode === 'board' && (
              <BoardView
                tasks={filteredTasks}
                onEditTask={(task) => { setTaskToEdit(task); setTaskModalOpen(true); }}
                onDeleteTask={handleDeleteTask}
                onInviteTask={(task) => { setInviteTask(task); setInviteModalOpen(true); }}
                onTriggerReminder={(task) => { setReminderTask(task); setReminderModalOpen(true); }}
                onToggleComplete={handleToggleComplete}
                onRequestNotification={handleRequestNotification}
              />
            )}

            {activeTab === 'tasks' && tasks.length > 0 && tasksViewMode === 'list' && (
              <ListView
                tasks={filteredTasks}
                onEditTask={(task) => { setTaskToEdit(task); setTaskModalOpen(true); }}
                onDeleteTask={handleDeleteTask}
                onInviteTask={(task) => { setInviteTask(task); setInviteModalOpen(true); }}
                onTriggerReminder={(task) => { setReminderTask(task); setReminderModalOpen(true); }}
                onToggleComplete={handleToggleComplete}
              />
            )}

            {/* 2. Calendar + Calculator Section */}
            {activeTab === 'calendar' && (
              <CalendarView
                tasks={filteredTasks}
                onSelectTask={(task) => {
                  setTaskToEdit(task);
                  setTaskModalOpen(true);
                }}
                onAddTask={(dateStr) => {
                  setTaskToEdit(null);
                  setDefaultStatus('To Do');
                  setDefaultDate(dateStr);
                  setTaskModalOpen(true);
                }}
                onBackToDashboard={() => changeTabWithTransition('dashboard')}
              />
            )}

            {/* 3. Dashboard / Analytics Section */}
            {activeTab === 'dashboard' && (
              <DashboardView
                stats={stats}
                tasks={tasks}
                user={user}
                onRefresh={refreshDashboard}
                onOpenCalendar={() => changeTabWithTransition('calendar')}
                onOpenCalculator={() => changeTabWithTransition('calendar')}
              />
            )}

            {/* 3a. Habits Tracker */}
            {activeTab === 'habits' && (
              <HabitsView
                habits={prodData.habits}
                onAddHabit={(habit: Habit) =>
                  updateProdData((prev) => ({ ...prev, habits: [habit, ...prev.habits] }))
                }
                onToggleHabitDate={toggleHabitDate}
                onDeleteHabit={(habitId) =>
                  updateProdData((prev) => ({
                    ...prev,
                    habits: prev.habits.filter((h) => h.id !== habitId),
                  }))
                }
              />
            )}

            {/* 3b. Goals Tracker */}
            {activeTab === 'goals' && (
              <GoalsView
                goals={prodData.goals}
                tasks={tasks}
                onAddGoal={(goal: Goal) =>
                  updateProdData((prev) => ({ ...prev, goals: [goal, ...prev.goals] }))
                }
                onUpdateGoal={(goal: Goal) =>
                  updateProdData((prev) => ({
                    ...prev,
                    goals: prev.goals.map((g) => (g.id === goal.id ? goal : g)),
                  }))
                }
                onDeleteGoal={(goalId) =>
                  updateProdData((prev) => ({
                    ...prev,
                    goals: prev.goals.filter((g) => g.id !== goalId),
                  }))
                }
              />
            )}

            {/* 3c. Notes & Journal */}
            {activeTab === 'notes' && (
              <NotesView
                notes={prodData.notes}
                onSaveNote={(note: NoteItem) =>
                  updateProdData((prev) => {
                    const exists = prev.notes.some((n) => n.id === note.id);
                    return {
                      ...prev,
                      notes: exists
                        ? prev.notes.map((n) => (n.id === note.id ? note : n))
                        : [note, ...prev.notes],
                    };
                  })
                }
                onDeleteNote={(noteId) =>
                  updateProdData((prev) => ({
                    ...prev,
                    notes: prev.notes.filter((n) => n.id !== noteId),
                  }))
                }
                onConvertNoteToTask={(title, description) => {
                  handleSaveTask(
                    { name: title.slice(0, 120), description, place: 'Personal', status: 'To Do' },
                    false
                  );
                }}
              />
            )}

            {/* 3d. Focus Mode */}
            {activeTab === 'focus' && (
              <FocusView
                tasks={tasks}
                sessions={prodData.focusSessions}
                onLogSession={(session: FocusSession) =>
                  updateProdData((prev) => ({
                    ...prev,
                    focusSessions: [session, ...prev.focusSessions].slice(0, 100),
                  }))
                }
              />
            )}

            {/* 3b. Mail & Inbox Section */}
            {activeTab === 'mail' && (
              <MailView
                user={user}
                tasks={tasks}
                onSelectTask={(task) => {
                  setTaskToEdit(task);
                  setTaskModalOpen(true);
                }}
                onToggleComplete={handleToggleComplete}
                onBackToDashboard={() => changeTabWithTransition('dashboard')}
                onCreateTaskFromEmail={(subject, snippet) => {
                  handleSaveTask(
                    {
                      name: subject.slice(0, 120),
                      description: snippet,
                      place: 'Work',
                      status: 'To Do',
                    },
                    false
                  );
                }}
              />
            )}

            {/* 4. Profile Screen (Full Dedicated Screen) */}
            {activeTab === 'profile' && (
              <ProfileView
                user={user}
                tasks={tasks}
                wsConnected={wsConnected}
                onOpenSettings={() => changeTabWithTransition('settings')}
                onLogout={handleLogout}
              />
            )}

            {/* 5. Settings Screen (Full Dedicated Screen) */}
            {activeTab === 'settings' && (
              <SettingsView
                user={user}
                darkMode={darkMode}
                onToggleDarkMode={toggleDarkMode}
                tasksViewMode={tasksViewMode}
                onSelectTasksViewMode={(mode) => {
                  setTasksViewMode(mode);
                  localStorage.setItem('daybit.tasksViewMode', mode);
                }}
                darkBg={darkBg}
                onSelectDarkBg={(bg) => {
                  setDarkBg(bg);
                  localStorage.setItem('daybit.darkBg', bg);
                }}
                lightBg={lightBg}
                onSelectLightBg={(bg) => {
                  setLightBg(bg);
                  localStorage.setItem('daybit.lightBg', bg);
                }}
                fontFamily={fontFamily}
                onSelectFontFamily={(font) => { setFontFamily(font); localStorage.setItem('daybit.fontFamily', font); }}
                language={language as any}
                onSelectLanguage={(value) => { setLanguage(value); localStorage.setItem('daybit.language', value); }}
                backgroundAccent={backgroundAccent}
                onSelectBackgroundAccent={(value) => { setBackgroundAccent(value); localStorage.setItem('daybit.backgroundAccent', value); }}
                whatsAppEnabled={whatsAppEnabled}
                onToggleWhatsAppEnabled={(val) => {
                  setWhatsAppEnabled(val);
                  localStorage.setItem('daybit.whatsapp_enabled', String(val));
                }}
                onOpenWhatsApp={() => setWhatsAppModalOpen(true)}
                onOpenFeedbacks={() => setFeedbackModalOpen(true)}
              />
            )}
          </>
        )}
      </main>
      </div>
        </>
      )}

      {/* --- Modals --- */}
      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        taskToEdit={taskToEdit}
        defaultStatus={defaultStatus}
        defaultDate={defaultDate}
        userId={user?.id}
      />

      <ReminderNotificationModal
        isOpen={reminderModalOpen}
        task={reminderTask}
        onAccept={(id) => handleReminderAction(id, 'accept')}
        onRemind={(id) => handleReminderAction(id, 'remind')}
        onReject={(id) => handleReminderAction(id, 'reject')}
        onClose={() => setReminderModalOpen(false)}
      />

      <CalculatorModal
        isOpen={calcModalOpen}
        onClose={() => setCalcModalOpen(false)}
        onBackToDashboard={() => {
          setCalcModalOpen(false);
          changeTabWithTransition('dashboard');
        }}
      />

      <TimerModal
        isOpen={timerModalOpen}
        onClose={() => setTimerModalOpen(false)}
      />

      <WhatsAppModal
        isOpen={whatsAppModalOpen}
        onClose={() => setWhatsAppModalOpen(false)}
        onTaskAdded={async () => {
          const fresh = await api.getTasks();
          setTasks(mergeTasksById(fresh));
          refreshDashboard();
        }}
      />

      {user && authModalOpen && (
        <AuthModal
          isOpen
          onClose={() => setAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
        />
      )}

      <InviteModal
        isOpen={inviteModalOpen}
        task={inviteTask}
        onClose={() => setInviteModalOpen(false)}
      />

      <ProfileModal isOpen={profileModalOpen} onClose={() => setProfileModalOpen(false)} user={user} />
      <SettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        darkMode={darkMode}
        onToggleDarkMode={toggleDarkMode}
        tasksViewMode={tasksViewMode}
        onSelectTasksViewMode={(mode) => { setTasksViewMode(mode); localStorage.setItem('daybit.tasksViewMode', mode); }}
        darkBg={darkBg}
        onSelectDarkBg={(bg) => { setDarkBg(bg); localStorage.setItem('daybit.darkBg', bg); }}
        lightBg={lightBg}
        onSelectLightBg={(bg) => { setLightBg(bg); localStorage.setItem('daybit.lightBg', bg); }}
        onOpenFeedback={() => setFeedbackModalOpen(true)}
      />
      <FeedbackModal isOpen={feedbackModalOpen} onClose={() => setFeedbackModalOpen(false)} />
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onNavigate={changeTabWithTransition}
        onNewTask={() => {
          setTaskToEdit(null);
          setDefaultStatus(undefined);
          setDefaultDate(undefined);
          setTaskModalOpen(true);
        }}
        onToggleDarkMode={toggleDarkMode}
        darkMode={darkMode}
        onOpenAssistant={() => setAssistantOpen(true)}
        tasks={tasks}
        onSelectTask={(task) => {
          setTaskToEdit(task);
          setTaskModalOpen(true);
        }}
      />
      <AIAssistantModal
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        tasks={tasks}
        habits={prodData.habits}
        focusSessions={prodData.focusSessions}
        onApproveCreateTask={(name, description, dueAt) => {
          handleSaveTask(
            { name, description, place: 'Personal', status: 'To Do', due_at: dueAt || getTodayKey() },
            false
          );
        }}
      />
      <SuccessToast
        isOpen={successToastOpen}
        onClose={() => setSuccessToastOpen(false)}
        title="Task saved"
        message="Your task has been added to the workspace"
      />
      {celebrationTaskName && (
        <div className="pointer-events-none fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-6">
          <div className="animate-module-enter rounded-3xl border border-emerald-200/80 dark:border-emerald-800/80 bg-black text-white dark:bg-white dark:text-black px-6 py-4 shadow-2xl flex items-center gap-3">
            <PartyPopper className="w-5 h-5 shrink-0 text-emerald-400 dark:text-emerald-600" />
            <div>
              <p className="text-xs sm:text-sm font-extrabold tracking-tight">Task Completed!</p>
              <p className="text-[11px] opacity-80 truncate max-w-[240px]">{celebrationTaskName}</p>
            </div>
            <Sparkles className="w-5 h-5 shrink-0 text-amber-400 dark:text-amber-600" />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
