import { useMemo, useRef } from "react";
import { MOCK_PRODUCTS } from "@/data/products";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { FileDown, Printer, PackageSearch } from "lucide-react";
import { toast } from "sonner";

const ReorderReport = () => {
  const tableRef = useRef<HTMLDivElement>(null);

  const grouped = useMemo(() => {
    const items = MOCK_PRODUCTS
      .filter((p) => p.stockQuantity <= p.reorderLevel)
      .map((p) => ({
        name: p.name,
        sku: p.sku,
        supplier: p.supplier,
        currentStock: p.stockQuantity,
        reorderLevel: p.reorderLevel,
        suggestedOrder: p.reorderLevel - p.stockQuantity,
      }));

    const map = new Map<string, typeof items>();
    for (const item of items) {
      const list = map.get(item.supplier) || [];
      list.push(item);
      map.set(item.supplier, list);
    }
    return map;
  }, []);

  const allItems = useMemo(() => Array.from(grouped.values()).flat(), [grouped]);

  const handleExportCSV = () => {
    const rows = [
      ["Supplier", "Product Name", "SKU", "Current Stock", "Reorder Level", "Suggested Order Qty"],
      ...allItems.map((i) => [i.supplier, i.name, i.sku, i.currentStock, i.reorderLevel, i.suggestedOrder]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reorder-report-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Reorder report exported as CSV");
  };

  const handlePrint = () => {
    const printContent = tableRef.current;
    if (!printContent) return;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <html><head><title>Reorder Report</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; }
        h1 { font-size: 18px; margin-bottom: 4px; }
        p { font-size: 12px; color: #666; margin-bottom: 16px; }
        h2 { font-size: 14px; margin: 20px 0 8px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border: 1px solid #ddd; padding: 6px 10px; text-align: left; }
        th { background: #f5f5f5; font-weight: 600; }
        .right { text-align: right; }
      </style></head><body>
      <h1>Reorder Report</h1>
      <p>Generated: ${new Date().toLocaleString()} — ${allItems.length} items need reordering</p>
      ${Array.from(grouped.entries()).map(([supplier, items]) => `
        <h2>${supplier} (${items.length} items)</h2>
        <table>
          <tr><th>Product</th><th>SKU</th><th class="right">Current Stock</th><th class="right">Reorder Level</th><th class="right">Suggested Order</th></tr>
          ${items.map((i) => `<tr><td>${i.name}</td><td>${i.sku}</td><td class="right">${i.currentStock}</td><td class="right">${i.reorderLevel}</td><td class="right">${i.suggestedOrder}</td></tr>`).join("")}
        </table>
      `).join("")}
      </body></html>
    `);
    win.document.close();
    win.print();
  };

  if (allItems.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <PackageSearch className="h-12 w-12 text-muted-foreground/40 mb-4" />
          <p className="text-lg font-medium text-foreground">All stocked up!</p>
          <p className="text-sm text-muted-foreground">No products are currently at or below their reorder level.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="text-sm text-muted-foreground">
            <Badge variant="destructive" className="mr-2">{allItems.length}</Badge>
            products at or below reorder level across {grouped.size} suppliers
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <FileDown className="h-4 w-4 mr-1.5" /> Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-1.5" /> Print
          </Button>
        </div>
      </div>

      <div ref={tableRef} className="space-y-4">
        {Array.from(grouped.entries()).map(([supplier, items]) => (
          <Card key={supplier}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-display">{supplier}</CardTitle>
              <CardDescription>{items.length} product{items.length > 1 ? "s" : ""} to reorder</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Product Name</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead className="text-right">Current Stock</TableHead>
                      <TableHead className="text-right">Reorder Level</TableHead>
                      <TableHead className="text-right">Suggested Order Qty</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow key={item.sku}>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-muted-foreground">{item.sku}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={item.currentStock === 0 ? "destructive" : "outline"}>
                            {item.currentStock}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{item.reorderLevel}</TableCell>
                        <TableCell className="text-right font-semibold text-primary">{item.suggestedOrder}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ReorderReport;
