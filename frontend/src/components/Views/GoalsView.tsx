import React, { useState } from 'react';
import { Plus, Target, CheckCircle2, Circle, Trash2, Link2, Calendar } from 'lucide-react';
import type { Goal } from '../../services/productivityStore';
import type { Task } from '../../types';
import { uid } from '../../services/productivityStore';

interface GoalsViewProps {
  goals: Goal[];
  tasks: Task[];
  onAddGoal: (goal: Goal) => void;
  onUpdateGoal: (goal: Goal) => void;
  onDeleteGoal: (goalId: string) => void;
}

const TIMEFRAMES: Goal['timeframe'][] = ['daily', 'weekly', 'monthly', 'yearly'];

export const GoalsView: React.FC<GoalsViewProps> = ({
  goals,
  tasks,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
}) => {
  const [filter, setFilter] = useState<'all' | Goal['timeframe']>('all');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [timeframe, setTimeframe] = useState<Goal['timeframe']>('monthly');
  const [deadline, setDeadline] = useState('');
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  const visibleGoals = goals.filter((g) => (filter === 'all' ? true : g.timeframe === filter));

  const calcProgress = (goal: Goal): number => {
    const linked = tasks.filter((t) => goal.linkedTaskIds.includes(t.id));
    const total = goal.milestones.length + linked.length;
    if (total === 0) return goal.completed ? 100 : 0;
    const done =
      goal.milestones.filter((m) => m.done).length +
      linked.filter((t) => t.status === 'Complete').length;
    return Math.round((done / total) * 100);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddGoal({
      id: uid('goal'),
      title: title.trim(),
      description: description.trim(),
      timeframe,
      deadline: deadline || undefined,
      milestones: [],
      linkedTaskIds: [],
      completed: false,
      createdAt: new Date().toISOString(),
    });
    setTitle('');
    setDescription('');
    setDeadline('');
    setShowForm(false);
  };

  const handleAddMilestone = (goal: Goal) => {
    const text = (milestoneInputs[goal.id] || '').trim();
    if (!text) return;
    onUpdateGoal({
      ...goal,
      milestones: [...goal.milestones, { id: uid('ms'), title: text, done: false }],
    });
    setMilestoneInputs((prev) => ({ ...prev, [goal.id]: '' }));
  };

  return (
    <div className="max-w-[1280px] mx-auto w-full px-4 sm:px-6 py-6 space-y-6 animate-module-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-black dark:text-white">Goal Tracker</h1>
          <p className="text-xs text-zinc-500 mt-1">Track daily, weekly, monthly, and yearly goals with linked tasks.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold hover:opacity-90 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Goal</span>
        </button>
      </div>

      {/* Timeframe Filters */}
      <div className="flex flex-wrap gap-1.5">
        {(['all', ...TIMEFRAMES] as const).map((tf) => (
          <button
            key={tf}
            type="button"
            onClick={() => setFilter(tf)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
              filter === tf
                ? 'bg-black text-white dark:bg-white dark:text-black'
                : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
            }`}
          >
            {tf}
          </button>
        ))}
      </div>

      {/* New Goal Form */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3 animate-linear-enter"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Goal title"
            className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm text-black dark:text-white focus:outline-none"
          />
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Why does this goal matter?"
            rows={2}
            className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs text-black dark:text-white focus:outline-none resize-none"
          />
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as Goal['timeframe'])}
              className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs text-black dark:text-white"
            >
              {TIMEFRAMES.map((tf) => (
                <option key={tf} value={tf} className="capitalize">
                  {tf}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs text-black dark:text-white"
            />
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-3.5 py-2 rounded-xl text-xs text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold"
              >
                Save Goal
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Goal Cards */}
      {visibleGoals.length === 0 ? (
        <div className="p-12 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-center">
          <Target className="w-8 h-8 mx-auto text-zinc-300 dark:text-zinc-700 mb-3" />
          <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">No goals found</p>
          <p className="text-xs text-zinc-400 mt-1">Create a goal and break it down into milestones or linked tasks.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleGoals.map((goal) => {
            const pct = calcProgress(goal);
            return (
              <div
                key={goal.id}
                className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                      {goal.timeframe}
                    </span>
                    <h3 className={`mt-1.5 text-base font-bold ${goal.completed || pct === 100 ? 'line-through text-zinc-400' : 'text-black dark:text-white'}`}>
                      {goal.title}
                    </h3>
                    {goal.description && <p className="text-xs text-zinc-500 mt-0.5">{goal.description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteGoal(goal.id)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500"
                    title="Delete goal"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {goal.deadline && (
                  <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Due {goal.deadline}</span>
                  </p>
                )}

                {/* Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                    <span className="text-zinc-500">Progress</span>
                    <span className="text-black dark:text-white">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div className="h-full bg-black dark:bg-white transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {/* Milestones */}
                <div className="space-y-1.5">
                  {goal.milestones.map((ms) => (
                    <button
                      key={ms.id}
                      type="button"
                      onClick={() =>
                        onUpdateGoal({
                          ...goal,
                          milestones: goal.milestones.map((m) =>
                            m.id === ms.id ? { ...m, done: !m.done } : m
                          ),
                        })
                      }
                      className="w-full flex items-center gap-2 text-left py-1 text-xs"
                    >
                      {ms.done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-300 dark:text-zinc-600 shrink-0" />
                      )}
                      <span className={ms.done ? 'line-through text-zinc-400' : 'text-zinc-800 dark:text-zinc-200'}>
                        {ms.title}
                      </span>
                    </button>
                  ))}

                  <div className="flex gap-1.5 pt-1">
                    <input
                      type="text"
                      value={milestoneInputs[goal.id] || ''}
                      onChange={(e) =>
                        setMilestoneInputs((prev) => ({ ...prev, [goal.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddMilestone(goal);
                        }
                      }}
                      placeholder="Add milestone..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddMilestone(goal)}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-xs font-semibold hover:bg-zinc-300 dark:hover:bg-zinc-700"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Linked Tasks */}
                {tasks.length > 0 && (
                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500 mb-2">
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Linked Tasks ({goal.linkedTaskIds.length})</span>
                    </div>
                    <select
                      value=""
                      onChange={(e) => {
                        const tid = e.target.value;
                        if (!tid || goal.linkedTaskIds.includes(tid)) return;
                        onUpdateGoal({ ...goal, linkedTaskIds: [...goal.linkedTaskIds, tid] });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-xs"
                    >
                      <option value="">Link a task to this goal...</option>
                      {tasks
                        .filter((t) => !goal.linkedTaskIds.includes(t.id))
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.status})
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
