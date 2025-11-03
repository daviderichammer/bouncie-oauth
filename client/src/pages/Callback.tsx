import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useLocation } from "wouter";

export default function Callback() {
  const [location, setLocation] = useLocation();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const exchangeToken = trpc.bouncie.exchangeToken.useMutation();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Prevent multiple executions
    if (hasProcessed.current) return;
    if (authLoading) return;
    
    if (!isAuthenticated) {
      setLocation("/");
      return;
    }

    // Extract code from URL
    const params = new URLSearchParams(location.split("?")[1]);
    const code = params.get("code");

    if (!code) {
      console.error("No authorization code found in URL");
      setLocation("/");
      return;
    }

    // Mark as processed to prevent re-execution
    hasProcessed.current = true;

    // Exchange the code for an access token
    exchangeToken.mutate(
      { code },
      {
        onSuccess: () => {
          setLocation("/");
        },
        onError: (error) => {
          console.error("Failed to exchange token:", error);
          setLocation("/");
        },
      }
    );
  }, [location, isAuthenticated, authLoading, exchangeToken, setLocation]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
        <p className="text-muted-foreground">Connecting to Bouncie...</p>
      </div>
    </div>
  );
}
