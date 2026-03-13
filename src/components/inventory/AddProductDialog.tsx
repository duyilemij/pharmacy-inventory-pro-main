import { useState, useEffect } from "react";
import { Product } from "@/data/products";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Barcode, Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface AddProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onSave: (product: Omit<Product, "id">) => void;
}

const emptyProduct = {
  name: "", sku: "", barcode: "", supplier: "", costPrice: 0, sellingPrice: 0,
  stockQuantity: 0, reorderLevel: 0, expiryDate: "", category: "", batchNumber: "",
};

type FormErrors = Partial<Record<keyof typeof emptyProduct, string>>;

function generateBarcode(): string {
  // Generate a 13-digit EAN-13 style barcode
  const prefix = "615"; // Nigeria GS1 prefix
  let code = prefix;
  for (let i = 0; i < 9; i++) {
    code += Math.floor(Math.random() * 10).toString();
  }
  // Calculate check digit
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(code[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return code + checkDigit.toString();
}

export function AddProductDialog({ open, onOpenChange, product, onSave }: AddProductDialogProps) {
  const [form, setForm] = useState(emptyProduct);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (product) {
      const { id, ...rest } = product;
      setForm(rest);
    } else {
      setForm(emptyProduct);
    }
    setErrors({});
    setTouched(new Set());
  }, [product, open]);

  const validate = (data: typeof emptyProduct): FormErrors => {
    const errs: FormErrors = {};
    if (!data.name.trim()) errs.name = "Product name is required";
    if (!data.sku.trim()) errs.sku = "SKU is required";
    if (!data.barcode.trim()) errs.barcode = "Barcode is required";
    if (!data.supplier.trim()) errs.supplier = "Supplier is required";
    if (data.costPrice <= 0) errs.costPrice = "Must be greater than 0";
    if (data.sellingPrice <= 0) errs.sellingPrice = "Must be greater than 0";
    if (data.sellingPrice < data.costPrice) errs.sellingPrice = "Must be ≥ cost price";
    if (!data.batchNumber.trim()) errs.batchNumber = "Batch number is required";
    if (!data.expiryDate) errs.expiryDate = "Expiry date is required";
    else {
      const expiry = new Date(data.expiryDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (expiry < today) errs.expiryDate = "Date cannot be in the past";
    }
    if (data.reorderLevel < 0) errs.reorderLevel = "Cannot be negative";
    return errs;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    setTouched(new Set(Object.keys(emptyProduct)));
    if (Object.keys(validationErrors).length > 0) {
      toast.error("Please fix the errors before saving");
      return;
    }
    onSave(form);
    toast.success(product ? "Product updated" : "Product added");
  };

  const update = (field: string, value: string | number) => {
    const next = { ...form, [field]: value };
    setForm(next);
    if (touched.has(field)) {
      const newErrors = validate(next);
      setErrors(prev => {
        const copy = { ...prev };
        if (newErrors[field as keyof FormErrors]) {
          copy[field as keyof FormErrors] = newErrors[field as keyof FormErrors];
        } else {
          delete copy[field as keyof FormErrors];
        }
        return copy;
      });
    }
  };

  const handleBlur = (field: string) => {
    setTouched(prev => new Set(prev).add(field));
    const newErrors = validate(form);
    setErrors(prev => {
      const copy = { ...prev };
      if (newErrors[field as keyof FormErrors]) {
        copy[field as keyof FormErrors] = newErrors[field as keyof FormErrors];
      } else {
        delete copy[field as keyof FormErrors];
      }
      return copy;
    });
  };

  const handleGenerateBarcode = () => {
    const barcode = generateBarcode();
    update("barcode", barcode);
    setTouched(prev => new Set(prev).add("barcode"));
    toast.success("Barcode generated: " + barcode);
  };

  const fieldError = (field: string) =>
    touched.has(field) && errors[field as keyof FormErrors]
      ? errors[field as keyof FormErrors]
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">
            {product ? "Edit Product" : "Add New Product"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            {/* Product Name */}
            <div className="col-span-2">
              <Label htmlFor="name">Product Name <span className="text-destructive">*</span></Label>
              <Input id="name" value={form.name} onChange={e => update("name", e.target.value)} onBlur={() => handleBlur("name")} placeholder="e.g. Paracetamol 500mg" className={fieldError("name") ? "border-destructive" : ""} />
              {fieldError("name") && <p className="text-xs text-destructive mt-1">{fieldError("name")}</p>}
            </div>

            {/* SKU */}
            <div>
              <Label htmlFor="sku">SKU <span className="text-destructive">*</span></Label>
              <Input id="sku" value={form.sku} onChange={e => update("sku", e.target.value)} onBlur={() => handleBlur("sku")} placeholder="e.g. PCM-500" className={fieldError("sku") ? "border-destructive" : ""} />
              {fieldError("sku") && <p className="text-xs text-destructive mt-1">{fieldError("sku")}</p>}
            </div>

            {/* Barcode with auto-generate */}
            <div>
              <Label htmlFor="barcode">Barcode <span className="text-destructive">*</span></Label>
              <div className="flex gap-1.5">
                <Input id="barcode" value={form.barcode} onChange={e => update("barcode", e.target.value)} onBlur={() => handleBlur("barcode")} placeholder="Scan or generate" className={cn("flex-1", fieldError("barcode") ? "border-destructive" : "")} />
                <Button type="button" variant="outline" size="icon" onClick={handleGenerateBarcode} title="Auto-generate barcode">
                  <Wand2 className="h-4 w-4" />
                </Button>
              </div>
              {fieldError("barcode") && <p className="text-xs text-destructive mt-1">{fieldError("barcode")}</p>}
            </div>

            {/* Category */}
            <div>
              <Label htmlFor="category">Category</Label>
              <Input id="category" value={form.category} onChange={e => update("category", e.target.value)} placeholder="e.g. Pain Relief" />
            </div>

            {/* Supplier */}
            <div>
              <Label htmlFor="supplier">Supplier <span className="text-destructive">*</span></Label>
              <Input id="supplier" value={form.supplier} onChange={e => update("supplier", e.target.value)} onBlur={() => handleBlur("supplier")} placeholder="e.g. PharmaCorp" className={fieldError("supplier") ? "border-destructive" : ""} />
              {fieldError("supplier") && <p className="text-xs text-destructive mt-1">{fieldError("supplier")}</p>}
            </div>

            {/* Cost Price */}
            <div>
              <Label htmlFor="costPrice">Cost Price <span className="text-destructive">*</span></Label>
              <Input id="costPrice" type="number" step="0.01" min="0" value={form.costPrice || ""} onChange={e => update("costPrice", parseFloat(e.target.value) || 0)} onBlur={() => handleBlur("costPrice")} className={fieldError("costPrice") ? "border-destructive" : ""} />
              {fieldError("costPrice") && <p className="text-xs text-destructive mt-1">{fieldError("costPrice")}</p>}
            </div>

            {/* Selling Price */}
            <div>
              <Label htmlFor="sellingPrice">Selling Price <span className="text-destructive">*</span></Label>
              <Input id="sellingPrice" type="number" step="0.01" min="0" value={form.sellingPrice || ""} onChange={e => update("sellingPrice", parseFloat(e.target.value) || 0)} onBlur={() => handleBlur("sellingPrice")} className={fieldError("sellingPrice") ? "border-destructive" : ""} />
              {fieldError("sellingPrice") && <p className="text-xs text-destructive mt-1">{fieldError("sellingPrice")}</p>}
            </div>

            {/* Stock Quantity */}
            <div>
              <Label htmlFor="stockQuantity">Stock Quantity</Label>
              <Input id="stockQuantity" type="number" min="0" value={form.stockQuantity || ""} onChange={e => update("stockQuantity", parseInt(e.target.value) || 0)} />
            </div>

            {/* Reorder Level */}
            <div>
              <Label htmlFor="reorderLevel">Reorder Level <span className="text-destructive">*</span></Label>
              <Input id="reorderLevel" type="number" min="0" value={form.reorderLevel || ""} onChange={e => update("reorderLevel", parseInt(e.target.value) || 0)} onBlur={() => handleBlur("reorderLevel")} className={fieldError("reorderLevel") ? "border-destructive" : ""} />
              {fieldError("reorderLevel") && <p className="text-xs text-destructive mt-1">{fieldError("reorderLevel")}</p>}
            </div>

            {/* Expiry Date */}
            <div>
              <Label htmlFor="expiryDate">Expiry Date <span className="text-destructive">*</span></Label>
              <Input id="expiryDate" type="date" value={form.expiryDate} onChange={e => update("expiryDate", e.target.value)} onBlur={() => handleBlur("expiryDate")} className={fieldError("expiryDate") ? "border-destructive" : ""} />
              {fieldError("expiryDate") && <p className="text-xs text-destructive mt-1">{fieldError("expiryDate")}</p>}
            </div>

            {/* Batch Number */}
            <div>
              <Label htmlFor="batchNumber">Batch Number <span className="text-destructive">*</span></Label>
              <Input id="batchNumber" value={form.batchNumber} onChange={e => update("batchNumber", e.target.value)} onBlur={() => handleBlur("batchNumber")} placeholder="e.g. B2024-001" className={fieldError("batchNumber") ? "border-destructive" : ""} />
              {fieldError("batchNumber") && <p className="text-xs text-destructive mt-1">{fieldError("batchNumber")}</p>}
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">
              <Barcode className="h-4 w-4 mr-1.5" />
              {product ? "Save Changes" : "Add Product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
