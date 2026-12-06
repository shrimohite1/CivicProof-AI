import { getStatusBadgeClass, getSeverityBadgeClass } from '../utils/formatters.js';

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClass(
        status
      )}`}
    >
      {status}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getSeverityBadgeClass(
        severity
      )}`}
    >
      {severity}
    </span>
  );
}
