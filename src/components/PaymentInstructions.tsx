import { useState } from "react";
import { Phone, MessageCircle, Key, CheckCircle, XCircle, Loader2, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Package {
  id: string;
  name: string;
  price: number;
  duration_days: number;
}

interface PaymentInstructionsProps {
  packages: Package[];
  selectedPackage: string;
  onSelectPackage: (id: string) => void;
  userId?: string;
  onActivationSuccess?: () => void;
}

const PAYMENT_PHONE = "0626941821";
const PAYMENT_NAME = "Tumaini Joseph";

const PaymentInstructions = ({ packages, selectedPackage, onSelectPackage, userId, onActivationSuccess }: PaymentInstructionsProps) => {
  const [token, setToken] = useState("");
  const [isActivating, setIsActivating] = useState(false);
  const [activationStatus, setActivationStatus] = useState<"idle" | "success" | "error">("idle");
  const [activationMessage, setActivationMessage] = useState("");
  const [copied, setCopied] = useState(false);

  const currentPackage = packages.find((p) => p.id === selectedPackage);

  const copyNumber = async () => {
    await navigator.clipboard.writeText(PAYMENT_PHONE);
    setCopied(true);
    toast.success("Namba imenakiliwa!");
    setTimeout(() => setCopied(false), 2000);
  };

  const openWhatsApp = () => {
    const pkgName = currentPackage?.name || "Package";
    const price = currentPackage?.price?.toLocaleString() || "";
    const msg = encodeURIComponent(
      `Habari! Nataka kulipia package ya ${pkgName} (TZS ${price}). User ID: ${userId || "N/A"}`
    );
    window.open(`https://wa.me/255626941821?text=${msg}`, "_blank");
  };

  const handleActivateToken = async () => {
    if (!token.trim()) {
      toast.error("Tafadhali ingiza token");
      return;
    }

    setIsActivating(true);
    setActivationStatus("idle");

    try {
      const { data, error } = await supabase.functions.invoke("activate-token", {
        body: { token: token.trim().toUpperCase() },
      });

      if (error) throw error;

      if (data?.success) {
        setActivationStatus("success");
        setActivationMessage(data.message || "Package imeactivated!");
        toast.success(data.message || "Package imeactivated!");
        setTimeout(() => {
          setToken("");
          setActivationStatus("idle");
          onActivationSuccess?.();
        }, 2000);
      } else {
        setActivationStatus("error");
        setActivationMessage(data?.error || "Token si sahihi au imekwisha kutumika");
        toast.error(data?.error || "Token si sahihi");
      }
    } catch (error: any) {
      setActivationStatus("error");
      setActivationMessage(error.message || "Kuna tatizo. Jaribu tena.");
      toast.error(error.message || "Kuna tatizo. Jaribu tena.");
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Package Selection */}
      <div className="bg-card border border-border rounded-2xl p-4">
        <h3 className="text-base font-bold text-foreground mb-3">Chagua Package</h3>
        <div className="grid grid-cols-1 gap-2">
          {packages.map((pkg, index) => (
            <button
              key={pkg.id}
              onClick={() => onSelectPackage(pkg.id)}
              className={`relative flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
                selectedPackage === pkg.id
                  ? "border-primary bg-primary/10"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              {index === 1 && (
                <span className="absolute -top-2.5 left-4 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full">
                  MAARUFU
                </span>
              )}
              <div className="text-left">
                <p className="font-bold text-foreground">{pkg.name}</p>
                <p className="text-xs text-muted-foreground">Siku {pkg.duration_days}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-primary">TZS {pkg.price.toLocaleString()}</span>
                {selectedPackage === pkg.id && (
                  <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                    <Check className="w-3 h-3 text-primary-foreground" />
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Steps */}
      <div className="bg-card border border-border rounded-2xl p-4 space-y-4">
        <h3 className="text-base font-bold text-foreground">Hatua za Kulipia</h3>

        {/* Step 1 */}
        <div className="flex gap-3">
          <div className="w-7 h-7 rounded-full bg-green-600 flex items-center justify-center text-xs font-bold text-white shrink-0">1</div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground mb-2">Tuma pesa kwenye namba hii</p>
            <div className="bg-muted/50 rounded-xl p-3">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-primary" />
                  <span className="font-bold text-lg text-foreground">{PAYMENT_PHONE}</span>
                </div>
                <Button size="sm" variant="outline" onClick={copyNumber} className="h-8 gap-1.5">
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Imenakiliwa" : "Nakili"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Jina: <span className="font-semibold text-foreground">{PAYMENT_NAME}</span></p>
              <p className="text-xs text-muted-foreground mt-1">Tumia M-Pesa, Tigo Pesa, Halopesa au Airtel Money</p>
              {currentPackage && (
                <p className="text-xs text-primary font-semibold mt-2">
                  Kiasi: TZS {currentPackage.price.toLocaleString()} ({currentPackage.name})
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Step 2 */}
        <div className="flex gap-3">
          <div className="w-7 h-7 rounded-full bg-green-600 flex items-center justify-center text-xs font-bold text-white shrink-0">2</div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground mb-2">Tuma screenshot WhatsApp</p>
            <Button
              onClick={openWhatsApp}
              className="w-full h-11 bg-green-600 hover:bg-green-700 text-white gap-2"
            >
              <MessageCircle className="w-5 h-5" />
              Tuma WhatsApp
            </Button>
            <p className="text-xs text-muted-foreground mt-1.5">
              Tutakutumia token yako baada ya kuthibitisha malipo
            </p>
          </div>
        </div>

        {/* Step 3 */}
        <div className="flex gap-3">
          <div className="w-7 h-7 rounded-full bg-green-600 flex items-center justify-center text-xs font-bold text-white shrink-0">3</div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-foreground mb-2">Ingiza token yako</p>

            {activationStatus === "success" ? (
              <div className="py-3 flex flex-col items-center gap-2 bg-green-500/10 rounded-xl">
                <CheckCircle className="w-8 h-8 text-green-500" />
                <p className="font-bold text-foreground text-sm">Imefanikiwa!</p>
                <p className="text-xs text-muted-foreground">{activationMessage}</p>
              </div>
            ) : activationStatus === "error" ? (
              <div className="py-3 flex flex-col items-center gap-2 bg-destructive/10 rounded-xl">
                <XCircle className="w-8 h-8 text-destructive" />
                <p className="font-bold text-foreground text-sm">Imeshindikana!</p>
                <p className="text-xs text-muted-foreground">{activationMessage}</p>
                <Button onClick={() => setActivationStatus("idle")} variant="outline" size="sm">
                  Jaribu Tena
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <Input
                  type="text"
                  placeholder="Mfano: STB-A1B2C3"
                  value={token}
                  onChange={(e) => setToken(e.target.value.toUpperCase())}
                  className="text-center text-base font-mono tracking-widest h-11 bg-background"
                  maxLength={20}
                />
                <Button
                  onClick={handleActivateToken}
                  disabled={isActivating || !token.trim()}
                  className="w-full h-11 bg-gradient-primary"
                >
                  {isActivating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Inathibitisha...
                    </>
                  ) : (
                    <>
                      <Key className="w-4 h-4 mr-2" />
                      Activate Token
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentInstructions;
