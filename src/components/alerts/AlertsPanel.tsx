import { useState, useMemo } from "react";
import { MOCK_PRODUCTS, Product } from "@/data/products";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, Clock, XCircle, CheckCircle2, Bell, BellOff } from "lucide-react";
import { toast } from "sonner";

type AlertType = "low_stock" | "expiring" | "out_of_stock";

interface Alert {
  id: string;
  type: AlertType;
  product: Product;
  message: string;
  acknowledged: boolean;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  createdAt: string;
}

function generateAlerts(products: Product[]): Alert[] {
  const alerts: Alert[] = [];
  const now = new Date();

  products.forEach((p) => {
    // Stock alerts
    if (p.stockQuantity === 0) {
      alerts.push({
        id: `oos-${p.id}`,
        type: "out_of_stock",
        product: p,
        message: `${p.name} is out of stock`,
        acknowledged: false,
        createdAt: now.toISOString(),
      });
    } else if (p.stockQuantity <= p.reorderLevel) {
      alerts.push({
        id: `low-${p.id}`,
        type: "low_stock",
        product: p,
        message: `${p.name} stock (${p.stockQuantity}) is at or below reorder level (${p.reorderLevel})`,
        acknowledged: false,
        createdAt: now.toISOString(),
      });
    }

    // Expiry alerts — check per-batch if available
    const batchesToCheck = (p.batches && p.batches.length > 0)
      ? p.batches.map(b => ({ expiryDate: b.expiryDate, batchNumber: b.batchNumber, quantity: b.quantity }))
      : [{ expiryDate: p.expiryDate, batchNumber: p.batchNumber, quantity: p.stockQuantity }];

    batchesToCheck.forEach((batch, idx) => {
      const daysUntilExpiry = Math.ceil(
        (new Date(batch.expiryDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (daysUntilExpiry <= 0) {
        alerts.push({
          id: `exp-${p.id}-${idx}`,
          type: "expiring",
          product: { ...p, expiryDate: batch.expiryDate, batchNumber: batch.batchNumber, stockQuantity: batch.quantity },
          message: `${p.name} batch ${batch.batchNumber} has expired (${batch.expiryDate})`,
          acknowledged: false,
          createdAt: now.toISOString(),
        });
      } else if (daysUntilExpiry <= 90) {
        alerts.push({
          id: `expw-${p.id}-${idx}`,
          type: "expiring",
          product: { ...p, expiryDate: batch.expiryDate, batchNumber: batch.batchNumber, stockQuantity: batch.quantity },
          message: `${p.name} batch ${batch.batchNumber} expires in ${daysUntilExpiry} days`,
          acknowledged: false,
          createdAt: now.toISOString(),
        });
      }
    });
  });

  return alerts;
}

const alertConfig: Record<AlertType, { label: string; icon: typeof AlertTriangle; colorClass: string; badgeClass: string }> = {
  low_stock: { label: "Low Stock", icon: AlertTriangle, colorClass: "text-warning", badgeClass: "bg-warning/10 text-warning border-warning/30" },
  expiring: { label: "Expiring", icon: Clock, colorClass: "text-destructive", badgeClass: "bg-destructive/10 text-destructive border-destructive/30" },
  out_of_stock: { label: "Out of Stock", icon: XCircle, colorClass: "text-destructive", badgeClass: "bg-destructive/10 text-destructive border-destructive/30" },
};

export default function AlertsPanel() {
  const [alerts, setAlerts] = useState<Alert[]>(() => generateAlerts(MOCK_PRODUCTS));
  const [activeTab, setActiveTab] = useState("all");

  const counts = useMemo(() => ({
    all: alerts.filter((a) => !a.acknowledged).length,
    low_stock: alerts.filter((a) => a.type === "low_stock" && !a.acknowledged).length,
    expiring: alerts.filter((a) => a.type === "expiring" && !a.acknowledged).length,
    out_of_stock: alerts.filter((a) => a.type === "out_of_stock" && !a.acknowledged).length,
    acknowledged: alerts.filter((a) => a.acknowledged).length,
  }), [alerts]);

  const filteredAlerts = useMemo(() => {
    if (activeTab === "acknowledged") return alerts.filter((a) => a.acknowledged);
    if (activeTab === "all") return alerts.filter((a) => !a.acknowledged);
    return alerts.filter((a) => a.type === activeTab && !a.acknowledged);
  }, [alerts, activeTab]);

  const handleAcknowledge = (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId
          ? { ...a, acknowledged: true, acknowledgedAt: new Date().toISOString(), acknowledgedBy: "Manager" }
          : a
      )
    );
    toast.success("Alert acknowledged");
  };

  const handleAcknowledgeAll = () => {
    const tab = activeTab === "all" ? null : activeTab === "acknowledged" ? null : activeTab;
    setAlerts((prev) =>
      prev.map((a) => {
        if (a.acknowledged) return a;
        if (tab && a.type !== tab) return a;
        return { ...a, acknowledged: true, acknowledgedAt: new Date().toISOString(), acknowledgedBy: "Manager" };
      })
    );
    toast.success("All visible alerts acknowledged");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Alerts Panel</h1>
          <p className="text-sm text-muted-foreground">Monitor stock levels and product expiry dates</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1.5 py-1">
            <Bell className="h-3.5 w-3.5" />
            {counts.all} Active
          </Badge>
          <Badge variant="secondary" className="gap-1.5 py-1">
            <BellOff className="h-3.5 w-3.5" />
            {counts.acknowledged} Acknowledged
          </Badge>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {(["low_stock", "expiring", "out_of_stock"] as AlertType[]).map((type) => {
          const config = alertConfig[type];
          const Icon = config.icon;
          const count = counts[type];
          return (
            <Card key={type} className={count > 0 ? "border-destructive/20" : ""}>
              <CardContent className="flex items-center gap-4 p-5">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent`}>
                  <Icon className={`h-5 w-5 ${config.colorClass}`} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{config.label}</p>
                  <p className="font-display text-2xl font-bold text-foreground">{count}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Alerts Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Alert Details</CardTitle>
            {activeTab !== "acknowledged" && counts.all > 0 && (
              <Button variant="outline" size="sm" onClick={handleAcknowledgeAll}>
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                Acknowledge All
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
              <TabsTrigger value="low_stock">Low Stock ({counts.low_stock})</TabsTrigger>
              <TabsTrigger value="expiring">Expiring ({counts.expiring})</TabsTrigger>
              <TabsTrigger value="out_of_stock">Out of Stock ({counts.out_of_stock})</TabsTrigger>
              <TabsTrigger value="acknowledged">Acknowledged ({counts.acknowledged})</TabsTrigger>
            </TabsList>

            {["all", "low_stock", "expiring", "out_of_stock", "acknowledged"].map((tab) => (
              <TabsContent key={tab} value={tab}>
                {filteredAlerts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <CheckCircle2 className="mb-2 h-10 w-10" />
                    <p className="text-sm font-medium">No alerts in this category</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Current Qty</TableHead>
                        <TableHead>Reorder Level</TableHead>
                        <TableHead>Expiry Date</TableHead>
                        <TableHead>Message</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredAlerts.map((alert) => {
                        const config = alertConfig[alert.type];
                        const Icon = config.icon;
                        return (
                          <TableRow key={alert.id}>
                            <TableCell>
                              <Badge variant="outline" className={config.badgeClass}>
                                <Icon className="mr-1 h-3 w-3" />
                                {config.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-medium">{alert.product.name}</TableCell>
                            <TableCell>
                              <span className={alert.product.stockQuantity <= alert.product.reorderLevel ? "font-semibold text-destructive" : ""}>
                                {alert.product.stockQuantity}
                              </span>
                            </TableCell>
                            <TableCell>{alert.product.reorderLevel}</TableCell>
                            <TableCell>{alert.product.expiryDate}</TableCell>
                            <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                              {alert.message}
                            </TableCell>
                            <TableCell className="text-right">
                              {alert.acknowledged ? (
                                <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                                  {alert.acknowledgedBy}
                                </span>
                              ) : (
                                <Button variant="ghost" size="sm" onClick={() => handleAcknowledge(alert.id)}>
                                  Acknowledge
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
