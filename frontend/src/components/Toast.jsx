import { useEffect } from 'react';
import { IconCheckCircle, IconAlertCircle, IconX } from './Icons';

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => {
      onClose();
    }, 3600);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div className={`toast ${isError ? 'toast-error' : 'toast-success'}`} role="status">
      <span className="toast-icon">
        {isError ? <IconAlertCircle size={18} /> : <IconCheckCircle size={18} />}
      </span>
      <span className="toast-message">{toast.message}</span>
      <button type="button" className="toast-close" onClick={onClose} aria-label="Dismiss notification">
        <IconX size={15} />
      </button>
    </div>
  );
}
