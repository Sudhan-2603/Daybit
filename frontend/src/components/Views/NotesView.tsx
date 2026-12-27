import React, { useState, useMemo, useEffect } from 'react';
import {
  Plus,
  Pin,
  Trash2,
  Search,
  FileText,
  CheckSquare,
  Eye,
  Edit3,
  BookOpen,
} from 'lucide-react';
import type { NoteItem } from '../../services/productivityStore';
import { getTodayKey, uid } from '../../services/productivityStore';

interface NotesViewProps {
  notes: NoteItem[];
  onSaveNote: (note: NoteItem) => void;
  onDeleteNote: (noteId: string) => void;
  onConvertNoteToTask: (title: string, description: string) => void;
}

const CATEGORIES: Array<'All' | NoteItem['category']> = ['All', 'Quick', 'Work', 'Personal', 'Journal'];

export const NotesView: React.FC<NotesViewProps> = ({
  notes,
  onSaveNote,
  onDeleteNote,
  onConvertNoteToTask,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id || null);
  const [category, setCategory] = useState<'All' | NoteItem['category']>('All');
  const [query, setQuery] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .filter((n) => (category === 'All' ? true : n.category === category))
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [notes, category, query]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedId) || filteredNotes[0] || null,
    [notes, selectedId, filteredNotes]
  );

  useEffect(() => {
    if (!selectedId && filteredNotes.length > 0) {
      setSelectedId(filteredNotes[0].id);
    }
  }, [selectedId, filteredNotes]);

  const handleCreate = (cat: NoteItem['category'] = 'Quick') => {
    const now = new Date().toISOString();
    const isJournal = cat === 'Journal';
    const note: NoteItem = {
      id: uid('note'),
      title: isJournal ? `Daily Journal — ${getTodayKey()}` : 'Untitled Note',
      content: isJournal
        ? '### Gratitude\n- \n\n### Top Focus Today\n- \n\n### Reflection\n'
        : '',
      category: cat,
      pinned: false,
      journalDate: isJournal ? getTodayKey() : undefined,
      createdAt: now,
      updatedAt: now,
    };
    onSaveNote(note);
    setSelectedId(note.id);
    setPreviewMode(false);
  };

  const handleUpdate = (patch: Partial<NoteItem>) => {
    if (!activeNote) return;
    onSaveNote({ ...activeNote, ...patch, updatedAt: new Date().toISOString() });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1200);
  };

  return (
    <div className="max-w-[1280px] mx-auto w-full px-4 sm:px-6 py-6 space-y-5 animate-module-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-black dark:text-white">Notes & Journal</h1>
          <p className="text-xs text-zinc-500 mt-1">Auto-saving markdown notes, daily reflections, and quick task capture.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleCreate('Journal')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Today&apos;s Journal</span>
          </button>
          <button
            type="button"
            onClick={() => handleCreate('Quick')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold hover:opacity-90"
          >
            <Plus className="w-4 h-4" />
            <span>New Note</span>
          </button>
        </div>
      </div>

      {/* Category Pills & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                category === cat
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-black dark:text-white focus:outline-none"
          />
        </div>
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[480px]">
        {/* List */}
        <div className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 space-y-1.5 overflow-y-auto max-h-[560px]">
          {filteredNotes.length === 0 ? (
            <div className="py-12 text-center">
              <FileText className="w-7 h-7 mx-auto text-zinc-300 dark:text-zinc-700 mb-2" />
              <p className="text-xs text-zinc-400">No notes yet. Create one to start writing.</p>
            </div>
          ) : (
            filteredNotes.map((note) => {
              const active = activeNote?.id === note.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setSelectedId(note.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    active
                      ? 'border-black dark:border-white bg-zinc-50 dark:bg-zinc-800/70'
                      : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-black dark:text-white truncate">{note.title || 'Untitled'}</span>
                    {note.pinned && <Pin className="w-3 h-3 text-zinc-500 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">{note.content || 'Empty note'}</p>
                  <div className="flex items-center justify-between mt-1.5 text-[10px] text-zinc-400">
                    <span>{note.category}</span>
                    <span>{new Date(note.updatedAt).toLocaleDateString()}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Editor */}
        <div className="lg:col-span-2 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col overflow-hidden">
          {!activeNote ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
              <FileText className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mb-3" />
              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Select or create a note</p>
              <p className="text-xs text-zinc-400 mt-1">All changes auto-save locally to your workspace.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <select
                    value={activeNote.category}
                    onChange={(e) => handleUpdate({ category: e.target.value as NoteItem['category'] })}
                    className="px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-[11px] font-semibold"
                  >
                    <option value="Quick">Quick</option>
                    <option value="Work">Work</option>
                    <option value="Personal">Personal</option>
                    <option value="Journal">Journal</option>
                  </select>
                  <span className="text-[11px] text-zinc-400">{savedNotice ? 'Saved' : 'Auto-save on'}</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleUpdate({ pinned: !activeNote.pinned })}
                    title={activeNote.pinned ? 'Unpin' : 'Pin note'}
                    className={`p-1.5 rounded-lg transition-colors ${
                      activeNote.pinned
                        ? 'bg-black text-white dark:bg-white dark:text-black'
                        : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode((p) => !p)}
                    title={previewMode ? 'Edit' : 'Preview Markdown'}
                    className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {previewMode ? <Edit3 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onConvertNoteToTask(activeNote.title || 'Task from note', activeNote.content)}
                    title="Convert note to task"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">To Task</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteNote(activeNote.id);
                      setSelectedId(null);
                    }}
                    title="Delete note"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 flex flex-col p-5 gap-3">
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => handleUpdate({ title: e.target.value })}
                  placeholder="Note title..."
                  className="w-full bg-transparent text-xl font-bold text-black dark:text-white placeholder:text-zinc-400 focus:outline-none"
                />

                {previewMode ? (
                  <div className="flex-1 overflow-y-auto space-y-2 text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
                    {activeNote.content.split('\n').map((line, i) => {
                      if (line.startsWith('### ')) {
                        return (
                          <h4 key={i} className="text-sm font-bold text-black dark:text-white pt-2">
                            {line.replace('### ', '')}
                          </h4>
                        );
                      }
                      if (line.startsWith('## ')) {
                        return (
                          <h3 key={i} className="text-base font-bold text-black dark:text-white pt-2">
                            {line.replace('## ', '')}
                          </h3>
                        );
                      }
                      if (line.startsWith('# ')) {
                        return (
                          <h2 key={i} className="text-lg font-extrabold text-black dark:text-white pt-2">
                            {line.replace('# ', '')}
                          </h2>
                        );
                      }
                      if (line.startsWith('- ')) {
                        return (
                          <p key={i} className="pl-3 flex gap-2">
                            <span>•</span>
                            <span>{line.replace('- ', '')}</span>
                          </p>
                        );
                      }
                      return <p key={i}>{line || '\u00A0'}</p>;
                    })}
                  </div>
                ) : (
                  <textarea
                    value={activeNote.content}
                    onChange={(e) => handleUpdate({ content: e.target.value })}
                    placeholder="Write freely... Markdown headings (#, ##, ###) and lists (- ) are supported."
                    className="flex-1 min-h-[300px] w-full bg-transparent text-sm text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 focus:outline-none resize-none leading-relaxed font-mono"
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
