import { ReactNode, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAdmin } from "@/hooks/useAdmin";
import { toast } from "sonner";

interface AdminGuardProps {
  children: ReactNode;
}

/**
 * Server-validated admin guard component.
 * Redirects non-admin users and shows loading state during auth check.
 */
export const AdminGuard = ({ children }: AdminGuardProps) => {
  const navigate = useNavigate();
  const { isAdmin, loading, user } = useAdmin();
  const [hasShownError, setHasShownError] = useState(false);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      navigate("/auth", { replace: true });
      return;
    }

    if (!isAdmin && !hasShownError) {
      setHasShownError(true);
      toast.error("Huna ruhusa ya kuingia hapa!");
      navigate("/", { replace: true });
    }
  }, [loading, user, isAdmin, navigate, hasShownError]);

  // Show loading spinner while checking auth
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Inathibitisha ruhusa...</p>
        </div>
      </div>
    );
  }

  // Don't render children if not authenticated or not admin
  if (!user || !isAdmin) {
    return null;
  }

  return <>{children}</>;
};

export default AdminGuard;
