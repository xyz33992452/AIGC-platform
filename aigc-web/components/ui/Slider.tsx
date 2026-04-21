'use client';

import { InputHTMLAttributes, forwardRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface SliderProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label?: string;
  error?: string;
  min: number;
  max: number;
  step?: number;
  showValue?: boolean;
  unit?: string;
  value: number;
  onChange: (value: number) => void;
}

const Slider = forwardRef<HTMLInputElement, SliderProps>(
  ({ className, label, error, min, max, step = 1, showValue = true, unit = '', value, onChange, ...props }, ref) => {
    const [isDragging, setIsDragging] = useState(false);

    const percentage = ((value - min) / (max - min)) * 100;

    return (
      <div className="w-full">
        {(label || showValue) && (
          <div className="flex items-center justify-between mb-1.5">
            {label && (
              <label className="text-sm font-medium text-text-primary">
                {label}
              </label>
            )}
            {showValue && (
              <span className="text-sm font-medium text-primary">
                {value}{unit}
              </span>
            )}
          </div>
        )}
        <div className="relative">
          <input
            ref={ref}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            onMouseDown={() => setIsDragging(true)}
            onMouseUp={() => setIsDragging(false)}
            className={cn(
              'w-full h-2 rounded-full appearance-none cursor-pointer',
              'bg-gray-200',
              className
            )}
            style={{
              background: `linear-gradient(to right, #2E75B6 0%, #2E75B6 ${percentage}%, #E2E8F0 ${percentage}%, #E2E8F0 100%)`,
            }}
            {...props}
          />
        </div>
        {error && (
          <p className="mt-1 text-sm text-error">{error}</p>
        )}
      </div>
    );
  }
);

Slider.displayName = 'Slider';

export default Slider;
