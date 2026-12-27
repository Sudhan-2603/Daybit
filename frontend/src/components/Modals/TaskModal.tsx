import React, { useState, useEffect } from 'react';
import { X, Volume2, Trash2, BellRing, Calendar, Clock, Sparkles, Tag, Layers, Paperclip, Users } from 'lucide-react';
import type { Task, Place, TaskStatus, CreateTaskDto, UpdateTaskDto, RingtoneType } from '../../types';
import { audioService } from '../../services/audio';
import { DEFAULT_FORM_ORDER, loadUserPrefs, type QuickAddFieldId } from '../../services/userPrefs';
import { useEscapeKey } from '../../hooks/useEscapeKey';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (taskData: CreateTaskDto | UpdateTaskDto, isEdit: boolean, taskId?: string) => void;
  onDelete?: (taskId: string) => void | Promise<boolean | void>;
  taskToEdit?: Task | null;
  defaultStatus?: TaskStatus;
  defaultDate?: string;
  userId?: string | null;
}

const RINGTONES: { id: RingtoneType; label: string }[] = [
  { id: 'chime', label: 'Classic Chime' },
  { id: 'digital-bell', label: 'Digital Bell' },
  { id: 'marimba', label: 'Marimba Melody' },
  { id: 'pulse', label: 'Pulse Wave' },
  { id: 'gentle-gong', label: 'Gentle Gong' },
];

const inputClass =
  'w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/70 text-black dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-black/10 dark:focus:ring-white/15 focus:border-black dark:focus:border-white transition-all duration-150';

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  taskToEdit,
  defaultStatus,
  defaultDate,
  userId,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [place, setPlace] = useState<Place>('Work');
  const [status, setStatus] = useState<TaskStatus>('To Do');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('17:00');
  const [betweenAlerts, setBetweenAlerts] = useState('');
  const [remindDate, setRemindDate] = useState('');
  const [remindTime, setRemindTime] = useState('09:00');
  const [ringtone, setRingtone] = useState<RingtoneType>('chime');
  const [progressDone, setProgressDone] = useState(0);
  const [progressTotal, setProgressTotal] = useState(4);
  const [tagsStr, setTagsStr] = useState('');
  const [attachmentCount, setAttachmentCount] = useState(0);
  const [attachmentNames, setAttachmentNames] = useState<string[]>([]);
  const [assigneesStr, setAssigneesStr] = useState('');
  const [customValues, setCustomValues] = useState<Record<string, string>>({});

  const quickAddPrefs = loadUserPrefs(userId).quickAdd;
  const showAttachments = quickAddPrefs.activeActions.includes('Attachment');
  const showAssignees = quickAddPrefs.activeActions.includes('Assignee');
  const customFields = quickAddPrefs.customFields || [];
  const formOrder: QuickAddFieldId[] =
    quickAddPrefs.formOrder && quickAddPrefs.formOrder.length > 0
      ? quickAddPrefs.formOrder
      : DEFAULT_FORM_ORDER;

  useEscapeKey(isOpen, onClose);

  useEffect(() => {
    if (taskToEdit) {
      setName(taskToEdit.name);
      setDescription(taskToEdit.description || '');
      setPlace(taskToEdit.place);
      setStatus(taskToEdit.status);
      setProgressDone(taskToEdit.progress_done);
      setProgressTotal(taskToEdit.progress_total || 4);
      setRingtone((taskToEdit.ringtone as RingtoneType) || 'chime');
      setBetweenAlerts('');
      setAttachmentCount(taskToEdit.attachment_count || 0);
      setAttachmentNames([]);
      try {
        const savedCustom = localStorage.getItem(`daybit.task_custom_fields.${taskToEdit.id}`);
        setCustomValues(savedCustom ? JSON.parse(savedCustom) : {});
      } catch {
        setCustomValues({});
      }
      if (Array.isArray(taskToEdit.assignees)) {
        setAssigneesStr(taskToEdit.assignees.join(', '));
      } else if (typeof taskToEdit.assignees === 'string') {
        try {
          const parsedA = JSON.parse(taskToEdit.assignees);
          setAssigneesStr(Array.isArray(parsedA) ? parsedA.join(', ') : taskToEdit.assignees);
        } catch {
          setAssigneesStr(taskToEdit.assignees);
        }
      } else {
        setAssigneesStr('');
      }

      let currentTags = '';
      if (Array.isArray(taskToEdit.tags)) {
        currentTags = taskToEdit.tags.join(', ');
      } else if (typeof taskToEdit.tags === 'string') {
        try {
          const parsed = JSON.parse(taskToEdit.tags);
          currentTags = Array.isArray(parsed) ? parsed.join(', ') : taskToEdit.tags;
        } catch {
          currentTags = taskToEdit.tags;
        }
      }
      setTagsStr(currentTags);

      const formatLocalDate = (dt: Date) =>
        `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      const formatLocalTime = (dt: Date) =>
        `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;

      if (taskToEdit.due_at) {
        const d = new Date(taskToEdit.due_at);
        if (!isNaN(d.getTime())) {
          setDueDate(formatLocalDate(d));
          setDueTime(formatLocalTime(d));
        } else {
          setDueDate('');
        }
      } else {
        setDueDate('');
      }

      if (taskToEdit.remind_at) {
        const r = new Date(taskToEdit.remind_at);
        if (!isNaN(r.getTime())) {
          setRemindDate(formatLocalDate(r));
          setRemindTime(formatLocalTime(r));
        } else {
          setRemindDate('');
        }
      } else {
        setRemindDate('');
      }
    } else {
      setName('');
      setDescription('');
      setPlace('Work');
      setStatus(defaultStatus || 'To Do');
      const nowLocal = new Date();
      const todayLocal = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;
      setDueDate(defaultDate || todayLocal);
      setDueTime('18:00');
      setBetweenAlerts('');
      setRemindDate('');
      setRemindTime('09:00');
      setRingtone('chime');
      setProgressDone(0);
      setProgressTotal(4);
      setTagsStr('');
      setAttachmentCount(0);
      setAttachmentNames([]);
      setAssigneesStr('');
      setCustomValues({});
    }
  }, [taskToEdit, defaultStatus, defaultDate, isOpen]);

  if (!isOpen) return null;

  const handlePreviewRingtone = (r: RingtoneType) => {
    audioService.playRingtone(r);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    let due_at: string | undefined = undefined;
    if (dueDate) {
      due_at = new Date(`${dueDate}T${dueTime || '00:00'}:00`).toISOString();
    }

    let remind_at: string | undefined = undefined;
    if (remindDate) {
      remind_at = new Date(`${remindDate}T${remindTime || '00:00'}:00`).toISOString();
    }

    const tags = tagsStr
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const assignees = assigneesStr
      .split(',')
      .map((a) => a.trim())
      .filter((a) => a.length > 0);

    const payload = {
      name: name.trim(),
      description: description.trim() || undefined,
      place,
      status,
      progress_done: Number(progressDone),
      progress_total: Number(progressTotal),
      due_at,
      remind_at,
      ringtone,
      tags: tags.length > 0 ? tags : undefined,
      attachment_count: attachmentCount > 0 ? attachmentCount : undefined,
      assignees: assignees.length > 0 ? assignees : undefined,
    };

    if (taskToEdit?.id && Object.keys(customValues).length > 0) {
      try {
        localStorage.setItem(`daybit.task_custom_fields.${taskToEdit.id}`, JSON.stringify(customValues));
      } catch {}
    }

    onSave(payload, !!taskToEdit, taskToEdit?.id);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-md animate-linear-enter"
    >
      <div
        className="w-full max-w-xl backdrop-blur-2xl bg-white/95 dark:bg-zinc-950/95 rounded-3xl shadow-2xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden flex flex-col max-h-[92vh] animate-module-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modern Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-zinc-200/70 dark:border-zinc-800/80 bg-zinc-50/60 dark:bg-zinc-900/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-black dark:bg-white text-white dark:text-black flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-black dark:text-white">
                {taskToEdit ? 'Edit Task' : 'Create New Task'}
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Schedule, progress, and smart alerts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-zinc-400 hover:text-black dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Modern Form Body (Ordered by Quick Add Customizer) */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {formOrder.map((fieldId) => {
            switch (fieldId) {
              case 'taskName':
                return (
                  <div key="taskName">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Task Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Design UI Layout Draft"
                      className={inputClass}
                    />
                  </div>
                );

              case 'description':
                return (
                  <div key="description">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Deliverables, scope, or notes..."
                      className={`${inputClass} resize-none`}
                    />
                  </div>
                );

              case 'placeStatus':
                return (
                  <div key="placeStatus" className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        <Layers className="w-3 h-3" /> Place
                      </label>
                      <select
                        value={place}
                        onChange={(e) => setPlace(e.target.value as Place)}
                        className={inputClass}
                      >
                        <option value="College">College</option>
                        <option value="Work">Work</option>
                        <option value="Personal">Personal</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        Status
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as TaskStatus)}
                        className={inputClass}
                      >
                        <option value="To Do">To Do</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Review">Review</option>
                        <option value="Complete">Complete</option>
                      </select>
                    </div>
                  </div>
                );

              case 'progress':
                return (
                  <div key="progress" className="p-4 rounded-2xl bg-zinc-50/90 dark:bg-zinc-900/60 border border-zinc-200/80 dark:border-zinc-800/80">
                    <div className="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2.5">
                      <span>Segmented Progress</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-700 text-[11px] font-bold text-black dark:text-white">
                        {progressDone} / {progressTotal} ({Math.round((progressDone / Math.max(1, progressTotal)) * 100)}%)
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">Completed Segments</label>
                        <input
                          type="number"
                          min="0"
                          max={progressTotal}
                          value={progressDone}
                          onChange={(e) => setProgressDone(Math.min(progressTotal, Math.max(0, parseInt(e.target.value) || 0)))}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-black/10 dark:focus:ring-white/15"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1">Total Segments</label>
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={progressTotal}
                          onChange={(e) => {
                            const total = Math.max(1, parseInt(e.target.value) || 1);
                            setProgressTotal(total);
                            if (progressDone > total) setProgressDone(total);
                          }}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-black/10 dark:focus:ring-white/15"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 mt-3">
                      {Array.from({ length: progressTotal }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-1.5 rounded-full flex-1 transition-all duration-200 ease-linear ${
                            idx < progressDone ? 'bg-black dark:bg-white' : 'bg-zinc-200 dark:bg-zinc-800'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                );

              case 'dueDateTime':
                return (
                  <div key="dueDateTime" className="grid grid-cols-2 gap-3 sm:gap-4 p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200/80 dark:border-zinc-800/80">
                    <div>
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        <Calendar className="w-3 h-3" /> Due Date
                      </label>
                      <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        <Clock className="w-3 h-3" /> Due Time
                      </label>
                      <input
                        type="time"
                        value={dueTime}
                        onChange={(e) => setDueTime(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                );

              case 'betweenAlerts':
                return (
                  <div key="betweenAlerts" className="p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200/80 dark:border-zinc-800/80">
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      <BellRing className="w-3 h-3" /> Between Alerts (Optional)
                    </label>
                    <input
                      type="text"
                      value={betweenAlerts}
                      onChange={(e) => setBetweenAlerts(e.target.value)}
                      placeholder="e.g., Every 15 mins between due date and reminder alert"
                      className={inputClass}
                    />
                  </div>
                );

              case 'reminderDateTime':
                return (
                  <div key="reminderDateTime" className="grid grid-cols-2 gap-3 sm:gap-4 p-4 rounded-2xl bg-zinc-50/70 dark:bg-zinc-900/40 border border-zinc-200/80 dark:border-zinc-800/80">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        Reminder Date (Optional)
                      </label>
                      <input
                        type="date"
                        value={remindDate}
                        onChange={(e) => setRemindDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        Reminder Time
                      </label>
                      <input
                        type="time"
                        value={remindTime}
                        onChange={(e) => setRemindTime(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                );

              case 'ringtoneTags':
                return (
                  <div key="ringtoneTags" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        Reminder Ringtone
                      </label>
                      <div className="flex items-center gap-2">
                        <select
                          value={ringtone}
                          onChange={(e) => setRingtone(e.target.value as RingtoneType)}
                          className={inputClass}
                        >
                          {RINGTONES.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handlePreviewRingtone(ringtone)}
                          className="shrink-0 flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-black dark:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                          title="Preview sound"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Test</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                        <Tag className="w-3 h-3" /> Tags (comma separated)
                      </label>
                      <input
                        type="text"
                        value={tagsStr}
                        onChange={(e) => setTagsStr(e.target.value)}
                        placeholder="Design UI/UX, Frontend, Auth"
                        className={inputClass}
                      />
                    </div>
                  </div>
                );

              case 'attachmentsAssignees':
                if (!showAttachments && !showAssignees) return null;
                return (
                  <div key="attachmentsAssignees" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {showAttachments && (
                      <div>
                        <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                          <Paperclip className="w-3 h-3" /> Attachments ({attachmentCount})
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="flex-1 cursor-pointer px-3.5 py-2.5 text-xs rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/80 dark:bg-zinc-900/70 text-zinc-600 dark:text-zinc-300 hover:border-black dark:hover:border-white transition-colors truncate">
                            <input
                              type="file"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                const files = Array.from(e.target.files || []);
                                if (files.length > 0) {
                                  setAttachmentCount((c) => c + files.length);
                                  setAttachmentNames((prev) => [...prev, ...files.map((f) => f.name)]);
                                }
                              }}
                            />
                            {attachmentNames.length > 0
                              ? attachmentNames.join(', ')
                              : 'Attach files...'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={99}
                            value={attachmentCount}
                            onChange={(e) => setAttachmentCount(Math.max(0, Number(e.target.value) || 0))}
                            className="w-16 px-2.5 py-2.5 text-xs text-center rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-black dark:text-white"
                            title="Attachment count"
                          />
                        </div>
                      </div>
                    )}

                    {showAssignees && (
                      <div>
                        <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                          <Users className="w-3 h-3" /> Assignees
                        </label>
                        <input
                          type="text"
                          value={assigneesStr}
                          onChange={(e) => setAssigneesStr(e.target.value)}
                          placeholder="e.g., Alex, Taylor"
                          className={inputClass}
                        />
                      </div>
                    )}
                  </div>
                );

              default: {
                const customField = customFields.find((f) => f.id === fieldId);
                if (!customField) return null;
                return (
                  <div key={customField.id}>
                    <label className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                      <span>{customField.label}</span>
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                        {customField.type}
                      </span>
                    </label>
                    <input
                      type={customField.type === 'number' ? 'number' : 'text'}
                      value={customValues[customField.id] || ''}
                      onChange={(e) =>
                        setCustomValues((prev) => ({
                          ...prev,
                          [customField.id]: e.target.value,
                        }))
                      }
                      placeholder={customField.placeholder}
                      className={inputClass}
                    />
                  </div>
                );
              }
            }
          })}

          {/* Footer Submit */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-zinc-200/70 dark:border-zinc-800/80">
            <div>
              {taskToEdit && onDelete && (
                <button
                  type="button"
                  onClick={async () => {
                    const deleted = await onDelete(taskToEdit.id);
                    if (deleted !== false) {
                      onClose();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-full border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-full border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-full bg-black dark:bg-white text-white dark:text-black shadow-sm hover:opacity-90 active:scale-95 transition-all duration-150"
              >
                {taskToEdit ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
