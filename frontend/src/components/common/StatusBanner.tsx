import { AlertCircle, CheckCircle2 } from 'lucide-react';

interface StatusBannerProps {
  variant: 'success' | 'error';
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}

/**
 * Accessible alert/status banner shared across box-office views.
 */
export function StatusBanner({
  variant,
  message,
  onRetry,
  onDismiss,
}: StatusBannerProps) {
  const isError = variant === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
        isError
          ? 'border-red-200 bg-red-50 text-red-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-900'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isError ? (
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
        )}
        <span>{message}</span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
          >
            Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className={`text-xs font-semibold hover:underline cursor-pointer ${
              isError ? 'text-red-700' : 'text-emerald-800'
            }`}
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
