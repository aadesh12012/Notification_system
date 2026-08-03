/**
 * Skeleton — a neutral placeholder block used while data is loading,
 * so lists/tables don't pop in abruptly once the request resolves.
 */
export function Skeleton({ className = '' }) {
  return <div className={`animate-skeleton rounded-md bg-slate-200 ${className}`} aria-hidden="true" />;
}

export function SkeletonRows({ count = 3, className = 'h-14' }) {
  return (
    <div className="space-y-2" role="status" aria-label="Loading content">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={`w-full ${className}`} />
      ))}
    </div>
  );
}
