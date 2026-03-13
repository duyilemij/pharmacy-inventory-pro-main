import { useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { useAuth } from "@/contexts/AuthContext";
import { logAuditEvent } from "@/lib/auditLog";
import { MOCK_PRODUCTS, Product } from "@/data/products";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Search, RotateCcw, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

interface SaleRecord {
  id: string;
  receiptNumber: string;
  date: string;
  cashier: string;
  items: { productId: string; name: string; quantity: number; unitPrice: number }[];
  total: number;
  paymentMethod: string;
}

interface ReturnRecord {
  id: string;
  originalSaleId: string;
  receiptNumber: string;
  returnedAt: string;
  processedBy: string;
  reason: string;
  notes: string;
  refundAmount: number;
  refundMethod: string;
  items: { productId: string; name: string; qty: number; unitPrice: number }[];
}

// Mock completed sales
const MOCK_SALES: SaleRecord[] = [
  {
    id: "s1", receiptNumber: "RCP-001", date: "2026-03-07T10:30:00Z", cashier: "Brian Ouma",
    items: [
      { productId: "1", name: "Paracetamol 500mg", quantity: 3, unitPrice: 150 },
      { productId: "2", name: "Amoxicillin 250mg", quantity: 1, unitPrice: 450 },
    ],
    total: 900, paymentMethod: "Cash",
  },
  {
    id: "s2", receiptNumber: "RCP-002", date: "2026-03-07T14:15:00Z", cashier: "Brian Ouma",
    items: [
      { productId: "3", name: "Cetirizine 10mg", quantity: 2, unitPrice: 200 },
    ],
    total: 400, paymentMethod: "Card",
  },
  {
    id: "s3", receiptNumber: "RCP-003", date: "2026-03-06T09:00:00Z", cashier: "Carol Wanjiku",
    items: [
      { productId: "4", name: "Vitamin D3 1000IU", quantity: 1, unitPrice: 850 },
      { productId: "5", name: "Omeprazole 20mg", quantity: 2, unitPrice: 350 },
    ],
    total: 1550, paymentMethod: "Bank Transfer",
  },
];

const RETURN_REASONS = [
  "Customer Complaint",
  "Wrong Product",
  "Damaged/Defective",
  "Overprescribed",
  "Other",
];

const ReturnsPage = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([...MOCK_PRODUCTS]);
  const [returns, setReturns] = useState<ReturnRecord[]>([]);
  const [selectedSale, setSelectedSale] = useState<SaleRecord | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [returnQtys, setReturnQtys] = useState<Record<string, number>>({});
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [refundMethod, setRefundMethod] = useState("Cash");

  const filteredSales = MOCK_SALES.filter(
    (s) =>
      searchQuery === "" ||
      s.receiptNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.cashier.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openReturnDialog = (sale: SaleRecord) => {
    setSelectedSale(sale);
    const checked: Record<string, boolean> = {};
    const qtys: Record<string, number> = {};
    sale.items.forEach((item) => {
      checked[item.productId] = false;
      qtys[item.productId] = item.quantity;
    });
    setCheckedItems(checked);
    setReturnQtys(qtys);
    setReason("");
    setNotes("");
    setRefundMethod("Cash");
  };

  const refundAmount = selectedSale
    ? selectedSale.items
        .filter((item) => checkedItems[item.productId])
        .reduce((sum, item) => sum + (returnQtys[item.productId] || 0) * item.unitPrice, 0)
    : 0;

  const processReturn = () => {
    if (!selectedSale || !user || !reason) return;

    const returnedItems = selectedSale.items
      .filter((item) => checkedItems[item.productId])
      .map((item) => ({
        productId: item.productId,
        name: item.name,
        qty: returnQtys[item.productId] || item.quantity,
        unitPrice: item.unitPrice,
      }));

    if (returnedItems.length === 0) {
      toast.error("Select at least one item to return");
      return;
    }

    // Restore inventory
    setProducts((prev) =>
      prev.map((p) => {
        const ri = returnedItems.find((r) => r.productId === p.id);
        return ri ? { ...p, stockQuantity: p.stockQuantity + ri.qty } : p;
      })
    );

    const returnRecord: ReturnRecord = {
      id: `RTN-${Date.now().toString(36)}`,
      originalSaleId: selectedSale.id,
      receiptNumber: selectedSale.receiptNumber,
      returnedAt: new Date().toISOString(),
      processedBy: user.name,
      reason,
      notes,
      refundAmount,
      refundMethod,
      items: returnedItems,
    };

    setReturns((prev) => [returnRecord, ...prev]);

    logAuditEvent(
      { id: user.id, name: user.name, role: user.role },
      "Return",
      `Return ${returnRecord.id} | Receipt: ${selectedSale.receiptNumber} | Refund: ₦${refundAmount.toLocaleString()}`
    );

    toast.success(`Return processed — ₦${refundAmount.toLocaleString()} refunded`);
    setSelectedSale(null);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Returns & Refunds</h1>
          <p className="text-sm text-muted-foreground">Process customer returns for completed sales</p>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by receipt number or cashier…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Sales table */}
        <div className="rounded-xl border shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Receipt No</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Cashier</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="w-32" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSales.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">No sales found</TableCell>
                </TableRow>
              ) : (
                filteredSales.map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell className="font-mono text-xs font-semibold">{sale.receiptNumber}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(sale.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </TableCell>
                    <TableCell>{sale.cashier}</TableCell>
                    <TableCell className="text-right font-semibold">₦{sale.total.toLocaleString()}</TableCell>
                    <TableCell>
                      <Button size="sm" variant="outline" onClick={() => openReturnDialog(sale)}>
                        <ArrowLeft className="h-3.5 w-3.5 mr-1" /> View & Return
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Returns History */}
        {returns.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-foreground">Returns History</h2>
            <div className="rounded-xl border shadow-sm overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Return ID</TableHead>
                    <TableHead>Original Receipt</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Processed By</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead className="text-right">Refund</TableHead>
                    <TableHead>Method</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {returns.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-xs font-semibold">{r.id}</TableCell>
                      <TableCell className="font-mono text-xs">{r.receiptNumber}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(r.returnedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </TableCell>
                      <TableCell>{r.processedBy}</TableCell>
                      <TableCell><Badge variant="outline">{r.reason}</Badge></TableCell>
                      <TableCell className="text-right font-semibold text-destructive">₦{r.refundAmount.toLocaleString()}</TableCell>
                      <TableCell><Badge variant="secondary">{r.refundMethod}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* Return Dialog */}
        <Dialog open={selectedSale !== null} onOpenChange={(v) => { if (!v) setSelectedSale(null); }}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display flex items-center gap-2">
                <RotateCcw className="h-5 w-5" /> Return — {selectedSale?.receiptNumber}
              </DialogTitle>
            </DialogHeader>
            {selectedSale && (
              <div className="space-y-4">
                <div className="text-sm text-muted-foreground">
                  Sale by {selectedSale.cashier} on{" "}
                  {new Date(selectedSale.date).toLocaleDateString()} · {selectedSale.paymentMethod}
                </div>

                {/* Items */}
                <div className="space-y-2">
                  {selectedSale.items.map((item) => (
                    <div key={item.productId} className="flex items-center gap-3 rounded-lg border p-3">
                      <Checkbox
                        checked={checkedItems[item.productId] || false}
                        onCheckedChange={(v) => setCheckedItems((prev) => ({ ...prev, [item.productId]: !!v }))}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">₦{item.unitPrice} × {item.quantity}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Label className="text-xs">Qty:</Label>
                        <Input
                          type="number"
                          min={1}
                          max={item.quantity}
                          value={returnQtys[item.productId] || item.quantity}
                          onChange={(e) =>
                            setReturnQtys((prev) => ({
                              ...prev,
                              [item.productId]: Math.min(item.quantity, Math.max(1, parseInt(e.target.value) || 1)),
                            }))
                          }
                          className="w-16 h-8 text-center"
                          disabled={!checkedItems[item.productId]}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Reason */}
                <div className="space-y-2">
                  <Label>Reason for Return</Label>
                  <Select value={reason} onValueChange={setReason}>
                    <SelectTrigger><SelectValue placeholder="Select reason…" /></SelectTrigger>
                    <SelectContent>
                      {RETURN_REASONS.map((r) => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Additional details…" />
                </div>

                <div className="space-y-2">
                  <Label>Refund Method</Label>
                  <Select value={refundMethod} onValueChange={setRefundMethod}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cash">Cash</SelectItem>
                      <SelectItem value="Card">Card</SelectItem>
                      <SelectItem value="Store Credit">Store Credit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="rounded-lg bg-destructive/10 p-4 text-center">
                  <p className="text-sm text-muted-foreground">Refund Amount</p>
                  <p className="text-2xl font-bold text-destructive">₦{refundAmount.toLocaleString()}</p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedSale(null)}>Cancel</Button>
              <Button
                variant="destructive"
                disabled={refundAmount === 0 || !reason}
                onClick={processReturn}
              >
                <RotateCcw className="h-4 w-4 mr-1.5" /> Process Return
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
};

export default ReturnsPage;
