import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { SaleTransaction } from "./POSDashboard";

interface ReceiptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: SaleTransaction;
}

const ReceiptDialog = ({ open, onOpenChange, transaction }: ReceiptDialogProps) => {
  const handlePrint = () => {
    const receiptWindow = window.open("", "_blank", "width=400,height=600");
    if (!receiptWindow) return;

    const date = new Date(transaction.timestamp);

    receiptWindow.document.write(`
      <!DOCTYPE html>
      <html><head><title>Receipt</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Courier New', monospace; font-size: 12px; padding: 20px; max-width: 300px; margin: 0 auto; }
        .center { text-align: center; }
        .bold { font-weight: bold; }
        .line { border-top: 1px dashed #000; margin: 8px 0; }
        .row { display: flex; justify-content: space-between; padding: 2px 0; }
        .items { margin: 8px 0; }
        h1 { font-size: 18px; margin-bottom: 4px; }
        .total-row { font-size: 14px; font-weight: bold; }
      </style></head><body>
        <div class="center">
          <h1>PharmaCare</h1>
          <p>Inventory & POS</p>
          <p style="margin-top:8px">${date.toLocaleDateString()} ${date.toLocaleTimeString()}</p>
          <p>Receipt: ${transaction.id}</p>
        </div>
        <div class="line"></div>
        <div class="items">
          ${transaction.items
            .map(
              (i) =>
                `<div><div class="bold">${i.product.name}</div><div class="row"><span>${i.quantity} x ₦${i.product.sellingPrice.toFixed(2)}</span><span>₦${(i.product.sellingPrice * i.quantity).toFixed(2)}</span></div></div>`
            )
            .join("")}
        </div>
        <div class="line"></div>
        <div class="row"><span>Subtotal</span><span>₦${transaction.subtotal.toFixed(2)}</span></div>
        ${transaction.tax > 0 ? `<div class="row"><span>Tax</span><span>₦${transaction.tax.toFixed(2)}</span></div>` : ""}
        <div class="row total-row"><span>TOTAL</span><span>₦${transaction.total.toFixed(2)}</span></div>
        <div class="line"></div>
        <div class="row"><span>Payment</span><span>${transaction.paymentMethod.toUpperCase()}</span></div>
        <div class="row"><span>Tendered</span><span>₦${transaction.amountTendered.toFixed(2)}</span></div>
        <div class="row"><span>Change</span><span>₦${transaction.change.toFixed(2)}</span></div>
        <div class="line"></div>
        <div class="center" style="margin-top:12px">
          <p>Cashier: ${transaction.cashier}</p>
          <p style="margin-top:8px">Thank you for your patronage!</p>
        </div>
        <script>window.onload=()=>{window.print();}</script>
      </body></html>
    `);
    receiptWindow.document.close();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sale Complete ✓</DialogTitle>
          <DialogDescription>Transaction {transaction.id}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="rounded-lg border border-border bg-muted/50 p-4 space-y-1 text-sm">
            {transaction.items.map((i) => (
              <div key={i.product.id} className="flex justify-between">
                <span className="text-foreground">{i.quantity}× {i.product.name}</span>
                <span className="tabular-nums font-medium text-foreground">₦{(i.product.sellingPrice * i.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span><span className="tabular-nums">₦{transaction.subtotal.toFixed(2)}</span>
            </div>
            {transaction.tax > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Tax</span><span className="tabular-nums">₦{transaction.tax.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold text-foreground">
              <span>Total</span><span className="tabular-nums">₦{transaction.total.toFixed(2)}</span>
            </div>
          </div>

          <div className="space-y-1 text-sm text-muted-foreground">
            <div className="flex justify-between">
              <span>Payment</span><span className="capitalize">{transaction.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span>Tendered</span><span className="tabular-nums">₦{transaction.amountTendered.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-medium text-primary">
              <span>Change</span><span className="tabular-nums">₦{transaction.change.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button onClick={handlePrint}><Printer className="h-4 w-4 mr-2" /> Print Receipt</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ReceiptDialog;
