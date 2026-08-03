/**
 * Badge — small status pill. Statuses map to semantic colors; anything
 * not in the map falls back to a neutral slate badge.
 */
const STATUS_STYLES = {
  PLACED: 'bg-slate-100 text-slate-700',
  CONFIRMED: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200',
  PREPARING: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  READY_FOR_PICKUP: 'bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-200',
  OUT_FOR_DELIVERY: 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200',
  DELIVERED: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  CANCELLED: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
  ASSIGNED: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200',
  EN_ROUTE: 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200',
  AVAILABLE: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  BUSY: 'bg-slate-100 text-slate-600',
};

export function Badge({ status, children }) {
  const cls = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize ${cls}`}
    >
      {(children ?? status ?? '').toString().replaceAll('_', ' ').toLowerCase()}
    </span>
  );
}
