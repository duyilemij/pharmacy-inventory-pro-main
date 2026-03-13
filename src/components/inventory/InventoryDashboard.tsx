import { useState } from "react";
import { Product, Batch, MOCK_PRODUCTS } from "@/data/products";
import { InventoryTable } from "./InventoryTable";
import { InventoryToolbar } from "./InventoryToolbar";
import { InventoryAlerts } from "./InventoryAlerts";
import { AddProductDialog } from "./AddProductDialog";
import { StockAdjustmentDialog } from "./StockAdjustmentDialog";
import { BatchManagementDialog } from "./BatchManagementDialog";
import { ImportProductsDialog } from "./ImportProductsDialog";
import { Badge } from "@/components/ui/badge";
import { Package, AlertTriangle, Clock } from "lucide-react";

function syncProductWithBatches(product: Product): Product {
  const batches = product.batches || [];
  if (batches.length === 0) return product;
  const sorted = [...batches].sort((a, b) =>
    new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
  );
  const earliest = sorted[0];
  return {
    ...product,
    batches,
    stockQuantity: batches.reduce((s, b) => s + b.quantity, 0),
    expiryDate: earliest.expiryDate,
    batchNumber: earliest.batchNumber,
  };
}

const InventoryDashboard = () => {
  const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [stockAdjustProduct, setStockAdjustProduct] = useState<Product | null>(null);
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);

  const lowStockProducts = products.filter(p => p.stockQuantity <= p.reorderLevel);
  const nearExpiryProducts = products.filter(p => {
    const daysUntilExpiry = Math.ceil((new Date(p.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 90 && daysUntilExpiry > 0;
  });
  const expiredProducts = products.filter(p => new Date(p.expiryDate) < new Date());

  const categories = [...new Set(products.map(p => p.category))];

  const filteredProducts = products.filter(p => {
    const matchesSearch = searchQuery === "" ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.includes(searchQuery) ||
      p.supplier.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = categoryFilter === "all" || p.category === categoryFilter;

    const matchesStock = stockFilter === "all" ||
      (stockFilter === "low" && p.stockQuantity <= p.reorderLevel) ||
      (stockFilter === "expiring" && (() => {
        const days = Math.ceil((new Date(p.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        return days <= 90 && days > 0;
      })()) ||
      (stockFilter === "expired" && new Date(p.expiryDate) < new Date());

    return matchesSearch && matchesCategory && matchesStock;
  });

  const handleAddProduct = (product: Omit<Product, "id">) => {
    const newProduct: Product = { ...product, id: String(Date.now()) };
    setProducts(prev => [...prev, newProduct]);
    setAddDialogOpen(false);
  };

  const handleEditProduct = (product: Product) => {
    setProducts(prev => prev.map(p => p.id === product.id ? product : p));
    setEditProduct(null);
  };

  const handleStockAdjustment = (productId: string, adjustment: number) => {
    setProducts(prev => prev.map(p =>
      p.id === productId ? { ...p, stockQuantity: Math.max(0, p.stockQuantity + adjustment) } : p
    ));
    setStockAdjustProduct(null);
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts(prev => prev.filter(p => p.id !== productId));
  };

  const handleAddBatch = (productId: string, batch: Omit<Batch, "id">) => {
    const newBatch: Batch = { ...batch, id: Date.now().toString(36) };
    setProducts(prev => prev.map(p => {
      if (p.id !== productId) return p;
      const updatedBatches = [...(p.batches || []), newBatch];
      return syncProductWithBatches({ ...p, batches: updatedBatches });
    }));
  };

  const handleDeleteBatch = (productId: string, batchId: string) => {
    setProducts(prev => prev.map(p => {
      if (p.id !== productId) return p;
      const updatedBatches = (p.batches || []).filter(b => b.id !== batchId);
      if (updatedBatches.length === 0) {
        return { ...p, batches: [], stockQuantity: 0 };
      }
      return syncProductWithBatches({ ...p, batches: updatedBatches });
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Inventory Management</h1>
          <p className="text-sm text-muted-foreground">Manage your pharmacy stock, products and suppliers</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1.5 py-1">
            <Package className="h-3.5 w-3.5" />
            {products.length} Products
          </Badge>
          {lowStockProducts.length > 0 && (
            <Badge variant="destructive" className="gap-1.5 py-1">
              <AlertTriangle className="h-3.5 w-3.5" />
              {lowStockProducts.length} Low Stock
            </Badge>
          )}
          {(nearExpiryProducts.length + expiredProducts.length) > 0 && (
            <Badge className="gap-1.5 py-1 bg-warning text-warning-foreground">
              <Clock className="h-3.5 w-3.5" />
              {nearExpiryProducts.length + expiredProducts.length} Expiry Alerts
            </Badge>
          )}
        </div>
      </div>

      {/* Alerts */}
      <InventoryAlerts
        lowStockProducts={lowStockProducts}
        nearExpiryProducts={nearExpiryProducts}
        expiredProducts={expiredProducts}
      />

      {/* Toolbar */}
      <InventoryToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        categoryFilter={categoryFilter}
        onCategoryChange={setCategoryFilter}
        stockFilter={stockFilter}
        onStockFilterChange={setStockFilter}
        categories={categories}
        onAddProduct={() => setAddDialogOpen(true)}
        onBatchManagement={() => setBatchDialogOpen(true)}
        onImportProducts={() => setImportDialogOpen(true)}
      />

      {/* Table */}
      <InventoryTable
        products={filteredProducts}
        onEdit={setEditProduct}
        onStockAdjust={setStockAdjustProduct}
        onDelete={handleDeleteProduct}
      />

      {/* Dialogs */}
      <AddProductDialog
        open={addDialogOpen || editProduct !== null}
        onOpenChange={(open) => {
          if (!open) { setAddDialogOpen(false); setEditProduct(null); }
        }}
        product={editProduct}
        onSave={(product) => {
          if (editProduct) handleEditProduct({ ...product, id: editProduct.id } as Product);
          else handleAddProduct(product);
        }}
      />

      <StockAdjustmentDialog
        open={stockAdjustProduct !== null}
        onOpenChange={(open) => { if (!open) setStockAdjustProduct(null); }}
        product={stockAdjustProduct}
        onAdjust={handleStockAdjustment}
      />

      <BatchManagementDialog
        open={batchDialogOpen}
        onOpenChange={setBatchDialogOpen}
        products={products}
        onAddBatch={handleAddBatch}
        onDeleteBatch={handleDeleteBatch}
      />

      <ImportProductsDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImport={(newProducts) => {
          setProducts(prev => [...prev, ...newProducts]);
          setImportDialogOpen(false);
        }}
      />
    </div>
  );
};

export default InventoryDashboard;
