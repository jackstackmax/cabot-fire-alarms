import { AlertCircle, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { ComplianceStatus, FaultSeverity, FaultStatus, InquiryStatus, VisitStatus } from '../types/portal';

type StatusValue = ComplianceStatus | VisitStatus | FaultSeverity | FaultStatus | InquiryStatus;

export function ComplianceBadge({ status }: { status: StatusValue }) {
  const isPositive =
    status === 'Compliant' ||
    status === 'Completed' ||
    status === 'Resolved' ||
    status === 'Converted';

  const isWarning =
    status === 'Due Soon' ||
    status === 'Scheduled' ||
    status === 'Confirmed' ||
    status === 'In Progress' ||
    status === 'Minor Fault' ||
    status === 'Engineer Assigned' ||
    status === 'Survey Booked' ||
    status === 'Quoted';

  const isDanger =
    status === 'Overdue' ||
    status === 'Remedial Required' ||
    status === 'Urgent Fault' ||
    status === 'System Offline' ||
    status === 'Open';

  if (isPositive) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (isDanger) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap shrink-0">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  if (isWarning) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{status}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
