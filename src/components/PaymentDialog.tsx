import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Copy, MessageCircle, Phone, ArrowLeft, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Package {
  id: string;
  name: string;
  price: number;
  duration_days: number;
}

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  channelName?: string;
}

// Payment details
const PAYMENT_PHONE = "0626941821";
const PAYMENT_NAME = "Tumaini Joseph";
const WHATSAPP_NUMBER = "255626941821";

const PaymentDialog = ({ open, onOpenChange, channelName }: PaymentDialogProps) => {
  const navigate = useNavigate();
  const [step, setStep] = useState<"package" | "instructions">("package");
  const [packages, setPackages] = useState<Package[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<string>("");
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    if (open) {
      fetchPackages();
      checkAuth();
    }
  }, [open]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    setUser(session?.user ?? null);
  };

  const fetchPackages = async () => {
    const { data } = await supabase
      .from("packages")
      .select("*")
      .order("price", { ascending: true });
    if (data) {
      setPackages(data);
      setSelectedPackage(data[0]?.id || "");
    }
  };

  const currentPackage = packages.find((p) => p.id === selectedPackage);

  const handleNext = () => {
    if (!user) {
      toast.error("Tafadhali ingia kwanza");
      onOpenChange(false);
      navigate("/auth");
      return;
    }
    setStep("instructions");
  };

  const copyPhone = () => {
    navigator.clipboard.writeText(PAYMENT_PHONE);
    setCopiedPhone(true);
    toast.success("Namba imenakiliwa!");
    setTimeout(() => setCopiedPhone(false), 2000);
  };

  const openWhatsApp = () => {
    const message = encodeURIComponent(
      `Habari! Nimelipia package ya ${currentPackage?.name} (TZS ${currentPackage?.price?.toLocaleString()}) kwa namba ${PAYMENT_PHONE}.\n\nEmail: ${user?.email || 'N/A'}\n\nTafadhali nitumie token yangu.`
    );
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${message}`, "_blank");
  };

  const resetForm = () => {
    setStep("package");
    setCopiedPhone(false);
  };

  const goBack = () => {
    if (step === "instructions") setStep("package");
  };

  return (
    <Dialog open={open} onOpenChange={(value) => { onOpenChange(value); if (!value) resetForm(); }}>
      <DialogContent className="bg-card border-border max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            {step === "instructions" && (
              <Button variant="ghost" size="icon" onClick={goBack} className="h-8 w-8">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <DialogTitle className="text-center flex-1 text-foreground">
              {step === "package" ? "Chagua Package" : "Maelekezo ya Malipo"}
            </DialogTitle>
          </div>
          {channelName && step === "package" && (
            <DialogDescription className="text-center text-primary">
              Kutazama: {channelName}
            </DialogDescription>
          )}
        </DialogHeader>

        {step === "package" && (
          <div className="space-y-4">
            {/* Package Selection */}
            <div className="space-y-3">
              {packages.map((pkg) => (
                <button
                  key={pkg.id}
                  onClick={() => setSelectedPackage(pkg.id)}
                  className={cn(
                    "w-full p-4 rounded-xl border-2 text-left transition-all duration-300 flex items-center justify-between",
                    selectedPackage === pkg.id
                      ? "border-primary bg-primary/10"
                      : "border-border bg-background hover:border-primary/50"
                  )}
                >
                  <div>
                    <h3 className="font-bold text-foreground">{pkg.name}</h3>
                    <p className="text-sm text-muted-foreground">Siku {pkg.duration_days}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl font-bold text-primary">
                      TZS {pkg.price.toLocaleString()}
                    </span>
                    {selectedPackage === pkg.id && (
                      <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                        <Check className="w-4 h-4 text-primary-foreground" />
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>

            <Button onClick={handleNext} className="w-full h-12 text-lg font-bold bg-gradient-primary">
              Endelea
            </Button>
          </div>
        )}

        {step === "instructions" && (
          <div className="space-y-5">
            {/* Selected Package Summary */}
            <div className="bg-primary/10 p-4 rounded-xl text-center">
              <p className="text-sm text-muted-foreground">Package Uliyochagua</p>
              <p className="text-2xl font-bold text-primary">
                {currentPackage?.name}
              </p>
              <p className="text-xl font-semibold text-foreground">
                TZS {currentPackage?.price.toLocaleString()}
              </p>
            </div>

            {/* Step 1: Payment Info */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                  1
                </div>
                <p className="font-semibold text-foreground">Lipia kupitia Simu</p>
              </div>
              
              <div className="bg-muted/50 p-4 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Namba ya Malipo</p>
                    <p className="text-lg font-bold text-foreground">{PAYMENT_PHONE}</p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={copyPhone}
                    className="gap-2"
                  >
                    {copiedPhone ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedPhone ? "Imenakiliwa" : "Nakili"}
                  </Button>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Jina</p>
                  <p className="font-semibold text-foreground">{PAYMENT_NAME}</p>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  💡 Tumia M-Pesa, Tigo Pesa, Halopesa au Airtel Money
                </p>
              </div>
            </div>

            {/* Step 2: WhatsApp Confirmation */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                  2
                </div>
                <p className="font-semibold text-foreground">Tuma Ujumbe WhatsApp</p>
              </div>
              
              <p className="text-sm text-muted-foreground ml-10">
                Baada ya kulipia, tuma ujumbe WhatsApp kwenye namba hiyo hiyo ili kupata Token yako.
              </p>

              <Button 
                onClick={openWhatsApp}
                className="w-full h-12 bg-green-600 hover:bg-green-700 gap-2"
              >
                <MessageCircle className="w-5 h-5" />
                Tuma WhatsApp
                <ExternalLink className="w-4 h-4" />
              </Button>
            </div>

            {/* Step 3: Enter Token */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                  3
                </div>
                <p className="font-semibold text-foreground">Ingiza Token</p>
              </div>
              
              <p className="text-sm text-muted-foreground ml-10">
                Utapokea Token maalum kwa WhatsApp. Ingiza Token hiyo ili kuactivate package yako.
              </p>
            </div>

            {/* Note */}
            <div className="bg-yellow-500/10 border border-yellow-500/30 p-3 rounded-xl">
              <p className="text-xs text-yellow-600 dark:text-yellow-400">
                ⚠️ Token unayopewa ni ya siri. Usimpe mtu mwingine!
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PaymentDialog;
