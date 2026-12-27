import React, { useState } from 'react';
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Check, GripVertical, Hash, Minus, Plus, PlusCircle, RotateCcw, Save, Trash2, Type, X } from 'lucide-react';
import {
  DEFAULT_FORM_ORDER,
  type CustomQuickAddField,
  type QuickAddFieldId,
} from '../../services/userPrefs';

export const QUICK_ADD_FIELD_META: Record<
  QuickAddFieldId,
  { label: string; placeholder: string; required?: boolean }
> = {
  taskName: {
    label: 'Task Name *',
    placeholder: 'e.g., Design UI Layout Draft',
    required: true,
  },
  description: {
    label: 'Description',
    placeholder: 'Deliverables, scope, or notes...',
  },
  placeStatus: {
    label: 'Place & Status',
    placeholder: 'Work / College / Personal · To Do / In Progress',
  },
  progress: {
    label: 'Segmented Progress',
    placeholder: '0 / 4 segments (0%)',
  },
  dueDateTime: {
    label: 'Due Date & Due Time',
    placeholder: 'Select due date and time',
  },
  betweenAlerts: {
    label: 'Between Alerts (Optional)',
    placeholder: 'e.g., Every 15 mins between due date and reminder alert',
  },
  reminderDateTime: {
    label: 'Reminder Date & Time',
    placeholder: 'Optional reminder schedule',
  },
  ringtoneTags: {
    label: 'Reminder Ringtone & Tags',
    placeholder: 'Classic Chime · Design UI/UX, Frontend',
  },
  attachmentsAssignees: {
    label: 'Attachments & Assignees',
    placeholder: 'Attach files (0) · e.g., Alex, Taylor',
  },
};

const ALL_FIELDS: QuickAddFieldId[] = [...DEFAULT_FORM_ORDER];

const getFieldMeta = (
  id: QuickAddFieldId,
  customFields: CustomQuickAddField[]
): { label: string; placeholder: string; required?: boolean; customType?: 'text' | 'number' } => {
  if (id in QUICK_ADD_FIELD_META) {
    return QUICK_ADD_FIELD_META[id];
  }
  const custom = customFields.find((f) => f.id === id);
  if (custom) {
    return {
      label: custom.label,
      placeholder: custom.placeholder,
      customType: custom.type,
    };
  }
  return { label: id, placeholder: id };
};

const DraggablePlaceholderItem: React.FC<{
  id: QuickAddFieldId;
  customFields: CustomQuickAddField[];
  inForm: boolean;
  onAdd: (id: QuickAddFieldId) => void;
  onDeleteCustom?: (id: string) => void;
}> = ({ id, customFields, inForm, onAdd, onDeleteCustom }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `palette-${id}`,
    data: { source: 'palette', fieldId: id },
  });

  const meta = getFieldMeta(id, customFields);
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs transition-all cursor-grab active:cursor-grabbing select-none touch-none ${
        isDragging
          ? 'opacity-60 ring-2 ring-black dark:ring-white z-20'
          : 'border-zinc-200/80 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/70 hover:border-zinc-400 dark:hover:border-zinc-600'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <GripVertical className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100 block truncate">
              {meta.label}
            </span>
            {meta.customType && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold uppercase bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 shrink-0">
                {meta.customType === 'number' ? <Hash className="w-2.5 h-2.5" /> : <Type className="w-2.5 h-2.5" />}
                {meta.customType}
              </span>
            )}
          </div>
          <span className="text-[10px] text-zinc-400 block truncate">{meta.placeholder}</span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {meta.customType && onDeleteCustom && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onDeleteCustom(id)}
            className="p-1 rounded-full text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
            title="Delete custom field"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
        {!inForm ? (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onAdd(id)}
            className="p-1 rounded-full bg-black text-white dark:bg-white dark:text-black shrink-0 hover:opacity-80"
            title="Add to form"
          >
            <Plus className="w-3 h-3" />
          </button>
        ) : (
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 shrink-0">
            Added
          </span>
        )}
      </div>
    </div>
  );
};

const SortableFormFieldItem: React.FC<{
  id: QuickAddFieldId;
  customFields: CustomQuickAddField[];
  index: number;
  onRemove: (id: QuickAddFieldId) => void;
}> = ({ id, customFields, index, onRemove }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  const meta = getFieldMeta(id, customFields);
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`flex items-center justify-between gap-2.5 p-3 rounded-2xl border transition-all cursor-grab active:cursor-grabbing select-none touch-none ${
        isDragging
          ? 'opacity-50 ring-2 ring-black dark:ring-white bg-zinc-100 dark:bg-zinc-900'
          : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/60 hover:border-black/40 dark:hover:border-white/40'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-5 h-5 rounded-full bg-black text-white dark:bg-white dark:text-black text-[10px] font-bold flex items-center justify-center shrink-0">
          {index + 1}
        </span>
        <GripVertical className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
        <div className="min-w-0">
          <span className="text-xs font-bold text-black dark:text-white block truncate">
            {meta.label}
          </span>
          <span className="text-[10px] text-zinc-400 block truncate">{meta.placeholder}</span>
        </div>
      </div>

      {!meta.required && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onRemove(id)}
          className="p-1 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black shrink-0"
          title="Remove from form"
        >
          <Minus className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};

interface QuickAddFormCustomizerProps {
  formOrder: QuickAddFieldId[];
  customFields?: CustomQuickAddField[];
  onSaveFormOrder: (order: QuickAddFieldId[], customFields: CustomQuickAddField[]) => void;
  onResetFormOrder: () => void;
}

export const QuickAddFormCustomizer: React.FC<QuickAddFormCustomizerProps> = ({
  formOrder,
  customFields = [],
  onSaveFormOrder,
  onResetFormOrder,
}) => {
  const [draftOrder, setDraftOrder] = useState<QuickAddFieldId[]>(
    formOrder.length > 0 ? formOrder : DEFAULT_FORM_ORDER
  );
  const [draftCustomFields, setDraftCustomFields] = useState<CustomQuickAddField[]>(customFields);
  const [showCustomCreator, setShowCustomCreator] = useState(false);
  const [customType, setCustomType] = useState<'text' | 'number'>('text');
  const [customPlaceholder, setCustomPlaceholder] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
  );

  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: 'form-alignment-dropzone' });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    if (activeId.startsWith('palette-')) {
      const fieldId = activeId.replace('palette-', '') as QuickAddFieldId;
      if (!draftOrder.includes(fieldId)) {
        const overIndex = draftOrder.indexOf(over.id as QuickAddFieldId);
        if (overIndex >= 0) {
          const next = [...draftOrder];
          next.splice(overIndex, 0, fieldId);
          setDraftOrder(next);
        } else {
          setDraftOrder([...draftOrder, fieldId]);
        }
      }
      return;
    }

    if (active.id !== over.id && draftOrder.includes(over.id as QuickAddFieldId)) {
      const oldIndex = draftOrder.indexOf(active.id as QuickAddFieldId);
      const newIndex = draftOrder.indexOf(over.id as QuickAddFieldId);
      if (oldIndex !== -1 && newIndex !== -1) {
        setDraftOrder(arrayMove(draftOrder, oldIndex, newIndex));
      }
    }
  };

  const handleAddField = (id: QuickAddFieldId) => {
    if (!draftOrder.includes(id)) {
      setDraftOrder([...draftOrder, id]);
    }
  };

  const handleRemoveField = (id: QuickAddFieldId) => {
    if (id === 'taskName') return;
    setDraftOrder(draftOrder.filter((f) => f !== id));
  };

  const handleSave = () => {
    onSaveFormOrder(draftOrder, draftCustomFields);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2200);
  };

  const handleReset = () => {
    setDraftOrder([...DEFAULT_FORM_ORDER]);
    setDraftCustomFields([]);
    setShowCustomCreator(false);
    setCustomPlaceholder('');
    onResetFormOrder();
  };

  const handleCreateCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customPlaceholder.trim();
    if (!trimmed) return;
    const newField: CustomQuickAddField = {
      id: `custom_${Date.now()}`,
      type: customType,
      label: trimmed,
      placeholder: trimmed,
    };
    setDraftCustomFields((prev) => [...prev, newField]);
    setCustomPlaceholder('');
    setShowCustomCreator(false);
  };

  const handleDeleteCustomField = (id: string) => {
    setDraftCustomFields((prev) => prev.filter((f) => f.id !== id));
    setDraftOrder((prev) => prev.filter((f) => f !== id));
  };

  const paletteFieldIds: QuickAddFieldId[] = [
    ...ALL_FIELDS,
    ...draftCustomFields.map((f) => f.id),
  ];

  return (
    <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-black dark:text-white">
            Customize Create & Edit Task Form Alignment
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Drag or long-press placeholders from the left into the right-side form layout to arrange your custom order.
          </p>
        </div>
        {savedBanner && (
          <span className="inline-flex items-center gap-1 rounded-full bg-black text-white dark:bg-white dark:text-black px-3 py-1 text-[11px] font-semibold">
            <Check className="w-3 h-3" />
            Custom Form Saved
          </span>
        )}
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* Left Side: All Placeholders */}
          <div className="space-y-2 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
              All Form Placeholders (Drag or +)
            </p>
            <div className="space-y-2">
              {paletteFieldIds.map((fieldId) => (
                <DraggablePlaceholderItem
                  key={fieldId}
                  id={fieldId}
                  customFields={draftCustomFields}
                  inForm={draftOrder.includes(fieldId)}
                  onAdd={handleAddField}
                  onDeleteCustom={handleDeleteCustomField}
                />
              ))}
            </div>

            {/* Bottom Custom Field Icon / Creator */}
            <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800/80">
              {!showCustomCreator ? (
                <button
                  type="button"
                  onClick={() => setShowCustomCreator(true)}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:border-black dark:hover:border-white hover:bg-white/80 dark:hover:bg-zinc-900/70 transition-all"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Custom Field (Number / Text)</span>
                </button>
              ) : (
                <form
                  onSubmit={handleCreateCustomField}
                  className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200">
                      Add Custom Placeholder
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowCustomCreator(false)}
                      className="p-1 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Type Option: Text or Number */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCustomType('text')}
                      className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
                        customType === 'text'
                          ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                          : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      <Type className="w-3.5 h-3.5" />
                      Text
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomType('number')}
                      className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all ${
                        customType === 'number'
                          ? 'bg-black text-white border-black dark:bg-white dark:text-black dark:border-white'
                          : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      <Hash className="w-3.5 h-3.5" />
                      Number
                    </button>
                  </div>

                  {/* Placeholder Name Input */}
                  <input
                    type="text"
                    value={customPlaceholder}
                    onChange={(e) => setCustomPlaceholder(e.target.value)}
                    placeholder="Placeholder name (e.g., Story Points)"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-black dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-black dark:focus:ring-white"
                    autoFocus
                  />

                  <button
                    type="submit"
                    disabled={!customPlaceholder.trim()}
                    className="w-full py-2 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-semibold disabled:opacity-40 hover:opacity-90 transition-opacity"
                  >
                    Add to Left Side
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right Side: Custom Form Alignment */}
          <div
            ref={setDropRef}
            className={`space-y-2 rounded-2xl border p-3.5 transition-colors min-h-[260px] ${
              isOver
                ? 'border-black dark:border-white bg-zinc-100/80 dark:bg-zinc-900/80'
                : 'border-zinc-200/80 dark:border-zinc-800 bg-white/70 dark:bg-zinc-950/60'
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
              Task Form Alignment ({draftOrder.length} fields)
            </p>
            <SortableContext items={draftOrder} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {draftOrder.map((fieldId, idx) => (
                  <SortableFormFieldItem
                    key={fieldId}
                    id={fieldId}
                    customFields={draftCustomFields}
                    index={idx}
                    onRemove={handleRemoveField}
                  />
                ))}
              </div>
            </SortableContext>
          </div>
        </div>
      </DndContext>

      {/* Under Section: Reset & Save Buttons */}
      <div className="flex items-center justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-black text-white dark:bg-white dark:text-black text-xs font-semibold shadow-xs hover:opacity-90 active:scale-95 transition-all"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save</span>
        </button>
      </div>
    </div>
  );
};
