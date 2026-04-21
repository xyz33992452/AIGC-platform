import { ButtonHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'md', loading, disabled, children, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center rounded-[6px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:outline-1 focus-visible:outline-white/30 focus-visible:outline-offset-2 disabled:opacity-40 disabled:cursor-not-allowed';

    const variants = {
      default:
        'bg-transparent text-runway-white border border-runway-border hover:bg-runway-surface',
      primary:
        'bg-runway-white text-runway-black hover:bg-runway-cloud',
      ghost:
        'bg-transparent text-runway-slate hover:text-runway-white border-0',
      danger:
        'bg-red-500/[0.10] text-red-400 border border-red-500/[0.20] hover:bg-red-500/[0.20] hover:text-red-300',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-[12px]',
      md: 'px-4 py-2 text-[14px]',
      lg: 'px-5 py-2.5 text-[16px]',
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg
            className="animate-spin -ml-1 mr-2 h-3.5 w-3.5"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
