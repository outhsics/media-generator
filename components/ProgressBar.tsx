'use client';

interface ProgressBarProps {
  progress: number;
  label?: string;
  showPercentage?: boolean;
  color?: 'blue' | 'green' | 'purple';
}

export default function ProgressBar({
  progress,
  label,
  showPercentage = true,
  color = 'blue',
}: ProgressBarProps) {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-emerald-500',
    purple: 'bg-purple-500',
  };

  const bgColorClasses = {
    blue: 'shadow-blue-500/30',
    green: 'shadow-emerald-500/30',
    purple: 'shadow-purple-500/30',
  };

  return (
    <div className="w-full">
      {label && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-slate-300">{label}</span>
          {showPercentage && (
            <span className="text-sm text-slate-400">{Math.round(progress)}%</span>
          )}
        </div>
      )}
      <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full ${colorClasses[color]} transition-all duration-300 rounded-full shadow-lg ${
            bgColorClasses[color]
          }`}
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    </div>
  );
}
