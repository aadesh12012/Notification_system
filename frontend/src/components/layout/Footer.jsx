/**
 * Minimal footer — mostly here to demonstrate a complete page chrome,
 * without competing visually with the dashboard content above it.
 */
export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 py-5 text-xs text-slate-400 sm:flex-row">
        <p>© {new Date().getFullYear()} QuickEats. Built for demo purposes.</p>
        <p>Event-driven order &amp; delivery notifications, powered by Kafka.</p>
      </div>
    </footer>
  );
}
