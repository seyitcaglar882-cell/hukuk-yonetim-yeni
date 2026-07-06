import {
  caseStatusLabels,
  taskStatusLabels,
  taskPriorityLabels,
  eventTypeLabels,
} from "@/lib/labels";

export function CaseStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    OPEN: "bg-emerald-100 text-emerald-800",
    CLOSED: "bg-slate-200 text-slate-600",
    SUSPENDED: "bg-amber-100 text-amber-800",
  };
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status] ?? ""}`}>
      {caseStatusLabels[status] ?? status}
    </span>
  );
}

export function TaskStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: "bg-amber-100 text-amber-800",
    IN_PROGRESS: "bg-blue-100 text-blue-800",
    DONE: "bg-emerald-100 text-emerald-800",
  };
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status] ?? ""}`}>
      {taskStatusLabels[status] ?? status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    LOW: "bg-slate-100 text-slate-600",
    MEDIUM: "bg-blue-100 text-blue-700",
    HIGH: "bg-red-100 text-red-700",
  };
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[priority] ?? ""}`}>
      {taskPriorityLabels[priority] ?? priority}
    </span>
  );
}

export function EventTypeBadge({ type }: { type: string }) {
  const styles: Record<string, string> = {
    DURUSMA: "bg-navy-100 text-navy-800",
    KESIF: "bg-purple-100 text-purple-800",
    TOPLANTI: "bg-teal-100 text-teal-800",
    SURE: "bg-red-100 text-red-700",
    DIGER: "bg-slate-100 text-slate-600",
  };
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[type] ?? ""}`}>
      {eventTypeLabels[type] ?? type}
    </span>
  );
}

export function DeadlineBadge({ label, days }: { label: string; days: number }) {
  const style =
    days < 0 ? "bg-red-100 text-red-700" : days <= 3 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600";
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style}`}>
      {label}
    </span>
  );
}
