import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

interface SubscriptionInfo {
  id: string;
  expires_at: string;
  package_name?: string;
}

export const useSubscription = () => {
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const [subscriptionInfo, setSubscriptionInfo] = useState<SubscriptionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  // Server-side subscription check - more secure than client-side
  const checkSubscription = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        setHasActiveSubscription(false);
        setSubscriptionInfo(null);
        return;
      }

      // Call server-side function to verify subscription
      const { data, error } = await supabase.functions.invoke("check-subscription");

      if (error) {
        console.error("Subscription check error:", error);
        setHasActiveSubscription(false);
        setSubscriptionInfo(null);
        return;
      }

      if (data?.hasActiveSubscription) {
        setHasActiveSubscription(true);
        setSubscriptionInfo(data.subscription);
      } else {
        setHasActiveSubscription(false);
        setSubscriptionInfo(null);
      }
    } catch (error) {
      console.error("Error checking subscription:", error);
      setHasActiveSubscription(false);
      setSubscriptionInfo(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        // Defer to avoid auth deadlock
        setTimeout(() => {
          checkSubscription();
        }, 0);
      } else {
        setHasActiveSubscription(false);
        setSubscriptionInfo(null);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        checkSubscription();
      } else {
        setLoading(false);
      }
    });

    return () => authSub.unsubscribe();
  }, [checkSubscription]);

  // Allow manual refresh
  const refreshSubscription = useCallback(async () => {
    setLoading(true);
    await checkSubscription();
  }, [checkSubscription]);

  return { 
    hasActiveSubscription, 
    loading, 
    user, 
    subscriptionInfo,
    refreshSubscription 
  };
};
