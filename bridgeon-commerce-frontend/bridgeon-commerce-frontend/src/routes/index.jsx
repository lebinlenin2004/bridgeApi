import { Route, Routes } from "react-router-dom";
import { ProtectedRoute, PublicOnlyRoute, RootRedirect } from "./guards";
import { ROLES } from "@/utils/roles";

import AuthLayout from "@/layouts/AuthLayout";
import AdminLayout from "@/layouts/AdminLayout";
import UserLayout from "@/layouts/UserLayout";

import LoginPage from "@/pages/auth/LoginPage";
import RegisterPage from "@/pages/auth/RegisterPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
import NotFoundPage from "@/pages/NotFoundPage";

import UserOverviewPage from "@/pages/user/OverviewPage";
import DocumentationPage from "@/pages/user/DocumentationPage";
import { ProfilePage, UsagePage } from "@/pages/user/DashboardPages";
import { AdminDashboard, ProductsPage, ProductEditor, CategoriesPage, UsersPage, AnalyticsPage, SettingsPage } from "@/pages/admin/AdminPages";
import { ComingSoon } from "@/components/common/ComingSoon";

const soon = (title, description, phase) => <ComingSoon title={title} description={description} phase={phase} />;

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      <Route element={<PublicOnlyRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role={ROLES.USER} />}>
        <Route element={<UserLayout />}>
          <Route path="/dashboard" element={<UserOverviewPage />} />
          <Route path="/dashboard/documentation" element={<DocumentationPage />} />
          <Route path="/dashboard/api-keys" element={soon("API keys", "Manage your API key.", "the user dashboard phase")} />
          <Route path="/dashboard/activity" element={<UsagePage activity />} />
          <Route path="/dashboard/usage" element={<UsagePage />} />
          <Route path="/dashboard/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role={ROLES.ADMIN} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<RootRedirect />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/products" element={<ProductsPage />} />
          <Route path="/admin/products/create" element={<ProductEditor />} />
          <Route path="/admin/products/:id/edit" element={<ProductEditor />} />
          <Route path="/admin/categories" element={<CategoriesPage />} />
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/admin/users/:id" element={<UsersPage />} />
          <Route path="/admin/analytics" element={<AnalyticsPage />} />
          <Route path="/admin/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
