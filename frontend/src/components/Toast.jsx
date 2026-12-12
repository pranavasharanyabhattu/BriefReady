import React from 'react';
import { AlertCircle, Check, Info } from 'lucide-react';
export default function Toast({
  toast
}) {
  const normalized = typeof toast === 'string' ? toast ? {
    message: toast,
    tone: 'success'
  } : null : toast;
  const Icon = normalized?.tone === 'error' ? AlertCircle : normalized?.tone === 'info' ? Info : Check;
  return <div className="toast-region" aria-live="polite" aria-atomic="true">
      {normalized?.message && <div className={`toast toast--${normalized.tone || 'success'}`} role="status">
          <Icon size={16} aria-hidden="true" />
          <span>{normalized.message}</span>
        </div>}
    </div>;
}
