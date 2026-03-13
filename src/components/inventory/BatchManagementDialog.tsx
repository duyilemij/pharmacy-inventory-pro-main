import { useState } from "react";
import { Product, Batch } from "@/data/products";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Trash2, Plus, Package } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface BatchManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  onAddBatch: (productId: string, batch: Omit<Batch, "id">) => void;
  onDeleteBatch: (productId: string, batchId: string) => void;
}

function getBatchStatus(expiryDate: string): { label: string; className: string } {
  const days = Math.ceil((new Date(expiryDate).getTime() - Date.now()) / 86400000);
  if (days < 0) return { label: "Expired", className: "bg-destructive/10 text-destructive border-destructive/30" };
  if (days <= 30) return { label: `${days}d left`, className: "bg-orange-100 text-orange-700 border-orange-300" };
  if (days <= 90) return { label: `${days}d left`, className: "bg-amber-100 text-amber-700 border-amber-300" };
  return { label: "OK", className: "bg-green-100 text-green-700 border-green-300" };
}

export function BatchManagementDialog({ open, onOpenChange, products, onAddBatch, onDeleteBatch }: BatchManagementDialogProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [newBatch, setNewBatch] = useState({ batchNumber: "", quantity: "", expiryDate: "", costPrice: "", receivedAt: new Date().toISOString().split("T")[0] });
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selectedProduct = products.find(p => p.id === selectedProductId);
  const batches = selectedProduct?.batches || [];
  const totalStock = batches.reduce((s, b) => s + b.quantity, 0);

  const handleAddBatch = () => {
    if (!selectedProductId) return;
    const qty = parseInt(newBatch.quantity);
    const cost = parseFloat(newBatch.costPrice);
    if (!newBatch.batchNumber.trim()) { toast({ title: "Batch number is required", variant: "destructive" }); return; }
    if (!qty || qty <= 0) { toast({ title: "Quantity must be greater than 0", variant: "destructive" }); return; }
    if (!newBatch.expiryDate) { toast({ title: "Expiry date is required", variant: "destructive" }); return; }
    if (new Date(newBatch.expiryDate) < new Date()) { toast({ title: "Expiry date cannot be in the past", variant: "destructive" }); return; }
    if (!cost || cost <= 0) { toast({ title: "Cost price must be greater than 0", variant: "destructive" }); return; }

    onAddBatch(selectedProductId, {
      batchNumber: newBatch.batchNumber.trim(),
      quantity: qty,
      expiryDate: newBatch.expiryDate,
      costPrice: cost,
      receivedAt: newBatch.receivedAt || new Date().toISOString().split("T")[0],
    });
    setNewBatch({ batchNumber: "", quantity: "", expiryDate: "", costPrice: "", receivedAt: new Date().toISOString().split("T")[0] });
    toast({ title: "Batch added successfully" });
  };

  const handleDelete = (batchId: string) => {
    if (!selectedProductId) return;
    onDeleteBatch(selectedProductId, batchId);
    setConfirmDeleteId(null);
    toast({ title: "Batch deleted" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">Batch Management</DialogTitle>
        </DialogHeader>

        {/* Product selector */}
        <div className="space-y-1.5">
          <Label>Select Product</Label>
          <Select value={selectedProductId} onValueChange={setSelectedProductId}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a product…" />
            </SelectTrigger>
            <SelectContent>
              {products.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name} ({p.sku})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedProduct && (
          <>
            {/* Summary */}
            <div className="flex items-center gap-3 py-2">
              <Badge variant="outline" className="gap-1.5 py-1">
                <Package className="h-3.5 w-3.5" />
                Total Stock: {totalStock}
              </Badge>
              <Badge variant="secondary">{batches.length} batch{batches.length !== 1 ? "es" : ""}</Badge>
            </div>

            {/* Batch table */}
            {batches.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Batch #</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead>Expiry Date</TableHead>
                    <TableHead className="text-right">Cost Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...batches].sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()).map(batch => {
                    const status = getBatchStatus(batch.expiryDate);
                    return (
                      <TableRow key={batch.id}>
                        <TableCell className="font-mono text-sm">{batch.batchNumber}</TableCell>
                        <TableCell className="text-right font-semibold">{batch.quantity}</TableCell>
                        <TableCell>{new Date(batch.expiryDate).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">₦{batch.costPrice.toFixed(2)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={status.className}>{status.label}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {confirmDeleteId === batch.id ? (
                            <div className="flex items-center justify-end gap-1">
                              <Button size="sm" variant="destructive" onClick={() => handleDelete(batch.id)}>Confirm</Button>
                              <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteId(null)}>Cancel</Button>
                            </div>
                          ) : (
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setConfirmDeleteId(batch.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No batches recorded for this product.</p>
            )}

            {/* Add new batch form */}
            <div className="border-t border-border pt-4 mt-2 space-y-3">
              <h4 className="text-sm font-semibold flex items-center gap-1.5"><Plus className="h-4 w-4" /> Add New Batch</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Batch Number</Label>
                  <Input placeholder="B2025-001" value={newBatch.batchNumber} onChange={e => setNewBatch(prev => ({ ...prev, batchNumber: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Quantity</Label>
                  <Input type="number" min={1} placeholder="0" value={newBatch.quantity} onChange={e => setNewBatch(prev => ({ ...prev, quantity: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Expiry Date</Label>
                  <Input type="date" value={newBatch.expiryDate} onChange={e => setNewBatch(prev => ({ ...prev, expiryDate: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Cost Price (₦)</Label>
                  <Input type="number" min={0} step="0.01" placeholder="0.00" value={newBatch.costPrice} onChange={e => setNewBatch(prev => ({ ...prev, costPrice: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Received Date</Label>
                  <Input type="date" value={newBatch.receivedAt} onChange={e => setNewBatch(prev => ({ ...prev, receivedAt: e.target.value }))} />
                </div>
                <div className="flex items-end">
                  <Button onClick={handleAddBatch} className="w-full gap-1.5">
                    <Plus className="h-4 w-4" /> Add Batch
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
