import { clsx } from 'clsx';

interface ProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  showBackground?: boolean;
  backgroundColor?: string;
  foregroundColor?: string;
  className?: string;
  animate?: boolean;
  children?: React.ReactNode;
}

export function ProgressRing({
  percentage,
  size = 80,
  strokeWidth = 6,
  showBackground = true,
  backgroundColor,
  foregroundColor,
  className = '',
  animate = true,
  children,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  
  const clampedPercentage = Math.max(0, Math.min(100, percentage));
  
  // Determine color based on percentage
  const getColor = (pct: number) => {
    if (pct >= 78) return 'success';
    if (pct >= 75) return 'warning';
    return 'danger';
  };
  
  const color = getColor(clampedPercentage);
  const fgColor = foregroundColor || `var(--color-${color})`;

  return (
    <div className={clsx('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="progress-ring">
        {showBackground && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={backgroundColor || 'rgb(226 232 240)'}
            strokeWidth={strokeWidth}
            className="progress-ring-bg"
          />
        )}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={fgColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={animate ? offset : circumference}
          className={clsx('progress-ring-fill', animate && 'transition-all duration-700 ease-out')}
          style={{ strokeDashoffset: animate ? offset : circumference }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {children || (
          <span className={clsx('font-bold tabular-nums', {
            'text-2xl': size >= 100,
            'text-xl': size >= 80 && size < 100,
            'text-lg': size < 80,
          })}>
            {clampedPercentage.toFixed(1)}%
          </span>
        )}
      </div>
    </div>
  );
}

export function MiniProgressRing({ percentage, size = 40, strokeWidth = 4, ...props }: ProgressRingProps) {
  return <ProgressRing percentage={percentage} size={size} strokeWidth={strokeWidth} {...props} />;
}