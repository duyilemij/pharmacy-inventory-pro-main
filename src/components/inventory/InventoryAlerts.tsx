import { Product } from "@/data/products";
import { AlertTriangle, Clock, XCircle } from "lucide-react";

interface InventoryAlertsProps {
  lowStockProducts: Product[];
  nearExpiryProducts: Product[];
  expiredProducts: Product[];
}

export function InventoryAlerts({ lowStockProducts, nearExpiryProducts, expiredProducts }: InventoryAlertsProps) {
  if (lowStockProducts.length === 0 && nearExpiryProducts.length === 0 && expiredProducts.length === 0) return null;

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {lowStockProducts.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div>
            <p className="text-sm font-semibold text-destructive">Low Stock Alert</p>
            <p className="text-xs text-muted-foreground">
              {lowStockProducts.map(p => p.name).join(", ")}
            </p>
          </div>
        </div>
      )}
      {nearExpiryProducts.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/5 p-3">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <div>
            <p className="text-sm font-semibold text-warning">Expiring Soon</p>
            <p className="text-xs text-muted-foreground">
              {nearExpiryProducts.map(p => p.name).join(", ")}
            </p>
          </div>
        </div>
      )}
      {expiredProducts.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <div>
            <p className="text-sm font-semibold text-destructive">Expired Products</p>
            <p className="text-xs text-muted-foreground">
              {expiredProducts.map(p => p.name).join(", ")}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
