import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import PaymentInstructions from "@/components/PaymentInstructions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Package {
  id: string;
  name: string;
  price: number;
  duration_days: number;
}

const Payments = () => {
  const navigate = useNavigate();
  const [packages, setPackages] = useState<Package[]>([]);
  const [selectedPackage, setSelectedPackage] = useState("");
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    checkAuth();
    fetchPackages();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    setUser(session?.user ?? null);
    if (!session?.user) {
      toast.error("Tafadhali ingia kwanza");
      navigate("/auth");
    }
  };

  const fetchPackages = async () => {
    const { data } = await supabase
      .from("packages")
      .select("*")
      .order("price", { ascending: true });
    if (data) {
      setPackages(data);
      setSelectedPackage(data[1]?.id || data[0]?.id || "");
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-8">
      <Header />
      <main className="container mx-auto px-4 pt-20 md:pt-24 max-w-lg">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Lipia Package</h1>
          <p className="text-sm text-muted-foreground">Fuata hatua hizi kupata ufikiaji wa chaneli zote</p>
        </div>

        <PaymentInstructions
          packages={packages}
          selectedPackage={selectedPackage}
          onSelectPackage={setSelectedPackage}
          userId={user?.id}
          onActivationSuccess={() => navigate("/")}
        />
      </main>
      <BottomNav />
    </div>
  );
};

export default Payments;
