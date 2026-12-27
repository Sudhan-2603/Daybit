export type TaskPriority = 'Urgent' | 'High' | 'Medium' | 'Low';
export type RecurrenceRule = 'none' | 'daily' | 'weekly' | 'monthly';

export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskMeta {
  priority: TaskPriority;
  recurrence: RecurrenceRule;
  estimatedMinutes: number;
  subtasks: SubtaskItem[];
  dependsOnTaskId?: string | null;
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: string;
  schedule: 'daily' | 'weekly';
  targetPerWeek: number;
  reminderTime?: string;
  completedDates: string[]; // YYYY-MM-DD
  createdAt: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: 'Quick' | 'Work' | 'Personal' | 'Journal';
  pinned: boolean;
  journalDate?: string; // YYYY-MM-DD for journal entries
  updatedAt: string;
  createdAt: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  timeframe: 'daily' | 'weekly' | 'monthly' | 'yearly';
  deadline?: string;
  milestones: GoalMilestone[];
  linkedTaskIds: string[];
  completed: boolean;
  createdAt: string;
}

export interface FocusSession {
  id: string;
  taskId?: string | null;
  taskName?: string | null;
  mode: 'focus' | 'short-break' | 'long-break' | 'stopwatch';
  durationMinutes: number;
  completedAt: string;
}

export interface ProductivityData {
  habits: Habit[];
  notes: NoteItem[];
  goals: Goal[];
  focusSessions: FocusSession[];
  taskMeta: Record<string, TaskMeta>;
}

const getStorageKey = (userId?: string | null) =>
  `daybit.productivity.v1.${userId || 'guest'}`;

export const getTodayKey = (date = new Date()): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const getDateOffsetKey = (offsetDays: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return getTodayKey(d);
};

export const createEmptyData = (): ProductivityData => ({
  habits: [],
  notes: [],
  goals: [],
  focusSessions: [],
  taskMeta: {},
});

export const loadProductivityData = (userId?: string | null): ProductivityData => {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return createEmptyData();
    const parsed = JSON.parse(raw) as Partial<ProductivityData>;
    return {
      habits: Array.isArray(parsed.habits) ? parsed.habits : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      focusSessions: Array.isArray(parsed.focusSessions) ? parsed.focusSessions : [],
      taskMeta: parsed.taskMeta && typeof parsed.taskMeta === 'object' ? parsed.taskMeta : {},
    };
  } catch {
    return createEmptyData();
  }
};

export const saveProductivityData = (userId: string | null | undefined, data: ProductivityData) => {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(data));
  } catch (err) {
    console.warn('Failed to persist productivity data:', err);
  }
};

export const calculateHabitStreaks = (completedDates: string[]): { current: number; longest: number } => {
  if (!completedDates.length) return { current: 0, longest: 0 };
  const dateSet = new Set(completedDates);

  // Current streak (allowing today or yesterday as start)
  let current = 0;
  const cursor = new Date();
  if (!dateSet.has(getTodayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (dateSet.has(getTodayKey(cursor))) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Longest streak
  const sorted = [...dateSet].sort();
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1] + 'T00:00:00');
    const curr = new Date(sorted[i] + 'T00:00:00');
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
    if (diffDays === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  return { current, longest };
};

export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export const exportProductivityBackup = (userId?: string | null): string => {
  const data = loadProductivityData(userId);
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
};
