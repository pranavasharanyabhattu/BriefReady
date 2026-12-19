import React from 'react';
import { CheckCircle2, AlertTriangle, HelpCircle, Ban } from 'lucide-react';
const STATUS_META = {
  confirmed: {
    label: 'Confirmed',
    Icon: CheckCircle2
  },
  unclear: {
    label: 'Unclear',
    Icon: AlertTriangle
  },
  missing: {
    label: 'Missing',
    Icon: HelpCircle
  },
  excluded: {
    label: 'Excluded',
    Icon: Ban
  }
};
export default function StatusBadge({
  status
}) {
  const meta = STATUS_META[status] || STATUS_META.missing;
  const {
    Icon,
    label
  } = meta;
  return <span className={`status-badge status-badge--${status}`}>
      <Icon size={13} aria-hidden="true" />
      <span>{label}</span>
    </span>;
}
