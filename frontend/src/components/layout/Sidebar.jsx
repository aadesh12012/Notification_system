import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/customers', label: 'Customers', icon: UsersIcon },
  { to: '/orders', label: 'Orders', icon: OrdersIcon },
  { to: '/delivery', label: 'Delivery', icon: DeliveryIcon },
  { to: '/notifications', label: 'Notifications', icon: BellIcon },
];

/**
 * Responsive sidebar: a fixed column on large screens, and a slide-over
 * drawer (with backdrop) on small/medium screens, controlled by `open`.
 */
export function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-slate-200 bg-white pt-16 transition-transform duration-200 ease-out lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:translate-x-0 lg:pt-0
          ${open ? 'translate-x-0' : '-translate-x-full'}`}
        aria-label="Primary navigation"
      >
        <nav className="flex h-full flex-col gap-1 p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-200 ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}

function UsersIcon(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" {...props}>
      <path d="M10 9a3 3 0 100-6 3 3 0 000 6zM6 8a2 2 0 100-4 2 2 0 000 4zM1.5 12.5c0-1.79 2.239-3.5 4.5-3.5.844 0 1.628.234 2.291.634A5.978 5.978 0 007 12.5V14h-5.5v-1.5zM16 8a2 2 0 100-4 2 2 0 000 4z" />
      <path d="M14 9c-.884 0-1.71.252-2.4.687A6.98 6.98 0 0113 12.5V14h5v-1.5c0-1.79-2.239-3.5-4-3.5zM10 10c-2.21 0-6 1.343-6 4v1h12v-1c0-2.657-3.79-4-6-4z" />
    </svg>
  );
}

function OrdersIcon(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" {...props}>
      <path
        fillRule="evenodd"
        d="M5 2a1 1 0 00-1 1v1H3a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H6V3a1 1 0 00-1-1zm0 6a1 1 0 000 2h10a1 1 0 100-2H5z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function DeliveryIcon(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" {...props}>
      <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
      <path d="M3 4a1 1 0 00-1 1v7a2 2 0 002 2h.05a2.5 2.5 0 014.9 0h3.1a2.5 2.5 0 014.9 0H17a1 1 0 001-1V9.5a1 1 0 00-.2-.6l-2.1-2.8A1 1 0 0015 5.7V5a1 1 0 00-1-1H3z" />
    </svg>
  );
}

function BellIcon(props) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" {...props}>
      <path
        fillRule="evenodd"
        d="M10 2a6 6 0 00-6 6c0 1.887-.454 3.665-1.257 5.234a.75.75 0 00.515 1.076 32.91 32.91 0 003.256.508 3.5 3.5 0 006.972 0 32.903 32.903 0 003.256-.508.75.75 0 00.515-1.076A11.448 11.448 0 0116 8a6 6 0 00-6-6zM8.05 14.943a33.54 33.54 0 003.9 0 2 2 0 01-3.9 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}
