import React, { useState, useMemo } from 'react';
import { Plus, Flame, Trash2, Check, Calendar, Award } from 'lucide-react';
import { HABIT_ICON_OPTIONS, HabitIcon } from '../HabitIcon';
import type { Habit } from '../../services/productivityStore';
import { calculateHabitStreaks, getDateOffsetKey, getTodayKey, uid } from '../../services/productivityStore';

interface HabitsViewProps {
  habits: Habit[];
  onAddHabit: (habit: Habit) => void;
  onToggleHabitDate: (habitId: string, dateKey: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

const COLORS = ['#18181b', '#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed'];

export const HabitsView: React.FC<HabitsViewProps> = ({
  habits,
  onAddHabit,
  onToggleHabitDate,
  onDeleteHabit,
}) => {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('target');
  const [color, setColor] = useState('#18181b');
  const [schedule, setSchedule] = useState<'daily' | 'weekly'>('daily');
  const [targetPerWeek, setTargetPerWeek] = useState(5);
  const [showForm, setShowForm] = useState(false);

  const todayKey = getTodayKey();
  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const key = getDateOffsetKey(i - 6);
      const d = new Date(key + 'T00:00:00');
      return { key, label: d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2), day: d.getDate() };
    });
  }, []);

  const daysInMonth = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const total = new Date(y, m + 1, 0).getDate();
    return Array.from({ length: total }, (_, i) => {
      const d = String(i + 1).padStart(2, '0');
      return `${y}-${String(m + 1).padStart(2, '0')}-${d}`;
    });
  }, []);

  const dailyPct = useMemo(() => {
    if (!habits.length) return 0;
    const done = habits.filter((h) => h.completedDates.includes(todayKey)).length;
    return Math.round((done / habits.length) * 100);
  }, [habits, todayKey]);

  const monthlyPct = useMemo(() => {
    if (!habits.length) return 0;
    const todayNum = new Date().getDate();
    const possible = habits.length * todayNum;
    const monthPrefix = todayKey.slice(0, 7);
    const done = habits.reduce(
      (sum, h) => sum + h.completedDates.filter((d) => d.startsWith(monthPrefix) && d <= todayKey).length,
      0
    );
    return possible > 0 ? Math.min(100, Math.round((done / possible) * 100)) : 0;
  }, [habits, todayKey]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddHabit({
      id: uid('habit'),
      name: trimmed,
      icon,
      color,
      schedule,
      targetPerWeek: schedule === 'daily' ? 7 : targetPerWeek,
      completedDates: [],
      createdAt: new Date().toISOString(),
    });
    setName('');
    setShowForm(false);
  };

  return (
    <div className="max-w-[1280px] mx-auto w-full px-4 sm:px-6 py-6 space-y-6 animate-module-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-black dark:text-white">Habit Tracker</h1>
          <p className="text-xs text-zinc-500 mt-1">Build consistency with daily streaks and weekly check-ins.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold hover:opacity-90 transition-opacity self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Habit</span>
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 animate-linear-enter"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Habit name (e.g., Read 20 pages)"
              className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-black dark:text-white focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white"
            />
            <select
              value={schedule}
              onChange={(e) => setSchedule(e.target.value as 'daily' | 'weekly')}
              className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-black dark:text-white focus:outline-none"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly target</option>
            </select>
          </div>

          {schedule === 'weekly' && (
            <div className="flex items-center gap-3 text-xs text-zinc-600 dark:text-zinc-300">
              <span>Times per week:</span>
              <input
                type="number"
                min={1}
                max={7}
                value={targetPerWeek}
                onChange={(e) => setTargetPerWeek(Number(e.target.value))}
                className="w-16 px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 flex-wrap">
              {HABIT_ICON_OPTIONS.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  type="button"
                  title={label}
                  onClick={() => setIcon(key)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors ${
                    icon === key
                      ? 'border-black dark:border-white bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white'
                      : 'border-transparent text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-black dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    color === c ? 'border-black dark:border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold"
            >
              Create Habit
            </button>
          </div>
        </form>
      )}

      {/* Summary Stats: Today (left) | Active Habits (center) | Monthly (right) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <div className="p-3 sm:p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-left">
          <p className="text-[10px] sm:text-xs text-zinc-500 truncate">Today&apos;s</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-black dark:text-white">{dailyPct}%</p>
          <div className="mt-2 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div className="h-full bg-black dark:bg-white transition-all" style={{ width: `${dailyPct}%` }} />
          </div>
        </div>
        <div className="p-3 sm:p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-center flex flex-col justify-center">
          <p className="text-[10px] sm:text-xs text-zinc-500 truncate">Active Habits</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-black dark:text-white">{habits.length}</p>
          <p className="text-[9px] sm:text-[11px] text-zinc-400 mt-1 truncate">Tracked</p>
        </div>
        <div className="p-3 sm:p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-right">
          <p className="text-[10px] sm:text-xs text-zinc-500 truncate">Monthly</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-black dark:text-white">{monthlyPct}%</p>
          <div className="mt-2 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div className="h-full bg-black dark:bg-white transition-all ml-auto" style={{ width: `${monthlyPct}%` }} />
          </div>
        </div>
      </div>

      {/* Weekly Tracker Grid */}
      <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-x-auto">
        {habits.length === 0 ? (
          <div className="p-12 text-center">
            <Calendar className="w-8 h-8 mx-auto text-zinc-300 dark:text-zinc-700 mb-3" />
            <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">No habits yet</p>
            <p className="text-xs text-zinc-400 mt-1">Click &ldquo;New Habit&rdquo; above to start tracking your routines.</p>
          </div>
        ) : (
          <table className="w-full min-w-[600px] text-left">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-zinc-800 text-[11px] font-semibold text-zinc-500">
                <th className="py-3 px-4">Habit</th>
                {last7Days.map((d) => (
                  <th key={d.key} className={`py-3 px-2 text-center ${d.key === todayKey ? 'text-black dark:text-white' : ''}`}>
                    <div>{d.label}</div>
                    <div className="text-[10px] opacity-70">{d.day}</div>
                  </th>
                ))}
                <th className="py-3 px-3 text-center">Streak</th>
                <th className="py-3 px-3 text-center">Best</th>
                <th className="py-3 px-3 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {habits.map((habit) => {
                const { current, longest } = calculateHabitStreaks(habit.completedDates);
                return (
                  <tr key={habit.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                          <HabitIcon name={habit.icon} className="w-4 h-4" color={habit.color} />
                        </span>
                        <div>
                          <p className="text-xs font-bold text-black dark:text-white">{habit.name}</p>
                          <p className="text-[10px] text-zinc-400">
                            {habit.schedule === 'daily' ? 'Daily' : `${habit.targetPerWeek}x / week`}
                          </p>
                        </div>
                      </div>
                    </td>
                    {last7Days.map((d) => {
                      const done = habit.completedDates.includes(d.key);
                      return (
                        <td key={d.key} className="py-3 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => onToggleHabitDate(habit.id, d.key)}
                            className={`w-7 h-7 mx-auto rounded-lg flex items-center justify-center border transition-all ${
                              done
                                ? 'text-white border-transparent shadow-xs'
                                : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500'
                            }`}
                            style={done ? { backgroundColor: habit.color } : undefined}
                            aria-label={`Toggle ${habit.name} on ${d.key}`}
                          >
                            {done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-black dark:text-white">
                        <Flame className="w-3.5 h-3.5 text-amber-500" />
                        {current}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500">
                        <Award className="w-3.5 h-3.5" />
                        {longest}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteHabit(habit.id)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        title="Delete habit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Monthly Heatmap Calendar */}
      {habits.length > 0 && (
        <div className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900">
          <h2 className="text-sm font-bold text-black dark:text-white mb-3">
            Monthly Consistency ({new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })})
          </h2>
          <div className="grid grid-cols-7 sm:grid-cols-11 gap-1.5">
            {daysInMonth.map((key) => {
              const count = habits.filter((h) => h.completedDates.includes(key)).length;
              const ratio = count / habits.length;
              const bg =
                ratio === 0
                  ? 'bg-zinc-100 dark:bg-zinc-800'
                  : ratio < 0.5
                    ? 'bg-zinc-300 dark:bg-zinc-600'
                    : ratio < 1
                      ? 'bg-zinc-600 dark:bg-zinc-300'
                      : 'bg-black dark:bg-white';
              return (
                <div
                  key={key}
                  title={`${key}: ${count}/${habits.length} habits`}
                  className={`aspect-square rounded-lg flex items-center justify-center text-[10px] font-semibold transition-colors ${bg} ${
                    ratio >= 0.5 ? 'text-white dark:text-black' : 'text-zinc-500 dark:text-zinc-400'
                  } ${key === todayKey ? 'ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-zinc-900' : ''}`}
                >
                  {Number(key.slice(-2))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
