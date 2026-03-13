import { Product } from "@/data/products";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, PackagePlus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface InventoryTableProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onStockAdjust: (product: Product) => void;
  onDelete: (productId: string) => void;
}

export function InventoryTable({ products, onEdit, onStockAdjust, onDelete }: InventoryTableProps) {
  const { hasRole, isAdmin } = useAuth();
  const canAdjustStock = isAdmin || hasRole("pharmacist");

  const isLowStock = (p: Product) => p.stockQuantity <= p.reorderLevel;
  const isNearExpiry = (p: Product) => {
    const days = Math.ceil((new Date(p.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days <= 90 && days > 0;
  };
  const isExpired = (p: Product) => new Date(p.expiryDate) < new Date();

  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Product Name</TableHead>
            <TableHead>SKU</TableHead>
            <TableHead className="hidden md:table-cell">Barcode</TableHead>
            <TableHead className="hidden lg:table-cell">Supplier</TableHead>
            <TableHead className="text-right">Cost</TableHead>
            <TableHead className="text-right">Price</TableHead>
            <TableHead className="text-right">Stock</TableHead>
            <TableHead className="text-right hidden sm:table-cell">Reorder</TableHead>
            <TableHead>Expiry</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.length === 0 ? (
            <TableRow>
              <TableCell colSpan={10} className="h-24 text-center text-muted-foreground">
                No products found.
              </TableCell>
            </TableRow>
          ) : (
            products.map((product) => (
              <TableRow
                key={product.id}
                className={cn(
                  isExpired(product) && "bg-destructive/5",
                  isLowStock(product) && !isExpired(product) && "bg-destructive/5",
                  isNearExpiry(product) && !isLowStock(product) && "bg-warning/5"
                )}
              >
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {product.name}
                    {isLowStock(product) && (
                      <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Low</Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{product.sku}</TableCell>
                <TableCell className="hidden md:table-cell font-mono text-xs text-muted-foreground">{product.barcode}</TableCell>
                <TableCell className="hidden lg:table-cell text-muted-foreground">{product.supplier}</TableCell>
                <TableCell className="text-right">₦{product.costPrice.toFixed(2)}</TableCell>
                <TableCell className="text-right font-medium">₦{product.sellingPrice.toFixed(2)}</TableCell>
                <TableCell className="text-right">
                  <span className={cn(
                    "font-semibold",
                    isLowStock(product) ? "text-destructive" : "text-foreground"
                  )}>
                    {product.stockQuantity}
                  </span>
                </TableCell>
                <TableCell className="text-right hidden sm:table-cell text-muted-foreground">{product.reorderLevel}</TableCell>
                <TableCell>
                  <span className={cn(
                    "text-sm",
                    isExpired(product) && "text-destructive font-semibold",
                    isNearExpiry(product) && !isExpired(product) && "text-warning font-medium",
                  )}>
                    {new Date(product.expiryDate).toLocaleDateString()}
                    {isExpired(product) && (
                      <Badge variant="destructive" className="ml-2 text-[10px] px-1.5 py-0">Expired</Badge>
                    )}
                    {isNearExpiry(product) && !isExpired(product) && (
                      <Badge className="ml-2 text-[10px] px-1.5 py-0 bg-warning text-warning-foreground">Soon</Badge>
                    )}
                  </span>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(product)}>
                        <Pencil className="mr-2 h-3.5 w-3.5" /> Edit
                      </DropdownMenuItem>
                      {canAdjustStock && (
                        <DropdownMenuItem onClick={() => onStockAdjust(product)}>
                          <PackagePlus className="mr-2 h-3.5 w-3.5" /> Adjust Stock
                        </DropdownMenuItem>
                      )}
                      {isAdmin && (
                        <DropdownMenuItem onClick={() => onDelete(product.id)} className="text-destructive">
                          <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
