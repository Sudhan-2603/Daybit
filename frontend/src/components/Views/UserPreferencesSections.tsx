import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlarmClock,
  Award,
  Bell,
  Calendar,
  CalendarDays,
  Check,
  Inbox,
  LayoutGrid,
  Mail,
  Minus,
  Plus,
  PlusSquare,
  Sidebar as SidebarIcon,
  Smartphone,
  Sparkles,
} from 'lucide-react';

export interface UserPreferencesState {
  sidebar: {
    inbox: boolean;
    today: boolean;
    upcoming: boolean;
    filters: boolean;
    reporting: boolean;
    showOtherApps: boolean;
    daybitAutomations: boolean;
    daybitComms: boolean;
    showTaskCount: boolean;
  };
  quickAdd: {
    activeActions: string[];
    showActionLabels: boolean;
    showDescription: boolean;
  };
  productivity: {
    karmaEnabled: boolean;
    dailyGoal: number;
    weeklyGoal: number;
    goalCelebrations: boolean;
    daysOff: string[];
    vacationMode: boolean;
  };
  reminders: {
    automatic: string;
    desktop: boolean;
    mobile: boolean;
    emails: boolean;
  };
  notifications: {
    desktopAndWeb: boolean;
    projectRows: Record<string, { email: boolean; mobile: boolean }>;
    dailyDigest: boolean;
    whatsNew: boolean;
    tipsAndTricks: boolean;
    newLoginAlert: boolean;
    experimentalist: boolean;
  };
}

const PROJECT_NOTIFICATION_EVENTS = [
  { id: 'comments', label: 'Comments for you' },
  { id: 'assigned', label: 'Tasks assigned to you' },
  { id: 'completed', label: 'Tasks completed', sub: "Only for tasks you've created or assigned" },
  { id: 'uncompleted', label: 'Tasks uncompleted', sub: "Only for tasks you've created or assigned" },
  { id: 'archived', label: 'Project archived' },
  { id: 'invite_accepted', label: 'Project invite accepted' },
  { id: 'invite_declined', label: 'Project invite declined' },
  { id: 'collab_left', label: 'Project collaborator left' },
  { id: 'collab_removed', label: 'Project collaborator removed' },
];

const ALL_QUICK_ACTIONS = ['Project', 'Date', 'Assignee', 'Attachment', 'Priority', 'Reminders', 'Labels', 'Deadline', 'Location'];
const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const DEFAULT_PREFS: UserPreferencesState = {
  sidebar: {
    inbox: true,
    today: true,
    upcoming: true,
    filters: false,
    reporting: false,
    showOtherApps: true,
    daybitAutomations: true,
    daybitComms: true,
    showTaskCount: true,
  },
  quickAdd: {
    activeActions: ['Project', 'Date', 'Assignee'],
    showActionLabels: true,
    showDescription: false,
  },
  productivity: {
    karmaEnabled: true,
    dailyGoal: 5,
    weeklyGoal: 30,
    goalCelebrations: true,
    daysOff: ['Sat', 'Sun'],
    vacationMode: false,
  },
  reminders: {
    automatic: 'At time of task',
    desktop: true,
    mobile: true,
    emails: true,
  },
  notifications: {
    desktopAndWeb: true,
    projectRows: Object.fromEntries(
      PROJECT_NOTIFICATION_EVENTS.map((ev) => [ev.id, { email: true, mobile: true }])
    ),
    dailyDigest: true,
    whatsNew: true,
    tipsAndTricks: true,
    newLoginAlert: true,
    experimentalist: true,
  },
};

const ToggleSwitch: React.FC<{ checked: boolean; onChange: () => void; label?: string }> = ({
  checked,
  onChange,
  label,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onChange}
    className="inline-flex items-center gap-2.5 group"
  >
    <span
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-150 ${
        checked ? 'bg-black dark:bg-white' : 'bg-zinc-300 dark:bg-zinc-700'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform duration-150 ${
          checked
            ? 'translate-x-4.5 bg-white dark:bg-black'
            : 'translate-x-1 bg-white dark:bg-zinc-200'
        }`}
      />
    </span>
    {label && <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{label}</span>}
  </button>
);

const CheckboxPill: React.FC<{ checked: boolean; onChange: () => void }> = ({ checked, onChange }) => (
  <button
    type="button"
    onClick={onChange}
    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
      checked
        ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
        : 'border-zinc-300 dark:border-zinc-600 bg-transparent hover:border-black dark:hover:border-white'
    }`}
  >
    {checked && <Check className="h-3 w-3 stroke-[3]" />}
  </button>
);

export type AppearancePrefSection = 'sidebar' | 'quickAdd' | 'productivity' | 'reminders' | 'notifications';

export const UserPreferencesSections: React.FC<{
  userId?: string | null;
  userEmail?: string | null;
  onlySection?: AppearancePrefSection;
}> = ({
  userId,
  userEmail,
  onlySection,
}) => {
  const storageKey = `daybit.user_prefs.${userId || 'default'}`;
  const [prefs, setPrefs] = useState<UserPreferencesState>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_PREFS,
          ...parsed,
          sidebar: { ...DEFAULT_PREFS.sidebar, ...parsed.sidebar },
          quickAdd: { ...DEFAULT_PREFS.quickAdd, ...parsed.quickAdd },
          productivity: { ...DEFAULT_PREFS.productivity, ...parsed.productivity },
          reminders: { ...DEFAULT_PREFS.reminders, ...parsed.reminders },
          notifications: { ...DEFAULT_PREFS.notifications, ...parsed.notifications },
        };
      }
    } catch {}
    return DEFAULT_PREFS;
  });
  const [testReminderMsg, setTestReminderMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        setPrefs({
          ...DEFAULT_PREFS,
          ...parsed,
          sidebar: { ...DEFAULT_PREFS.sidebar, ...parsed.sidebar },
          quickAdd: { ...DEFAULT_PREFS.quickAdd, ...parsed.quickAdd },
          productivity: { ...DEFAULT_PREFS.productivity, ...parsed.productivity },
          reminders: { ...DEFAULT_PREFS.reminders, ...parsed.reminders },
          notifications: { ...DEFAULT_PREFS.notifications, ...parsed.notifications },
        });
      } else {
        setPrefs(DEFAULT_PREFS);
      }
    } catch {
      setPrefs(DEFAULT_PREFS);
    }
  }, [storageKey]);

  const updatePrefs = (updater: (prev: UserPreferencesState) => UserPreferencesState) => {
    setPrefs((prev) => {
      const next = updater(prev);
      localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  };

  const triggerTestReminder = (channel: 'web' | 'mobile') => {
    if (channel === 'web' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('Get groceries', { body: 'Today 09:00 · Daybit Reminder' });
      } else if (Notification.permission === 'default') {
        Notification.requestPermission();
      }
    }
    setTestReminderMsg(`Test ${channel} reminder sent for ${userEmail || 'your account'}.`);
    window.setTimeout(() => setTestReminderMsg(null), 3000);
  };

  const moreActions = ALL_QUICK_ACTIONS.filter((a) => !prefs.quickAdd.activeActions.includes(a));

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1. SIDEBAR */}
      {(!onlySection || onlySection === 'sidebar') && (
      <div className="animate-module-enter p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-black dark:text-white">
              <SidebarIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">Sidebar</h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Show in sidebar & task counts</p>
            </div>
          </div>
          <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-500">
            {userEmail || 'Account'}
          </span>
        </div>

        <div className="space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Show in sidebar</p>
          {[
            { key: 'inbox', label: 'Inbox', icon: <Inbox className="w-3.5 h-3.5" /> },
            { key: 'today', label: 'Today', icon: <Calendar className="w-3.5 h-3.5" /> },
            { key: 'upcoming', label: 'Upcoming', icon: <CalendarDays className="w-3.5 h-3.5" /> },
            { key: 'filters', label: 'Filters & Labels', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
            { key: 'reporting', label: 'Reporting', icon: <Activity className="w-3.5 h-3.5" /> },
          ].map((item) => {
            const k = item.key as keyof UserPreferencesState['sidebar'];
            return (
              <div key={item.key} className="flex items-center gap-3 text-xs font-medium text-zinc-800 dark:text-zinc-200">
                <CheckboxPill
                  checked={Boolean(prefs.sidebar[k])}
                  onChange={() => updatePrefs((p) => ({ ...p, sidebar: { ...p.sidebar, [k]: !p.sidebar[k] } }))}
                />
                <span className="text-zinc-400">{item.icon}</span>
                <span>{item.label}</span>
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Show other apps</p>
          <ToggleSwitch
            checked={prefs.sidebar.showOtherApps}
            onChange={() => updatePrefs((p) => ({ ...p, sidebar: { ...p.sidebar, showOtherApps: !p.sidebar.showOtherApps } }))}
            label={prefs.sidebar.showOtherApps ? 'On' : 'Off'}
          />
          {prefs.sidebar.showOtherApps && (
            <div className="space-y-2 pl-1">
              <div className="flex items-center gap-2.5 text-xs text-zinc-700 dark:text-zinc-300">
                <CheckboxPill
                  checked={prefs.sidebar.daybitAutomations}
                  onChange={() => updatePrefs((p) => ({ ...p, sidebar: { ...p.sidebar, daybitAutomations: !p.sidebar.daybitAutomations } }))}
                />
                <span>Daybit Automations</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-zinc-700 dark:text-zinc-300">
                <CheckboxPill
                  checked={prefs.sidebar.daybitComms}
                  onChange={() => updatePrefs((p) => ({ ...p, sidebar: { ...p.sidebar, daybitComms: !p.sidebar.daybitComms } }))}
                />
                <span>Daybit Comms</span>
              </div>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Show task count</p>
          <ToggleSwitch
            checked={prefs.sidebar.showTaskCount}
            onChange={() => updatePrefs((p) => ({ ...p, sidebar: { ...p.sidebar, showTaskCount: !p.sidebar.showTaskCount } }))}
            label={prefs.sidebar.showTaskCount ? 'On' : 'Off'}
          />
          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3 space-y-1.5 text-xs max-w-xs">
            <span className="text-[10px] text-zinc-400 block mb-1">Example:</span>
            {[
              { name: 'Personal', count: 2, color: 'text-blue-500' },
              { name: 'Family', count: 8, color: 'text-amber-500' },
              { name: 'Health', count: 1, color: 'text-emerald-500' },
            ].map((row) => (
              <div key={row.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-medium text-zinc-800 dark:text-zinc-200">
                  <span className={`font-bold ${row.color}`}>#</span>
                  {row.name}
                </span>
                {prefs.sidebar.showTaskCount && <span className="text-zinc-400">{row.count}</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* 2. QUICK ADD */}
      {(!onlySection || onlySection === 'quickAdd') && (
      <div className="animate-module-enter p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-black dark:text-white">
            <PlusSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">Quick Add</h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Customize task actions shown while creating tasks</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Show task actions</p>
            {prefs.quickAdd.activeActions.map((action) => (
              <div key={action} className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 text-xs font-medium">
                <span className="text-zinc-800 dark:text-zinc-200">{action}</span>
                {action !== 'Project' && (
                  <button
                    type="button"
                    onClick={() => updatePrefs((p) => ({
                      ...p,
                      quickAdd: { ...p.quickAdd, activeActions: p.quickAdd.activeActions.filter((a) => a !== action) },
                    }))}
                    className="p-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">More actions</p>
            {moreActions.map((action) => (
              <div key={action} className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white/70 dark:bg-zinc-950/50 text-xs font-medium">
                <span className="text-zinc-700 dark:text-zinc-300">{action}</span>
                <button
                  type="button"
                  onClick={() => updatePrefs((p) => ({
                    ...p,
                    quickAdd: { ...p.quickAdd, activeActions: [...p.quickAdd.activeActions, action] },
                  }))}
                  className="p-0.5 rounded-full bg-black text-white dark:bg-white dark:text-black hover:opacity-80"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Customization</p>
          <div className="flex flex-wrap gap-5">
            <ToggleSwitch
              checked={prefs.quickAdd.showActionLabels}
              onChange={() => updatePrefs((p) => ({ ...p, quickAdd: { ...p.quickAdd, showActionLabels: !p.quickAdd.showActionLabels } }))}
              label="Show action labels"
            />
            <ToggleSwitch
              checked={prefs.quickAdd.showDescription}
              onChange={() => updatePrefs((p) => ({ ...p, quickAdd: { ...p.quickAdd, showDescription: !p.quickAdd.showDescription } }))}
              label="Show description"
            />
          </div>
          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3 space-y-2">
            <span className="text-[10px] text-zinc-400 block">Preview: Task name</span>
            {prefs.quickAdd.showDescription && (
              <span className="text-[11px] text-zinc-400 block">Description...</span>
            )}
            <div className="flex flex-wrap gap-1.5">
              {prefs.quickAdd.activeActions.map((act) => (
                <span key={act} className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[11px] font-medium text-zinc-700 dark:text-zinc-200">
                  {prefs.quickAdd.showActionLabels ? act : act.slice(0, 1)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* 3. PRODUCTIVITY */}
      {(!onlySection || onlySection === 'productivity') && (
      <div className="animate-module-enter p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-black dark:text-white">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">Productivity</h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Daybit Karma, task goals, days off & vacation mode</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-black dark:text-white">Daybit Karma</p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Earn points for completing daily and weekly goals</p>
          </div>
          <ToggleSwitch
            checked={prefs.productivity.karmaEnabled}
            onChange={() => updatePrefs((p) => ({ ...p, productivity: { ...p.productivity, karmaEnabled: !p.productivity.karmaEnabled } }))}
            label={prefs.productivity.karmaEnabled ? 'On' : 'Off'}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1">Daily tasks</label>
            <input
              type="number"
              min={1}
              max={50}
              value={prefs.productivity.dailyGoal}
              onChange={(e) => updatePrefs((p) => ({ ...p, productivity: { ...p.productivity, dailyGoal: Math.max(1, Number(e.target.value) || 1) } }))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-black dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1">Weekly tasks</label>
            <input
              type="number"
              min={1}
              max={300}
              value={prefs.productivity.weeklyGoal}
              onChange={(e) => updatePrefs((p) => ({ ...p, productivity: { ...p.productivity, weeklyGoal: Math.max(1, Number(e.target.value) || 1) } }))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-black dark:text-white"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Goal celebrations</span>
          <ToggleSwitch
            checked={prefs.productivity.goalCelebrations}
            onChange={() => updatePrefs((p) => ({ ...p, productivity: { ...p.productivity, goalCelebrations: !p.productivity.goalCelebrations } }))}
            label={prefs.productivity.goalCelebrations ? 'On' : 'Off'}
          />
        </div>

        <div className="pt-2 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Days off</p>
          <div className="flex flex-wrap gap-3">
            {DAYS_OF_WEEK.map((day) => {
              const isOff = prefs.productivity.daysOff.includes(day);
              return (
                <div key={day} className="flex items-center gap-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                  <CheckboxPill
                    checked={isOff}
                    onChange={() => updatePrefs((p) => ({
                      ...p,
                      productivity: {
                        ...p.productivity,
                        daysOff: isOff ? p.productivity.daysOff.filter((d) => d !== day) : [...p.productivity.daysOff, day],
                      },
                    }))}
                  />
                  <span>{day}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
          <div>
            <p className="text-xs font-bold text-black dark:text-white">Vacation mode</p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Keep your streaks and Karma while taking time off</p>
          </div>
          <ToggleSwitch
            checked={prefs.productivity.vacationMode}
            onChange={() => updatePrefs((p) => ({ ...p, productivity: { ...p.productivity, vacationMode: !p.productivity.vacationMode } }))}
            label={prefs.productivity.vacationMode ? 'On' : 'Off'}
          />
        </div>
      </div>
      )}

      {/* 4. REMINDERS */}
      {(!onlySection || onlySection === 'reminders') && (
      <div className="animate-module-enter p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-black dark:text-white">
            <AlarmClock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">Reminders</h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Automatic reminder timing and test alerts</p>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 mb-1.5">Automatic reminders</label>
          <select
            value={prefs.reminders.automatic}
            onChange={(e) => updatePrefs((p) => ({ ...p, reminders: { ...p.reminders, automatic: e.target.value } }))}
            className="w-full sm:w-64 px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-black dark:text-white"
          >
            <option value="At time of task">At time of task</option>
            <option value="10 minutes before">10 minutes before</option>
            <option value="30 minutes before">30 minutes before</option>
            <option value="1 hour before">1 hour before</option>
            <option value="None">None</option>
          </select>
        </div>

        <div className="space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">How would you like to get reminded?</p>
          <div className="flex flex-col gap-2.5">
            <ToggleSwitch
              checked={prefs.reminders.desktop}
              onChange={() => updatePrefs((p) => ({ ...p, reminders: { ...p.reminders, desktop: !p.reminders.desktop } }))}
              label="Desktop notifications"
            />
            <ToggleSwitch
              checked={prefs.reminders.mobile}
              onChange={() => updatePrefs((p) => ({ ...p, reminders: { ...p.reminders, mobile: !p.reminders.mobile } }))}
              label="Mobile notifications"
            />
            <ToggleSwitch
              checked={prefs.reminders.emails}
              onChange={() => updatePrefs((p) => ({ ...p, reminders: { ...p.reminders, emails: !p.reminders.emails } }))}
              label="Emails"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="space-y-2">
            <p className="text-xs font-bold text-black dark:text-white">Send test reminder</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => triggerTestReminder('web')}
                className="px-3.5 py-1.5 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold hover:opacity-90"
              >
                Test web
              </button>
              <button
                type="button"
                onClick={() => triggerTestReminder('mobile')}
                className="px-3.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Test mobile
              </button>
            </div>
            {testReminderMsg && <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">{testReminderMsg}</p>}
          </div>

          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3 flex items-center justify-between text-xs">
            <div>
              <p className="font-bold text-black dark:text-white">Get groceries</p>
              <p className="text-[11px] text-zinc-400">Today 09:00</p>
            </div>
            <span className="text-[10px] text-zinc-400">now</span>
          </div>
        </div>
      </div>
      )}

      {/* 5. NOTIFICATIONS & ACCOUNT UPDATES */}
      {(!onlySection || onlySection === 'notifications') && (
      <div className="animate-module-enter p-4 sm:p-6 rounded-2xl sm:rounded-3xl backdrop-blur-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-black dark:text-white">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-black dark:text-white">Notifications</h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Project notifications, digests & experimental features</p>
            </div>
          </div>
          <ToggleSwitch
            checked={prefs.notifications.desktopAndWeb}
            onChange={() => updatePrefs((p) => ({ ...p, notifications: { ...p.notifications, desktopAndWeb: !p.notifications.desktopAndWeb } }))}
            label="Desktop & web"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200/70 dark:border-zinc-800 text-[11px] text-zinc-400">
                <th className="py-2 font-semibold">Project notifications</th>
                <th className="py-2 px-3 text-center font-semibold"><span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" /> Email</span></th>
                <th className="py-2 px-3 text-center font-semibold"><span className="inline-flex items-center gap-1"><Smartphone className="w-3 h-3" /> Mobile</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {PROJECT_NOTIFICATION_EVENTS.map((ev) => {
                const row = prefs.notifications.projectRows[ev.id] || { email: true, mobile: true };
                return (
                  <tr key={ev.id}>
                    <td className="py-2.5 pr-3">
                      <span className="font-medium text-zinc-800 dark:text-zinc-200 block">{ev.label}</span>
                      {ev.sub && <span className="text-[10px] text-zinc-400">{ev.sub}</span>}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex justify-center">
                        <CheckboxPill
                          checked={row.email}
                          onChange={() => updatePrefs((p) => ({
                            ...p,
                            notifications: {
                              ...p.notifications,
                              projectRows: {
                                ...p.notifications.projectRows,
                                [ev.id]: { ...row, email: !row.email },
                              },
                            },
                          }))}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="flex justify-center">
                        <CheckboxPill
                          checked={row.mobile}
                          onChange={() => updatePrefs((p) => ({
                            ...p,
                            notifications: {
                              ...p.notifications,
                              projectRows: {
                                ...p.notifications.projectRows,
                                [ev.id]: { ...row, mobile: !row.mobile },
                              },
                            },
                          }))}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Account & update emails</p>
          {[
            { key: 'dailyDigest', label: 'Daily digest', desc: 'Personalized productivity stats plus your tasks for today.' },
            { key: 'whatsNew', label: "What's new", desc: 'Exciting features and updates from the Daybit team.' },
            { key: 'tipsAndTricks', label: 'Tips and tricks', desc: 'Insider tips and productivity advice.' },
            { key: 'newLoginAlert', label: 'New login alert', badge: 'RECOMMENDED', desc: 'Get an email notification when a new device logs into your account.' },
            { key: 'experimentalist', label: 'Experimentalist', desc: 'Get early access to new features in Daybit.' },
          ].map((item) => {
            const k = item.key as keyof UserPreferencesState['notifications'];
            return (
              <div key={item.key} className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-black dark:text-white">{item.label}</span>
                    {item.badge && (
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{item.desc}</p>
                </div>
                <ToggleSwitch
                  checked={Boolean(prefs.notifications[k])}
                  onChange={() => updatePrefs((p) => ({
                    ...p,
                    notifications: { ...p.notifications, [k]: !p.notifications[k] },
                  }))}
                />
              </div>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
};
