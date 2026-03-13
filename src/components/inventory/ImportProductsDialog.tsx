import { useState, useCallback, useRef } from "react";
import Papa from "papaparse";
import { Product } from "@/data/products";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileUp, Download, Upload, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ImportProductsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (products: Product[]) => void;
}

const REQUIRED_COLUMNS = [
  "name", "sku", "barcode", "supplier", "costPrice", "sellingPrice",
  "stockQuantity", "reorderLevel", "expiryDate", "category", "batchNumber",
] as const;

const TEMPLATE_HEADER = REQUIRED_COLUMNS.join(",");
const TEMPLATE_CSV = `${TEMPLATE_HEADER}\nExample Drug 100mg,EXD-100,1234567890123,SupplierName,5.00,9.99,100,20,2027-01-01,Category,B2025-001`;

interface ParsedRow {
  data: Record<string, string>;
  errors: string[];
  valid: boolean;
}

type ImportStep = "upload" | "preview" | "summary";

function validateRow(row: Record<string, string>): string[] {
  const errors: string[] = [];

  // Required text fields
  for (const field of ["name", "sku", "supplier", "category"] as const) {
    if (!row[field]?.trim()) errors.push(`${field} is required`);
  }

  // Numeric fields
  for (const field of ["costPrice", "sellingPrice"] as const) {
    const val = parseFloat(row[field]);
    if (isNaN(val) || val < 0) errors.push(`${field} must be a valid positive number`);
  }
  for (const field of ["stockQuantity", "reorderLevel"] as const) {
    const val = parseInt(row[field]);
    if (isNaN(val) || val < 0) errors.push(`${field} must be a valid non-negative integer`);
  }

  // Date validation (YYYY-MM-DD)
  if (row.expiryDate) {
    const match = /^\d{4}-\d{2}-\d{2}$/.test(row.expiryDate.trim());
    if (!match) {
      errors.push("expiryDate must be YYYY-MM-DD format");
    } else {
      const d = new Date(row.expiryDate.trim());
      if (isNaN(d.getTime())) errors.push("expiryDate is not a valid date");
    }
  } else {
    errors.push("expiryDate is required");
  }

  return errors;
}

export function ImportProductsDialog({ open, onOpenChange, onImport }: ImportProductsDialogProps) {
  const [step, setStep] = useState<ImportStep>("upload");
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [importedCount, setImportedCount] = useState(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [parseError, setParseError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setStep("upload");
    setParsedRows([]);
    setImportedCount(0);
    setSkippedCount(0);
    setParseError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) reset();
    onOpenChange(isOpen);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError("");

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (!results.data || results.data.length === 0) {
          setParseError("No data rows found in the CSV file.");
          return;
        }

        // Check headers
        const headers = results.meta.fields || [];
        const missing = REQUIRED_COLUMNS.filter((c) => !headers.includes(c));
        if (missing.length > 0) {
          setParseError(`Missing required columns: ${missing.join(", ")}`);
          return;
        }

        const rows: ParsedRow[] = (results.data as Record<string, string>[]).map((data) => {
          const errors = validateRow(data);
          return { data, errors, valid: errors.length === 0 };
        });

        setParsedRows(rows);
        setStep("preview");
      },
      error: () => {
        setParseError("Failed to parse the CSV file. Please check the format.");
      },
    });
  };

  const handleConfirmImport = () => {
    const validRows = parsedRows.filter((r) => r.valid);
    const products: Product[] = validRows.map((r, i) => ({
      id: String(Date.now() + i),
      name: r.data.name.trim(),
      sku: r.data.sku.trim(),
      barcode: r.data.barcode?.trim() || "",
      supplier: r.data.supplier.trim(),
      costPrice: parseFloat(r.data.costPrice),
      sellingPrice: parseFloat(r.data.sellingPrice),
      stockQuantity: parseInt(r.data.stockQuantity),
      reorderLevel: parseInt(r.data.reorderLevel),
      expiryDate: r.data.expiryDate.trim(),
      category: r.data.category.trim(),
      batchNumber: r.data.batchNumber?.trim() || "",
    }));

    onImport(products);
    setImportedCount(validRows.length);
    setSkippedCount(parsedRows.length - validRows.length);
    setStep("summary");
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([TEMPLATE_CSV], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "product-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Template downloaded");
  };

  const validCount = parsedRows.filter((r) => r.valid).length;
  const invalidCount = parsedRows.length - validCount;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-display">Import Products</DialogTitle>
          <DialogDescription>
            {step === "upload" && "Upload a CSV file to bulk import products."}
            {step === "preview" && "Review the parsed data before importing."}
            {step === "summary" && "Import complete."}
          </DialogDescription>
        </DialogHeader>

        {/* Step 1: Upload */}
        {step === "upload" && (
          <div className="space-y-4">
            <div
              className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
              <p className="text-sm font-medium text-foreground">Click to select a CSV file</p>
              <p className="text-xs text-muted-foreground mt-1">or drag and drop</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>

            {parseError && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                <XCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                <p className="text-sm text-destructive">{parseError}</p>
              </div>
            )}

            <div className="rounded-lg bg-muted p-3">
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">Expected columns:</p>
              <div className="flex flex-wrap gap-1">
                {REQUIRED_COLUMNS.map((col) => (
                  <Badge key={col} variant="secondary" className="text-xs">{col}</Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Preview */}
        {step === "preview" && (
          <div className="space-y-3 flex-1 min-h-0 flex flex-col">
            <div className="flex items-center gap-3 flex-wrap">
              <Badge variant="outline" className="gap-1">
                {parsedRows.length} rows parsed
              </Badge>
              <Badge variant="default" className="gap-1 bg-primary">
                <CheckCircle2 className="h-3 w-3" /> {validCount} valid
              </Badge>
              {invalidCount > 0 && (
                <Badge variant="destructive" className="gap-1">
                  <XCircle className="h-3 w-3" /> {invalidCount} invalid
                </Badge>
              )}
            </div>

            <ScrollArea className="flex-1 min-h-0 max-h-[400px] rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-10">#</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Errors</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedRows.map((row, i) => (
                    <TableRow key={i} className={cn(!row.valid && "bg-destructive/5")}>
                      <TableCell className="text-muted-foreground text-xs">{i + 1}</TableCell>
                      <TableCell>
                        {row.valid ? (
                          <CheckCircle2 className="h-4 w-4 text-primary" />
                        ) : (
                          <XCircle className="h-4 w-4 text-destructive" />
                        )}
                      </TableCell>
                      <TableCell className="font-medium max-w-[160px] truncate">{row.data.name || "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{row.data.sku || "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{row.data.supplier || "—"}</TableCell>
                      <TableCell className="text-right">{row.data.costPrice || "—"}</TableCell>
                      <TableCell className="text-right">{row.data.sellingPrice || "—"}</TableCell>
                      <TableCell className="text-right">{row.data.stockQuantity || "—"}</TableCell>
                      <TableCell>{row.data.expiryDate || "—"}</TableCell>
                      <TableCell className="max-w-[200px]">
                        {row.errors.length > 0 && (
                          <span className="text-xs text-destructive">{row.errors.join("; ")}</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>

            {invalidCount > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3">
                <AlertTriangle className="h-4 w-4 text-warning mt-0.5 shrink-0" />
                <p className="text-sm text-muted-foreground">
                  {invalidCount} invalid row{invalidCount > 1 ? "s" : ""} will be skipped during import.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Step 3: Summary */}
        {step === "summary" && (
          <div className="flex flex-col items-center justify-center py-8 text-center space-y-4">
            <CheckCircle2 className="h-16 w-16 text-primary" />
            <div>
              <p className="text-lg font-semibold text-foreground">Import Complete</p>
              <p className="text-sm text-muted-foreground mt-1">
                <span className="font-medium text-primary">{importedCount} product{importedCount !== 1 ? "s" : ""}</span> imported successfully
                {skippedCount > 0 && (
                  <>, <span className="font-medium text-destructive">{skippedCount} row{skippedCount !== 1 ? "s" : ""}</span> skipped</>
                )}
              </p>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          {step === "upload" && (
            <>
              <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
                <Download className="h-4 w-4 mr-1.5" /> Download Template
              </Button>
              <Button variant="outline" onClick={() => handleClose(false)}>Cancel</Button>
            </>
          )}
          {step === "preview" && (
            <>
              <Button variant="outline" onClick={reset}>Back</Button>
              <Button onClick={handleConfirmImport} disabled={validCount === 0}>
                <FileUp className="mr-1.5 h-3.5 w-3.5" /> Import {validCount} Product{validCount !== 1 ? "s" : ""}
              </Button>
            </>
          )}
          {step === "summary" && (
            <Button onClick={() => handleClose(false)}>Done</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
