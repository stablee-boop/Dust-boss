import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { User, LogOut, Clock, CheckCircle, XCircle, Copy, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAdmin } from "@/hooks/useAdmin";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import PaymentInstructions from "@/components/PaymentInstructions";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Subscription {
  id: string;
  status: string;
  started_at: string;
  expires_at: string;
  amount: number;
  packages: { name: string; duration_days: number } | null;
}

interface Package {
  id: string;
  name: string;
  price: number;
  duration_days: number;
}

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [packages, setPackages] = useState<Package[]>([]);
  const [selectedPackage, setSelectedPackage] = useState("");
  const [copiedId, setCopiedId] = useState(false);
  const { isAdmin } = useAdmin();

  useEffect(() => {
    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) navigate("/auth");
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/auth");
      } else {
        fetchSubscription();
        fetchPackages();
      }
    });

    return () => authSub.unsubscribe();
  }, [navigate]);

  const fetchPackages = async () => {
    const { data } = await supabase.from("packages").select("*").order("price", { ascending: true });
    if (data) {
      setPackages(data);
      setSelectedPackage(data[1]?.id || data[0]?.id || "");
    }
  };

  const fetchSubscription = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("check-subscription");
      if (error) { setSubscription(null); return; }

      if (data?.hasActiveSubscription && data?.subscription) {
        setSubscription({
          id: data.subscription.id,
          status: "active",
          started_at: data.subscription.started_at,
          expires_at: data.subscription.expires_at,
          amount: data.subscription.amount || 0,
          packages: data.subscription.package_name ? { name: data.subscription.package_name, duration_days: 0 } : null,
        });
      } else {
        const { data: expiredData } = await supabase
          .from("subscriptions")
          .select("id, status, started_at, expires_at, amount, packages(name, duration_days)")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        setSubscription(expiredData ? { ...expiredData, status: "expired" } : null);
      }
    } catch { setSubscription(null); }
    finally { setLoading(false); }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Umetoka kwa mafanikio");
    navigate("/auth");
  };

  const copyUserId = async () => {
    if (user?.id) {
      await navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      toast.success("User ID imenakiliwa!");
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  const isActive = subscription?.status === "active";
  const daysRemaining = subscription ? Math.max(0, Math.ceil((new Date(subscription.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-primary">Inapakia...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-8">
      <Header />
      <main className="container mx-auto px-4 pt-20 md:pt-24 max-w-lg">
        {/* Profile Header */}
        <div className="text-center mb-5">
          <div className="w-18 h-18 mx-auto bg-primary/20 rounded-full flex items-center justify-center mb-3 w-[72px] h-[72px]">
            <User className="w-9 h-9 text-primary" />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-foreground">{user?.user_metadata?.name || "Mtumiaji"}</h1>
            {isAdmin && (
              <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">
                <Shield className="w-3 h-3 mr-1" />
                Admin
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
          <button onClick={copyUserId} className="inline-flex items-center gap-1 mt-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
            ID: {user?.id?.slice(0, 8)}...
            {copiedId ? <CheckCircle className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
          </button>
        </div>

        {/* Subscription Status */}
        <div className={`p-4 rounded-2xl border-2 mb-5 ${isActive ? "border-green-500/50 bg-green-500/10" : "border-destructive/50 bg-destructive/10"}`}>
          <div className="flex items-center gap-3">
            {isActive ? <CheckCircle className="w-7 h-7 text-green-500" /> : <XCircle className="w-7 h-7 text-destructive" />}
            <div>
              <h2 className="text-base font-bold text-foreground">{isActive ? "Package Active!" : "Huna Package"}</h2>
              <p className={`text-sm ${isActive ? "text-green-400" : "text-destructive"}`}>
                {isActive ? `Siku ${daysRemaining} zimebaki • ${subscription?.packages?.name}` : "Lipia kupata ufikiaji"}
              </p>
              {isActive && subscription && (
                <p className="text-xs text-muted-foreground">Inaisha: {new Date(subscription.expires_at).toLocaleDateString("sw-TZ")}</p>
              )}
            </div>
          </div>
        </div>

        {/* Payment Instructions & Token - same component as Payments page */}
        <PaymentInstructions
          packages={packages}
          selectedPackage={selectedPackage}
          onSelectPackage={setSelectedPackage}
          userId={user?.id}
          onActivationSuccess={fetchSubscription}
        />

        {/* Actions */}
        <div className="mt-5 space-y-2">
          {isAdmin && (
            <Button variant="outline" onClick={() => navigate("/admin")} className="w-full h-11 justify-start gap-3 border-primary/50 text-primary hover:bg-primary/10">
              <Shield className="w-5 h-5" />
              Admin Panel
            </Button>
          )}
          <Button variant="outline" onClick={() => navigate("/")} className="w-full h-11 justify-start gap-3 border-border">
            <Clock className="w-5 h-5 text-primary" />
            Tazama Chaneli
          </Button>
          <Button variant="outline" onClick={handleLogout} className="w-full h-11 justify-start gap-3 border-destructive/50 text-destructive hover:bg-destructive/10">
            <LogOut className="w-5 h-5" />
            Toka
          </Button>
        </div>
      </main>
      <BottomNav />
    </div>
  );
};

export default Profile;
