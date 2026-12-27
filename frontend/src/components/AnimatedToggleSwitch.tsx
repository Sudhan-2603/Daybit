import React from 'react';
import { Check, X } from 'lucide-react';

interface AnimatedToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label?: string;
}

export const AnimatedToggleSwitch: React.FC<AnimatedToggleSwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  label,
}) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
      className={`inline-flex items-center gap-2.5 select-none ${
        disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <span
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300 ease-out border ${
          checked
            ? 'bg-[#22e03a] border-[#1bc931] shadow-[0_2px_10px_rgba(34,224,58,0.28)]'
            : 'bg-zinc-200/90 dark:bg-zinc-800 border-zinc-300/80 dark:border-zinc-700 shadow-inner'
        }`}
      >
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-md transition-all duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] ${
            checked ? 'translate-x-5 rotate-0' : 'translate-x-0 -rotate-90'
          }`}
        >
          {checked ? (
            <Check className="h-3.5 w-3.5 text-[#1bc931] stroke-[3] transition-transform duration-200 scale-100" />
          ) : (
            <X className="h-3.5 w-3.5 text-zinc-400 stroke-[3] transition-transform duration-200 scale-100" />
          )}
        </span>
      </span>
      {label && (
        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
          {label}
        </span>
      )}
    </button>
  );
};
