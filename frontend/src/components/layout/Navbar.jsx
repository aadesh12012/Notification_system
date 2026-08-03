import { useSession } from '../../context/SessionContext';

/**
 * Top navbar — product identity, live connection indicator, and the
 * hamburger trigger for the mobile sidebar. Kept slim and sticky so it
 * never competes with page content for attention.
 */
export function Navbar({ onMenuClick }) {
  const { currentUser, connected } = useSession();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Toggle navigation menu"
            className="rounded-md p-2 text-slate-500 transition-colors duration-200 hover:bg-slate-100 lg:hidden"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
              <path
                fillRule="evenodd"
                d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 4.75zm0 5A.75.75 0 012.75 9h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 9.75zM2.75 14a.75.75 0 000 1.5h14.5a.75.75 0 000-1.5H2.75z"
                clipRule="evenodd"
              />
            </svg>
          </button>

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-4.5 w-4.5"
                aria-hidden="true"
              >
                <path d="M13.2 2.2a.75.75 0 01.55.93l-1.7 6.37h5.2a.75.75 0 01.58 1.23l-8.5 10.3a.75.75 0 01-1.32-.61l1.7-6.37H4.5a.75.75 0 01-.58-1.23l8.5-10.3a.75.75 0 01.78-.32z" />
              </svg>
            </div>
            <span className="hidden text-sm font-semibold tracking-tight text-slate-900 sm:inline">QuickEats</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className="flex items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-500"
            title={connected ? 'Connected to live notifications' : 'Not connected'}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-slate-300'}`}
              aria-hidden="true"
            />
            {connected ? 'Live' : 'Offline'}
          </span>

          <div className="hidden items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 sm:flex">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600">
              {currentUser ? currentUser.name.charAt(0).toUpperCase() : '?'}
            </span>
            <span className="text-xs font-medium text-slate-600">
              {currentUser ? currentUser.name : 'No active customer'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
