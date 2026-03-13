import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CreditCard, Banknote, Building2 } from "lucide-react";

interface CheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  total: number;
  onComplete: (paymentMethod: string, amountTendered: number) => void;
}

const PAYMENT_METHODS = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "card", label: "Card", icon: CreditCard },
  { value: "transfer", label: "Bank Transfer", icon: Building2 },
];

const CheckoutDialog = ({ open, onOpenChange, total, onComplete }: CheckoutDialogProps) => {
  const [method, setMethod] = useState("cash");
  const [amountStr, setAmountStr] = useState("");

  const amount = parseFloat(amountStr) || 0;
  const change = amount - total;
  const canConfirm = method === "cash" ? amount >= total : true;

  const handleConfirm = () => {
    const tendered = method === "cash" ? amount : total;
    onComplete(method, tendered);
    setMethod("cash");
    setAmountStr("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Checkout</DialogTitle>
          <DialogDescription>Complete the sale by selecting a payment method.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Grand Total</p>
            <p className="text-4xl font-extrabold text-primary tabular-nums">₦{total.toFixed(2)}</p>
          </div>

          <div className="space-y-2">
            <Label>Payment Method</Label>
            <RadioGroup value={method} onValueChange={setMethod} className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((pm) => (
                <Label
                  key={pm.value}
                  htmlFor={pm.value}
                  className={`flex flex-col items-center gap-1.5 rounded-lg border-2 p-3 cursor-pointer transition-colors ${
                    method === pm.value ? "border-primary bg-accent" : "border-border"
                  }`}
                >
                  <RadioGroupItem value={pm.value} id={pm.value} className="sr-only" />
                  <pm.icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{pm.label}</span>
                </Label>
              ))}
            </RadioGroup>
          </div>

          {method === "cash" && (
            <div className="space-y-2">
              <Label htmlFor="amount">Amount Tendered (₦)</Label>
              <Input
                id="amount"
                type="number"
                min={0}
                step="0.01"
                placeholder="0.00"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                autoFocus
              />
              {amount > 0 && (
                <div className={`text-center text-lg font-bold ${change >= 0 ? "text-primary" : "text-destructive"}`}>
                  Change: ₦{change >= 0 ? change.toFixed(2) : "—"}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={!canConfirm} onClick={handleConfirm}>Confirm Sale</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CheckoutDialog;
