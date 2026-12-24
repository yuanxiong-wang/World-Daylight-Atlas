import { motion, useReducedMotion } from 'motion/react';
import { useId } from 'react';

const spring = { type: 'spring' as const, stiffness: 245, damping: 36, mass: 1.2 };

export function SegmentedControl<T extends string>({ value, onChange, options, label }: {
  value: T;
  onChange: (value: T) => void;
  label: string;
  options: readonly { value: T; label: string }[];
}) {
  const layoutId = useId();
  const reduce = useReducedMotion();
  return (
    <div role="group" aria-label={label} className="atlas-segment">
      {options.map(option => {
        const selected = option.value === value;
        return (
          <button key={option.value} type="button" aria-pressed={selected} onClick={() => onChange(option.value)}
            className="atlas-segment-option press">
            {selected && (
              <motion.span aria-hidden="true" layoutId={layoutId} className="atlas-segment-indicator"
                transition={reduce ? { duration: 0 } : spring} />
            )}
            <span className="relative z-10">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
