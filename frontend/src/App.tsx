import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ToastProvider } from "./components/ui/Toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LoadingSkeleton } from "./components/ui/StateViews";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { EmployeesPage } from "./pages/EmployeesPage";
import { AssetsListPage } from "./pages/AssetsListPage";
import { AssetCreatePage } from "./pages/AssetCreatePage";
import { AssetDetailPage } from "./pages/AssetDetailPage";
import { SubscriptionsListPage } from "./pages/SubscriptionsListPage";
import { SubscriptionCreatePage } from "./pages/SubscriptionCreatePage";
import { SubscriptionDetailPage } from "./pages/SubscriptionDetailPage";

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/employees" element={<EmployeesPage />} />
        <Route path="/assets" element={<AssetsListPage />} />
        <Route path="/assets/new" element={<AssetCreatePage />} />
        <Route path="/assets/:id" element={<AssetDetailPage />} />
        <Route path="/subscriptions" element={<SubscriptionsListPage />} />
        <Route path="/subscriptions/new" element={<SubscriptionCreatePage />} />
        <Route path="/subscriptions/:id" element={<SubscriptionDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
