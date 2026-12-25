'use client';

import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40">
      <div
        className="bg-white rounded-t-2xl sm:rounded-2xl shadow-xl w-full max-w-sm p-6"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 bg-red-100 rounded-full">
            <AlertTriangle className="text-red-600" size={20} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">{title}</h3>
            <p className="text-sm text-gray-600 mt-1">{message}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] px-4 py-2.5 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] px-4 py-2.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface AlertBannerProps {
  message: string;
  variant?: 'warning' | 'error';
  onDismiss?: () => void;
}

export function AlertBanner({ message, variant = 'warning', onDismiss }: AlertBannerProps) {
  const styles =
    variant === 'error'
      ? 'bg-red-50 border-red-200 text-red-800'
      : 'bg-amber-50 border-amber-200 text-amber-900';

  return (
    <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border ${styles}`}>
      <div className="flex items-center gap-2 text-sm font-medium">
        <AlertTriangle size={18} className="shrink-0" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="p-1 hover:opacity-70" aria-label="Cerrar">
          <X size={18} />
        </button>
      )}
    </div>
  );
}
