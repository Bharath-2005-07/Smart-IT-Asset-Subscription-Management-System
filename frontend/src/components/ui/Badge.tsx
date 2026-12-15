type Tone = "emerald" | "indigo" | "amber" | "rose" | "slate";

const TONE_CLASSES: Record<Tone, string> = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
  rose: "bg-rose-50 text-rose-700 ring-rose-600/20",
  slate: "bg-slate-100 text-slate-700 ring-slate-600/20",
};

export function Badge({ label, tone = "slate" }: { label: string; tone?: Tone }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}

export function statusTone(status: string): Tone {
  switch (status) {
    case "Active":
    case "Available":
      return "emerald";
    case "Assigned":
      return "indigo";
    case "Under Maintenance":
    case "Expired":
      return "amber";
    case "Inactive":
    case "Retired":
    case "Cancelled":
      return "rose";
    default:
      return "slate";
  }
}
