import { lazy, Suspense, useCallback, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { SessionProvider } from './context/SessionContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { AppLayout } from './layouts/AppLayout';
import { SkeletonRows } from './components/ui/Skeleton';

// Route-level code splitting: each page is only downloaded when visited.
const CustomersPage = lazy(() => import('./pages/CustomersPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const DeliveryPage = lazy(() => import('./pages/DeliveryPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageFallback() {
  return (
    <div className="py-4">
      <SkeletonRows count={4} className="h-16" />
    </div>
  );
}

function AppRoutes({ liveNotifications }) {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/customers" replace />} />
        <Route
          path="customers"
          element={
            <Suspense fallback={<PageFallback />}>
              <CustomersPage />
            </Suspense>
          }
        />
        <Route
          path="orders"
          element={
            <Suspense fallback={<PageFallback />}>
              <OrdersPage />
            </Suspense>
          }
        />
        <Route
          path="delivery"
          element={
            <Suspense fallback={<PageFallback />}>
              <DeliveryPage />
            </Suspense>
          }
        />
        <Route
          path="notifications"
          element={
            <Suspense fallback={<PageFallback />}>
              <NotificationsPage liveNotifications={liveNotifications} />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <Suspense fallback={<PageFallback />}>
              <NotFoundPage />
            </Suspense>
          }
        />
      </Route>
    </Routes>
  );
}

function SessionAwareApp() {
  const pushToast = useToast();
  const [liveNotifications, setLiveNotifications] = useState([]);

  const handleNotification = useCallback(
    (notification) => {
      setLiveNotifications((prev) => [notification, ...prev].slice(0, 100));
      pushToast({ title: notification.title, message: notification.message });
    },
    [pushToast]
  );

  return (
    <SessionProvider onNotification={handleNotification}>
      <AppRoutes liveNotifications={liveNotifications} />
    </SessionProvider>
  );
}

function App() {
  return (
    <ToastProvider>
      <SessionAwareApp />
    </ToastProvider>
  );
}

export default App;
