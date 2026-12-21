import { BarChart3, FolderTree, LayoutDashboard, Package, Settings, Users } from "lucide-react";
import { DashboardShell } from "@/components/common/DashboardShell";

const navItems = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/analytics", label: "API monitoring", icon: BarChart3 },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout() {
  return <DashboardShell navItems={navItems} homePath="/admin/dashboard" badge="Admin" />;
}
