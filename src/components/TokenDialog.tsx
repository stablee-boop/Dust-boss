import { useState } from "react";
import { Key, Loader2, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface TokenDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const TokenDialog = ({ open, onOpenChange, onSuccess }: TokenDialogProps) => {
  const [token, setToken] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleActivate = async () => {
    if (!token.trim()) {
      toast.error("Tafadhali ingiza token");
      return;
    }

    setIsLoading(true);
    setStatus("idle");

    try {
      const { data, error } = await supabase.functions.invoke("activate-token", {
        body: { token: token.trim().toUpperCase() },
      });

      if (error) throw error;

      if (data?.success) {
        setStatus("success");
        setMessage(data.message || "Package imeactivated!");
        toast.success(data.message || "Package imeactivated!");
        setTimeout(() => {
          onOpenChange(false);
          resetForm();
          onSuccess?.();
          window.location.reload();
        }, 1500);
      } else {
        setStatus("error");
        setMessage(data?.error || "Token si sahihi au imekwisha kutumika");
        toast.error(data?.error || "Token si sahihi");
      }
    } catch (error: any) {
      console.error("Token activation error:", error);
      setStatus("error");
      setMessage(error.message || "Kuna tatizo. Jaribu tena.");
      toast.error(error.message || "Kuna tatizo. Jaribu tena.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setToken("");
    setStatus("idle");
    setMessage("");
  };

  return (
    <Dialog open={open} onOpenChange={(value) => { onOpenChange(value); if (!value) resetForm(); }}>
      <DialogContent className="bg-card border-border max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-center text-foreground flex items-center justify-center gap-2">
            <Key className="w-5 h-5 text-primary" />
            Ingiza Token
          </DialogTitle>
          <DialogDescription className="text-center">
            Ingiza token uliyopewa baada ya malipo
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {status === "idle" && (
            <>
              <div className="space-y-2">
                <Input
                  type="text"
                  placeholder="Mfano: ABC123XYZ"
                  value={token}
                  onChange={(e) => setToken(e.target.value.toUpperCase())}
                  className="text-center text-lg font-mono tracking-widest h-12 bg-background border-border"
                  maxLength={20}
                />
                <p className="text-xs text-muted-foreground text-center">
                  Token ni herufi na namba kama: STB-A1B2C3
                </p>
              </div>

              <Button
                onClick={handleActivate}
                disabled={isLoading || !token.trim()}
                className="w-full h-12 bg-gradient-primary"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Inathibitisha...
                  </>
                ) : (
                  "Activate Package"
                )}
              </Button>
            </>
          )}

          {status === "success" && (
            <div className="py-6 flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-green-500" />
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-foreground">Imefanikiwa!</p>
                <p className="text-sm text-muted-foreground">{message}</p>
              </div>
            </div>
          )}

          {status === "error" && (
            <div className="py-6 flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center">
                <XCircle className="w-10 h-10 text-destructive" />
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-foreground">Imeshindikana!</p>
                <p className="text-sm text-muted-foreground">{message}</p>
              </div>
              <Button
                onClick={() => setStatus("idle")}
                variant="outline"
                className="w-full"
              >
                Jaribu Tena
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TokenDialog;
