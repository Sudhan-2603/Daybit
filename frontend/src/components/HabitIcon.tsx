import React from 'react';
import {
  Droplets,
  Activity,
  BookOpen,
  Heart,
  Dumbbell,
  PenTool,
  Target,
  Moon,
  Leaf,
  Brain,
} from 'lucide-react';

export interface HabitIconOption {
  key: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}

export const HABIT_ICON_OPTIONS: HabitIconOption[] = [
  { key: 'target', label: 'Target', Icon: Target },
  { key: 'droplets', label: 'Water', Icon: Droplets },
  { key: 'activity', label: 'Run', Icon: Activity },
  { key: 'book', label: 'Read', Icon: BookOpen },
  { key: 'heart', label: 'Wellness', Icon: Heart },
  { key: 'dumbbell', label: 'Workout', Icon: Dumbbell },
  { key: 'pen', label: 'Write', Icon: PenTool },
  { key: 'moon', label: 'Sleep', Icon: Moon },
  { key: 'leaf', label: 'Healthy', Icon: Leaf },
  { key: 'brain', label: 'Focus', Icon: Brain },
];

const LEGACY_MAP: Record<string, string> = {
  '💧': 'droplets',
  '🏃': 'activity',
  '📚': 'book',
  '🧘': 'heart',
  '💪': 'dumbbell',
  '✍️': 'pen',
  '🎯': 'target',
  '🛌': 'moon',
  '🥗': 'leaf',
  '🧠': 'brain',
};

export const HabitIcon: React.FC<{
  name: string;
  className?: string;
  color?: string;
}> = ({ name, className = 'w-4 h-4', color }) => {
  const normalized = LEGACY_MAP[name] || name;
  const found = HABIT_ICON_OPTIONS.find((opt) => opt.key === normalized);
  const Icon = found ? found.Icon : Target;
  return (
    <span style={color ? { color } : undefined} className="inline-flex items-center justify-center">
      <Icon className={className} />
    </span>
  );
};
