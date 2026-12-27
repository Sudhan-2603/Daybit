export type BuiltInQuickAddFieldId =
  | 'taskName'
  | 'description'
  | 'placeStatus'
  | 'progress'
  | 'dueDateTime'
  | 'betweenAlerts'
  | 'reminderDateTime'
  | 'ringtoneTags'
  | 'attachmentsAssignees';

export type QuickAddFieldId = BuiltInQuickAddFieldId | string;

export interface CustomQuickAddField {
  id: string;
  type: 'text' | 'number';
  label: string;
  placeholder: string;
}

export const DEFAULT_FORM_ORDER: QuickAddFieldId[] = [
  'taskName',
  'description',
  'placeStatus',
  'progress',
  'dueDateTime',
  'betweenAlerts',
  'reminderDateTime',
  'ringtoneTags',
  'attachmentsAssignees',
];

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
    formOrder: QuickAddFieldId[];
    customFields: CustomQuickAddField[];
  };
  productivity: {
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

export const PROJECT_NOTIFICATION_EVENTS = [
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

export const DEFAULT_USER_PREFS: UserPreferencesState = {
  sidebar: {
    inbox: true,
    today: true,
    upcoming: true,
    filters: true,
    reporting: false,
    showOtherApps: true,
    daybitAutomations: true,
    daybitComms: true,
    showTaskCount: true,
  },
  quickAdd: {
    activeActions: ['Project', 'Date', 'Assignee', 'Attachment', 'Reminders', 'Labels'],
    showActionLabels: true,
    showDescription: true,
    formOrder: DEFAULT_FORM_ORDER,
    customFields: [],
  },
  productivity: {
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

export function getUserPrefsStorageKey(userId?: string | null): string {
  return `daybit.user_prefs.${userId || 'default'}`;
}

export function loadUserPrefs(userId?: string | null): UserPreferencesState {
  try {
    const raw = localStorage.getItem(getUserPrefsStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_USER_PREFS,
        ...parsed,
        sidebar: { ...DEFAULT_USER_PREFS.sidebar, ...parsed.sidebar },
        quickAdd: {
          ...DEFAULT_USER_PREFS.quickAdd,
          ...parsed.quickAdd,
          customFields: Array.isArray(parsed.quickAdd?.customFields) ? parsed.quickAdd.customFields : [],
        },
        productivity: { ...DEFAULT_USER_PREFS.productivity, ...parsed.productivity },
        reminders: { ...DEFAULT_USER_PREFS.reminders, ...parsed.reminders },
        notifications: { ...DEFAULT_USER_PREFS.notifications, ...parsed.notifications },
      };
    }
  } catch {}
  return DEFAULT_USER_PREFS;
}

export function saveUserPrefs(userId: string | null | undefined, prefs: UserPreferencesState): void {
  localStorage.setItem(getUserPrefsStorageKey(userId), JSON.stringify(prefs));
  window.dispatchEvent(new CustomEvent('daybit:prefs-updated', { detail: prefs }));
}

export function shouldSkipRemindersToday(userId?: string | null): boolean {
  const prefs = loadUserPrefs(userId);
  if (prefs.productivity.vacationMode) return true;
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayName = dayNames[new Date().getDay()];
  return prefs.productivity.daysOff.includes(todayName);
}
