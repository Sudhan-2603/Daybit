import React, { useState } from 'react';
import { X, Sparkles, Send, CheckCircle2, Calendar, ListTodo } from 'lucide-react';
import type { Task } from '../../types';
import type { Habit, FocusSession } from '../../services/productivityStore';
import { getTodayKey } from '../../services/productivityStore';

interface AIAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  habits: Habit[];
  focusSessions: FocusSession[];
  onApproveCreateTask: (name: string, description: string, dueAt?: string) => void;
}

interface Message {
  role: 'assistant' | 'user';
  text: string;
  proposedTasks?: Array<{ name: string; description: string; dueAt?: string }>;
}

export const AIAssistantModal: React.FC<AIAssistantModalProps> = ({
  isOpen,
  onClose,
  tasks,
  habits,
  focusSessions,
  onApproveCreateTask,
}) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: "Hi! I'm your Daybit Productivity Assistant. I can plan your day, summarize progress, break down goals into tasks, or detect overdue items. Nothing is modified without your approval.",
    },
  ]);

  if (!isOpen) return null;

  const generateResponse = (prompt: string): Message => {
    const q = prompt.toLowerCase();
    const todayKey = getTodayKey();
    const openTasks = tasks.filter((t) => t.status !== 'Complete');
    const overdue = openTasks.filter((t) => t.due_at && t.due_at.slice(0, 10) < todayKey);
    const completed = tasks.filter((t) => t.status === 'Complete');
    const focusToday = focusSessions
      .filter((s) => s.completedAt.slice(0, 10) === todayKey)
      .reduce((sum, s) => sum + s.durationMinutes, 0);

    if (q.includes('plan') || q.includes('schedule') || q.includes('today')) {
      const top = openTasks.slice(0, 3);
      if (top.length === 0) {
        return {
          role: 'assistant',
          text: 'Your task list is completely clear! Want to add a focus task or review your habits for today?',
        };
      }
      const lines = top.map((t, i) => `${i + 1}. ${t.name} (${t.place})`).join('\n');
      return {
        role: 'assistant',
        text: `Here's a suggested focus plan for today based on your open tasks:\n\n${lines}\n\nStart with #1 during a 25-minute Focus session, take a 5-minute break, then move through the rest.`,
      };
    }

    if (q.includes('summary') || q.includes('report') || q.includes('progress')) {
      const habitDone = habits.filter((h) => h.completedDates.includes(todayKey)).length;
      return {
        role: 'assistant',
        text: `Productivity Snapshot:\n• Completed tasks: ${completed.length}/${tasks.length}\n• Open tasks: ${openTasks.length}\n• Overdue tasks: ${overdue.length}\n• Habits done today: ${habitDone}/${habits.length}\n• Focus logged today: ${focusToday} min`,
      };
    }

    if (q.includes('overdue') || q.includes('reschedule')) {
      if (overdue.length === 0) {
        return { role: 'assistant', text: 'Great news — you have zero overdue tasks right now!' };
      }
      return {
        role: 'assistant',
        text: `You have ${overdue.length} overdue task(s): ${overdue.map((t) => t.name).join(', ')}. Consider rescheduling them to today or breaking them into smaller subtasks.`,
      };
    }

    if (q.includes('break') || q.includes('create') || q.includes('add')) {
      const clean = prompt.replace(/^(break down|create task|add task|add|create)\s*/i, '').trim() || 'Focused milestone';
      return {
        role: 'assistant',
        text: `I prepared a suggested task breakdown for "${clean}". Click Approve below to add any of these to your workspace:`,
        proposedTasks: [
          { name: `Research & outline: ${clean}`, description: 'Clarify scope and gather references.' },
          { name: `Execute: ${clean}`, description: 'Complete core deliverable during a focus block.' },
          { name: `Review & finalize: ${clean}`, description: 'Verify quality and mark complete.' },
        ],
      };
    }

    return {
      role: 'assistant',
      text: `You currently have ${openTasks.length} open task(s) and ${overdue.length} overdue. Try asking me to:\n• "Plan my day"\n• "Weekly summary"\n• "Check overdue tasks"\n• "Break down <project name>"`,
    };
  };

  const handleSend = (text?: string) => {
    const content = (text ?? input).trim();
    if (!content) return;
    setMessages((prev) => [...prev, { role: 'user', text: content }, generateResponse(content)]);
    setInput('');
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-linear-enter"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg h-[560px] max-h-[85vh] rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-black text-white dark:bg-white dark:text-black flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-black dark:text-white">AI Productivity Assistant</h3>
              <p className="text-[10px] text-zinc-400">Private local analysis · Approval required before edits</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-zinc-400 hover:text-black dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick prompts */}
        <div className="flex flex-wrap gap-1.5 px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800/80">
          {[
            ['Plan my day', Calendar],
            ['Progress summary', CheckCircle2],
            ['Check overdue tasks', ListTodo],
          ].map(([label, Icon]: any) => (
            <button
              key={label}
              type="button"
              onClick={() => handleSend(label)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-zinc-200 dark:border-zinc-800 text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900"
            >
              <Icon className="w-3 h-3" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Chat Log */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg, i) => (
            <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs whitespace-pre-wrap leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200'
                }`}
              >
                {msg.text}
              </div>
              {msg.proposedTasks && (
                <div className="mt-2 w-[85%] space-y-1.5">
                  {msg.proposedTasks.map((pt, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-black dark:text-white truncate">{pt.name}</p>
                        <p className="text-[10px] text-zinc-400 truncate">{pt.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onApproveCreateTask(pt.name, pt.description, pt.dueAt)}
                        className="shrink-0 px-2.5 py-1 rounded-lg bg-black text-white dark:bg-white dark:text-black text-[10px] font-semibold"
                      >
                        Approve
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask to plan, summarize, or break down a task..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs text-black dark:text-white placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="submit"
            className="p-2 rounded-xl bg-black text-white dark:bg-white dark:text-black hover:opacity-90"
            aria-label="Send"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
