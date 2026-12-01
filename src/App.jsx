import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext.jsx';
import { StoreLayout } from './components/StoreLayout.jsx';
import { AdminDashboard, AdminLoginPage } from './pages/AdminPages.jsx';
import {
  BagPage,
  CatalogPage,
  CheckoutPage,
  CustomerLogin,
  CustomerRegister,
  HomePage,
  NotFoundPage,
  OrderDetailPage,
  OrdersPage,
  ProductPage,
} from './pages/StorePages.jsx';

function CustomerRoutes() {
  const { account, accountType, sessionReady } = useStore();
  const location = useLocation();
  if (!sessionReady) return <main className="empty-page"><p>Checking your account…</p></main>;
  if (!account || accountType !== 'customer') {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return <Outlet />;
}

function AdminRoutes() {
  const { account, accountType, sessionReady } = useStore();
  if (!sessionReady) return <main className="empty-page"><p>Checking your admin session…</p></main>;
  if (!account || accountType !== 'admin') return <Navigate to="/admin/login" replace />;
  return <Outlet />;
}

function CheckoutRoute() {
  const { account, accountType, isDemo } = useStore();
  const location = useLocation();
  if (!isDemo && (!account || accountType !== 'customer')) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return <CheckoutPage />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route index element={<HomePage />} />
        <Route path="fashion" element={<CatalogPage category="Fashion" />} />
        <Route path="electronics" element={<CatalogPage category="Electronics" />} />
        <Route path="search" element={<CatalogPage />} />
        <Route path="products/:id" element={<ProductPage />} />
        <Route path="bag" element={<BagPage />} />
        <Route path="checkout" element={<CheckoutRoute />} />
        <Route path="login" element={<CustomerLogin />} />
        <Route path="register" element={<CustomerRegister />} />
        <Route element={<CustomerRoutes />}>
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:id" element={<OrderDetailPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="admin/login" element={<AdminLoginPage />} />
      <Route element={<AdminRoutes />}>
        <Route path="admin" element={<AdminDashboard />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </StoreProvider>
  );
}

export default App;
