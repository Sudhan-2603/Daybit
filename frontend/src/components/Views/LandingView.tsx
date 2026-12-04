import React from 'react';
import { ArrowRight, CalendarDays, CheckCircle2, ChevronDown, Inbox, Layers, Moon, Sun } from 'lucide-react';
import daybitLogo from '../../assets/daybit-logo.png';

interface LandingViewProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onLoginClick: () => void;
  onStartFreeClick: () => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  darkMode,
  onToggleDarkMode,
  onLoginClick,
  onStartFreeClick,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-900 dark:bg-black dark:text-zinc-100 transition-colors duration-250">
      {/* Top Entry Navbar */}
      <header className="sticky top-0 z-30 w-full backdrop-blur-xl bg-white/85 dark:bg-black/85 border-b border-zinc-200/70 dark:border-zinc-800/70 animate-module-enter">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Daybit Logo & Brand */}
          <div className="flex items-center gap-2.5">
            <img
              src={daybitLogo}
              alt="Daybit"
              className="w-8 h-8 rounded-xl object-cover shadow-xs"
            />
            <span className="text-lg sm:text-xl font-extrabold tracking-tight text-black dark:text-white">
              Daybit
            </span>
          </div>

          {/* Right: Navigation Links + Theme + Log in + Start for free */}
          <div className="flex items-center gap-2 sm:gap-5">
            <nav className="hidden md:flex items-center gap-6 text-xs sm:text-[13px] font-medium text-zinc-600 dark:text-zinc-300">
              <a href="#features" className="hover:text-black dark:hover:text-white transition-colors">
                Features
              </a>
              <a href="#features" className="hover:text-black dark:hover:text-white transition-colors">
                For Teams
              </a>
              <span className="inline-flex items-center gap-1 cursor-pointer hover:text-black dark:hover:text-white transition-colors">
                Resources <ChevronDown className="w-3.5 h-3.5" />
              </span>
              <a href="#features" className="hover:text-black dark:hover:text-white transition-colors">
                Pricing
              </a>
            </nav>

            <div className="hidden md:block h-4 w-px bg-zinc-200 dark:bg-zinc-800" />

            <button
              type="button"
              onClick={onToggleDarkMode}
              title="Toggle theme"
              className="p-2 rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-black dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onLoginClick}
              className="px-3 py-1.5 text-xs sm:text-[13px] font-semibold text-zinc-700 hover:text-black dark:text-zinc-200 dark:hover:text-white transition-colors"
            >
              Log in
            </button>

            <button
              type="button"
              onClick={onStartFreeClick}
              className="px-4 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs sm:text-[13px] font-semibold shadow-sm hover:opacity-90 active:scale-95 transition-all"
            >
              Start for free
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-16 sm:py-24 text-center">
        <div style={{ animationDelay: '60ms' }} className="animate-module-enter max-w-3xl mx-auto">
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-zinc-950 dark:text-white leading-[1.1]">
            Organize your work
            <br />
            and life, finally.
          </h1>
          <p className="mt-5 max-w-xl mx-auto text-sm sm:text-lg text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Simplify life for both you and your team. Daybit is the minimalist task manager,
            smart inbox, and calendar workspace built for focus.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartFreeClick}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-black text-white dark:bg-white dark:text-black text-sm sm:text-base font-semibold shadow-md hover:opacity-90 active:scale-95 transition-all"
            >
              <span>Start for free</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onLoginClick}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 text-sm sm:text-base font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
            >
              Log in
            </button>
          </div>
        </div>

        {/* Subtle Feature Modules Underneath */}
        <section
          id="features"
          style={{ animationDelay: '140ms' }}
          className="animate-module-enter mt-16 sm:mt-20 max-w-5xl w-full grid grid-cols-1 sm:grid-cols-3 gap-4 text-left"
        >
          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-950/70 p-5">
            <div className="w-9 h-9 rounded-xl bg-black text-white dark:bg-white dark:text-black flex items-center justify-center mb-3">
              <Layers className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-black dark:text-white">Kanban, Board & List</h3>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Organize tasks across To Do, In Progress, Review, and Complete with real-time cloud sync.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-950/70 p-5">
            <div className="w-9 h-9 rounded-xl bg-black text-white dark:bg-white dark:text-black flex items-center justify-center mb-3">
              <Inbox className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-black dark:text-white">Gmail Inbox & Alerts</h3>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Connect your Gmail inbox, filter by labels, and convert messages into actionable tasks.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-950/70 p-5">
            <div className="w-9 h-9 rounded-xl bg-black text-white dark:bg-white dark:text-black flex items-center justify-center mb-3">
              <CalendarDays className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-black dark:text-white">GitHub-Style Insights</h3>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Track daily completion streaks with a contribution heatmap, timeline calendar, and tools.
            </p>
          </div>
        </section>
      </main>

      <footer className="py-5 text-center text-[11px] text-zinc-400 border-t border-zinc-100 dark:border-zinc-900">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-black dark:text-white" />
          Daybit · Built for focused work and life
        </span>
      </footer>
    </div>
  );
};
