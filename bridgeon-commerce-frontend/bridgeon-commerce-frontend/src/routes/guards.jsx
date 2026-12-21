import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { homeForRole } from "@/utils/roles";

function FullPageSpinner() {
  return (
    <div className="grid min-h-screen place-items-center" role="status" aria-label="Loading">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  );
}

/** Requires a session; optionally restricts to one role. Wrong role is sent to its own home. */
export function ProtectedRoute({ role }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (role && user.role !== role) return <Navigate to={homeForRole(user.role)} replace />;
  return <Outlet />;
}

/** Login/register/forgot-password: signed-in users are sent to their dashboard. */
export function PublicOnlyRoute() {
  const { user, initializing } = useAuth();
  if (initializing) return <FullPageSpinner />;
  if (user) return <Navigate to={homeForRole(user.role)} replace />;
  return <Outlet />;
}

export function RootRedirect() {
  const { user, initializing } = useAuth();
  if (initializing) return <FullPageSpinner />;
  return <Navigate to={user ? homeForRole(user.role) : "/login"} replace />;
}
