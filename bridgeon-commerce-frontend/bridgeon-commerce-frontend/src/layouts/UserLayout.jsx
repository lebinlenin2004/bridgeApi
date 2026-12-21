import { Activity, BookOpen, KeyRound, LayoutDashboard, LineChart, UserCog } from "lucide-react";
import { DashboardShell } from "@/components/common/DashboardShell";

const navItems = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/documentation", label: "API documentation", icon: BookOpen },
  { to: "/dashboard/api-keys", label: "API keys", icon: KeyRound },
  { to: "/dashboard/activity", label: "API activity", icon: Activity },
  { to: "/dashboard/usage", label: "Usage statistics", icon: LineChart },
  { to: "/dashboard/profile", label: "Profile settings", icon: UserCog },
];

export default function UserLayout() {
  return <DashboardShell navItems={navItems} homePath="/dashboard" />;
}
