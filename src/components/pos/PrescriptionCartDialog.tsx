import { useState } from "react";
import { Prescription } from "@/data/prescriptions";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, FileText, ShoppingCart } from "lucide-react";

interface PrescriptionCartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prescriptions: Prescription[];
  onLoadToCart: (prescription: Prescription) => void;
}

const PrescriptionCartDialog = ({
  open,
  onOpenChange,
  prescriptions,
  onLoadToCart,
}: PrescriptionCartDialogProps) => {
  const [search, setSearch] = useState("");

  const pending = prescriptions.filter((rx) => rx.status === "pending");
  const filtered = pending.filter(
    (rx) =>
      search === "" ||
      rx.patientName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-teal-600" />
            Select Prescription
          </DialogTitle>
          <DialogDescription>
            Choose a pending prescription to load its medications into the cart.
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by patient name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex-1 overflow-auto space-y-2 min-h-0">
          {filtered.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No pending prescriptions found.
            </div>
          ) : (
            filtered.map((rx) => (
              <div
                key={rx.id}
                className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-foreground">{rx.patientName}</span>
                    <Badge variant="outline" className="text-xs">{rx.id}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {rx.prescribingDoctor} • {rx.prescriptionDate} • {rx.medications.length} medication{rx.medications.length !== 1 ? "s" : ""}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="shrink-0 gap-1.5 text-teal-700 border-teal-200 hover:bg-teal-50"
                  onClick={() => {
                    onLoadToCart(rx);
                    onOpenChange(false);
                    setSearch("");
                  }}
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  Load to Cart
                </Button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PrescriptionCartDialog;
