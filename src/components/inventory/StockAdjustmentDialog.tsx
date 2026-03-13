import { useState } from "react";
import { Product } from "@/data/products";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Minus, Plus } from "lucide-react";

interface StockAdjustmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onAdjust: (productId: string, adjustment: number) => void;
}

export function StockAdjustmentDialog({ open, onOpenChange, product, onAdjust }: StockAdjustmentDialogProps) {
  const [adjustment, setAdjustment] = useState(0);
  const [reason, setReason] = useState("");

  if (!product) return null;

  const newStock = Math.max(0, product.stockQuantity + adjustment);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display">Stock Adjustment</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <p className="font-medium">{product.name}</p>
            <p className="text-sm text-muted-foreground">SKU: {product.sku}</p>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-muted p-3">
            <span className="text-sm text-muted-foreground">Current Stock</span>
            <Badge variant="outline">{product.stockQuantity}</Badge>
          </div>
          <div>
            <Label>Adjustment</Label>
            <div className="mt-1.5 flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => setAdjustment(a => a - 1)}>
                <Minus className="h-4 w-4" />
              </Button>
              <Input
                type="number"
                value={adjustment}
                onChange={e => setAdjustment(parseInt(e.target.value) || 0)}
                className="text-center"
              />
              <Button variant="outline" size="icon" onClick={() => setAdjustment(a => a + 1)}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-muted p-3">
            <span className="text-sm text-muted-foreground">New Stock</span>
            <Badge variant={newStock <= product.reorderLevel ? "destructive" : "default"}>
              {newStock}
            </Badge>
          </div>
          <div>
            <Label htmlFor="reason">Reason</Label>
            <Input id="reason" value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. New shipment, Damaged goods..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => { onAdjust(product.id, adjustment); setAdjustment(0); setReason(""); }}>
            Apply Adjustment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
