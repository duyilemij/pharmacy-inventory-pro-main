import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { logAuditEvent } from "@/lib/auditLog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Search, Plus, Minus, Trash2, ShoppingCart, Receipt, EyeOff,
  ShoppingCartIcon, XCircle,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import CheckoutDialog from "./CheckoutDialog";
import ReceiptDialog from "./ReceiptDialog";

export interface SaleTransaction {
  id: string;
  items: { product: { id: string; name: string; sellingPrice: number; stockQuantity: number }; quantity: number; fromPrescription?: boolean }[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: string;
  amountTendered: number;
  change: number;
  cashier: string;
  timestamp: string;
}

const POSDashboard = () => {
  const { user, hasPermission } = useAuth();
  const { cartItems, products, setProducts, addToCart, removeFromCart, updateQty, clearCart, subtotal, tax, total } = useCart();
  const role = user?.role;

  const isFullPOS = hasPermission("pos");
  const isPharmacist = role === "pharmacist";
  const isAttendant = role === "attendant";
  const viewOnly = !isFullPOS;

  const [searchQuery, setSearchQuery] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<SaleTransaction | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.includes(searchQuery) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCheckoutComplete = (paymentMethod: string, amountTendered: number) => {
    const transaction: SaleTransaction = {
      id: `TXN-${Date.now()}`,
      items: cartItems.map((c) => ({ product: c.product, quantity: c.quantity, fromPrescription: c.fromPrescription })),
      subtotal,
      tax,
      total,
      paymentMethod,
      amountTendered,
      change: amountTendered - total,
      cashier: user?.name || "Unknown",
      timestamp: new Date().toISOString(),
    };

    setProducts((prev) =>
      prev.map((p) => {
        const cartItem = cartItems.find((c) => c.productId === p.id);
        if (!cartItem) return p;

        if (!p.batches || p.batches.length === 0) {
          return { ...p, stockQuantity: Math.max(0, p.stockQuantity - cartItem.quantity) };
        }

        // FEFO: sort by expiry ascending (earliest expiry sold first)
        const sorted = [...p.batches].sort((a, b) =>
          new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
        );
        let remaining = cartItem.quantity;
        const updatedBatches = sorted.map(batch => {
          if (remaining <= 0) return batch;
          const deduct = Math.min(batch.quantity, remaining);
          remaining -= deduct;
          return { ...batch, quantity: batch.quantity - deduct };
        }).filter(batch => batch.quantity > 0);

        const newTotal = updatedBatches.reduce((s, b) => s + b.quantity, 0);
        const newEarliest = updatedBatches[0];

        return {
          ...p,
          batches: updatedBatches,
          stockQuantity: newTotal,
          expiryDate: newEarliest?.expiryDate || p.expiryDate,
          batchNumber: newEarliest?.batchNumber || p.batchNumber,
        };
      })
    );

    if (user) {
      logAuditEvent(
        { id: user.id, name: user.name, role: user.role },
        "Sale",
        `Receipt ${transaction.id} | Total: ₦${total.toLocaleString()} | ${paymentMethod}`
      );
    }

    setLastTransaction(transaction);
    clearCart();
    setCheckoutOpen(false);
    setReceiptOpen(true);

    toast({ title: "Sale completed!", description: `Transaction ${transaction.id}` });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold font-display text-foreground">Point of Sale</h1>
          {(isPharmacist || isAttendant) && (
            <Badge variant="secondary" className="gap-1.5 bg-amber-100 text-amber-700 border-amber-200">
              <EyeOff className="h-3 w-3" /> View Only
            </Badge>
          )}
        </div>
        <Badge variant="outline" className="text-sm">{products.reduce((s, p) => s + p.stockQuantity, 0)} items in stock</Badge>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-5 gap-4 min-h-0">
        {/* Left panel — Products (60%) */}
        <div className="lg:col-span-3 flex flex-col min-h-0">
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              ref={searchRef}
              placeholder="Scan barcode or search product…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              autoFocus
              disabled={isPharmacist}
            />
          </div>
          <div className="flex-1 overflow-auto grid grid-cols-2 md:grid-cols-3 gap-2 content-start">
            {filteredProducts.map((p) => {
              const outOfStock = p.stockQuantity <= 0;
              return (
                <button
                  key={p.id}
                  onClick={() => addToCart(p)}
                  disabled={viewOnly || outOfStock}
                  className={`flex flex-col items-start gap-1 rounded-lg border border-border bg-card p-3 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-ring
                    ${outOfStock
                      ? "opacity-40 cursor-not-allowed"
                      : viewOnly
                        ? "opacity-70 cursor-default"
                        : "hover:bg-accent hover:border-primary/40 cursor-pointer"
                    }`}
                >
                  <span className="font-medium text-sm text-card-foreground leading-tight">{p.name}</span>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">{p.category}</Badge>
                  <div className="flex items-center justify-between w-full mt-auto">
                    <span className="text-base font-bold text-primary">₦{p.sellingPrice.toFixed(2)}</span>
                    <Badge
                      variant="secondary"
                      className={`text-xs ${outOfStock ? "bg-red-100 text-red-700" : ""}`}
                    >
                      {outOfStock ? "Out of stock" : `${p.stockQuantity} left`}
                    </Badge>
                  </div>
                </button>
              );
            })}
            {filteredProducts.length === 0 && (
              <p className="col-span-full text-center text-muted-foreground py-12">No products found.</p>
            )}
          </div>
        </div>

        {/* Right panel — Cart or Pharmacist message (40%) */}
        {isPharmacist ? (
          <Card className="lg:col-span-2 flex flex-col items-center justify-center min-h-0 p-8">
            <div className="relative mb-4">
              <ShoppingCartIcon className="h-12 w-12 text-muted-foreground/40" />
              <XCircle className="h-5 w-5 text-destructive absolute -bottom-1 -right-1" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Checkout Unavailable</h3>
            <p className="text-sm text-muted-foreground text-center max-w-[260px]">
              Pharmacists can browse products but cannot process sales.
              Please ask a cashier or administrator to complete checkout.
            </p>
          </Card>
        ) : (
          <Card className="lg:col-span-2 flex flex-col min-h-0">
            <CardHeader className="pb-3 flex-shrink-0">
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShoppingCart className="h-5 w-5" /> Cart
                {cartItems.length > 0 && (
                  <Badge className="ml-auto">{cartItems.reduce((s, c) => s + c.quantity, 0)}</Badge>
                )}
              </CardTitle>
              {isFullPOS && cartItems.length > 0 && (
                <div className="flex gap-2 mt-2">
                  <Button variant="outline" size="sm" className="gap-1.5 text-destructive" onClick={clearCart}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear Cart
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent className="flex-1 flex flex-col min-h-0 p-4 pt-0">
              {cartItems.length === 0 ? (
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-muted-foreground text-sm">Cart is empty</p>
                </div>
              ) : (
                <div className="flex-1 overflow-auto space-y-2 pr-1">
                  {cartItems.map((item) => (
                    <div key={item.productId} className="flex items-center gap-2 rounded-md border border-border bg-background p-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-medium truncate text-foreground">{item.name}</p>
                          {item.fromPrescription && (
                            <Badge className="text-[10px] px-1.5 py-0 bg-teal-100 text-teal-700 border-teal-200 hover:bg-teal-100">
                              Rx
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">₦{item.unitPrice.toFixed(2)} each</p>
                      </div>
                      {isFullPOS && (
                        <div className="flex items-center gap-1">
                          <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => updateQty(item.productId, -1)}>
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                          <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => updateQty(item.productId, 1)}>
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      )}
                      {isAttendant && (
                        <span className="w-8 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                      )}
                      <span className="w-20 text-right text-sm font-semibold tabular-nums text-foreground">
                        ₦{item.lineTotal.toFixed(2)}
                      </span>
                      {isFullPOS && (
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => removeFromCart(item.productId)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Cart footer */}
              <div className="border-t border-border pt-3 mt-3 space-y-1 flex-shrink-0">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="tabular-nums">₦{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-foreground pt-1">
                  <span>Total</span>
                  <span className="tabular-nums">₦{total.toFixed(2)}</span>
                </div>
                {isFullPOS && (
                  <Button
                    className="w-full mt-3"
                    size="lg"
                    disabled={cartItems.length === 0}
                    onClick={() => setCheckoutOpen(true)}
                  >
                    <Receipt className="h-4 w-4 mr-2" /> Checkout
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <CheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        total={total}
        onComplete={handleCheckoutComplete}
      />

      {lastTransaction && (
        <ReceiptDialog
          open={receiptOpen}
          onOpenChange={setReceiptOpen}
          transaction={lastTransaction}
        />
      )}
    </div>
  );
};

export default POSDashboard;
