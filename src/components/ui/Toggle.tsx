import { forwardRef, InputHTMLAttributes, useId, ChangeEvent } from 'react';
import { clsx } from 'clsx';

interface ToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'onChange'> {
  label?: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg';
  onChange?: (checked: boolean) => void;
}

export const Toggle = forwardRef<HTMLInputElement, ToggleProps>(
  ({ label, description, size = 'md', className = '', id: providedId, onChange, ...props }, ref) => {
    const generatedId = useId();
    const id = providedId || generatedId;

    const sizeClasses = {
      sm: 'h-5 w-9',
      md: 'h-6 w-11',
      lg: 'h-7 w-13',
    };

    const thumbSizeClasses = {
      sm: 'h-3.5 w-3.5',
      md: 'h-4 w-4',
      lg: 'h-5 w-5',
    };

    const thumbTranslateClasses = {
      sm: 'translate-x-4',
      md: 'translate-x-5',
      lg: 'translate-x-6',
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
      if (onChange) {
        onChange(e.target.checked);
      }
    };

    return (
      <div className={clsx('flex items-start gap-3', className)}>
        <div className="relative flex items-center">
          <input
            ref={ref}
            type="checkbox"
            id={id}
            className="sr-only peer"
            onChange={handleChange}
            {...props}
          />
          <div
            className={clsx(
              'toggle-track relative rounded-full transition-colors duration-200',
              sizeClasses[size],
              'peer-checked:bg-primary-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-500 peer-focus:ring-offset-2 dark:peer-focus:ring-offset-slate-950'
            )}
            aria-hidden="true"
          >
            <span
              className={clsx(
                'toggle-thumb absolute top-1/2 left-1 bg-white rounded-full shadow-lg transition-transform duration-200',
                thumbSizeClasses[size],
                '-translate-y-1/2',
                'peer-checked:' + thumbTranslateClasses[size]
              )}
              aria-hidden="true"
            />
          </div>
        </div>
        {(label || description) && (
          <div className="pt-1 min-w-0">
            {label && (
              <label htmlFor={id} className="font-medium text-slate-900 dark:text-slate-100 cursor-pointer select-none">
                {label}
              </label>
            )}
            {description && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>
            )}
          </div>
        )}
      </div>
    );
  }
);

Toggle.displayName = 'Toggle';