import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Prescription, MOCK_PRESCRIPTIONS } from "@/data/prescriptions";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/contexts/CartContext";
import { logAuditEvent } from "@/lib/auditLog";
import { PrescriptionForm } from "./PrescriptionForm";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import { Plus, Search, MoreHorizontal, Eye, CheckCircle2, FileText, Trash2, Edit, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const PrescriptionDashboard = () => {
  const { user, isAdmin } = useAuth();
  const { loadPrescription } = useCart();
  const navigate = useNavigate();
  const role = user?.role;

  const [prescriptions, setPrescriptions] = useState<Prescription[]>(MOCK_PRESCRIPTIONS);
  const [formOpen, setFormOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewPrescription, setViewPrescription] = useState<Prescription | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Prescription | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [editTarget, setEditTarget] = useState<Prescription | null>(null);
  const [dispenseConfirmId, setDispenseConfirmId] = useState<string | null>(null);

  // Permission flags
  const canAdd = isAdmin || role === "pharmacist";
  const canGoToCart = isAdmin || role === "cashier";
  const canDispense = isAdmin || role === "attendant";
  const canDelete = isAdmin;

  const filtered = prescriptions.filter((rx) => {
    const matchSearch =
      searchQuery === "" ||
      rx.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rx.prescribingDoctor.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rx.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === "all" || rx.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleSave = (data: {
    patientName: string;
    prescriptionDate: string;
    prescribingDoctor: string;
    medications: { drugName: string; dosage: string; quantity: number; instructions: string }[];
  }) => {
    if (editTarget) {
      setPrescriptions((prev) =>
        prev.map((rx) => (rx.id === editTarget.id ? { ...rx, ...data } : rx))
      );
      if (user) {
        logAuditEvent(
          { id: user.id, name: user.name, role: user.role },
          "Prescription",
          `Edited ${editTarget.id} | Patient: ${data.patientName}`
        );
      }
      setEditTarget(null);
      toast.success("Prescription updated");
    } else {
      const newRx: Prescription = {
        id: `RX-${String(prescriptions.length + 1).padStart(3, "0")}`,
        ...data,
        status: "pending",
        createdBy: user?.name || "Unknown",
      };
      setPrescriptions((prev) => [newRx, ...prev]);
      if (user) {
        logAuditEvent(
          { id: user.id, name: user.name, role: user.role },
          "Prescription",
          `Created ${newRx.id} | Patient: ${data.patientName}`
        );
      }
    }
    setFormOpen(false);
  };

  const handleDispense = (id: string) => {
    const rx = prescriptions.find((r) => r.id === id);
    if (!rx || !user) return;

    setPrescriptions((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status: "dispensed" as const, dispensedAt: new Date().toISOString(), dispensedBy: user.name }
          : r
      )
    );

    logAuditEvent(
      { id: user.id, name: user.name, role: user.role },
      "Prescription Dispensed",
      `ID: ${id} | Patient: ${rx.patientName} | By: ${user.name}`
    );

    const electron = (window as any).electronAPI?.isElectron ? (window as any).electronAPI : null;
    if (electron?.prescriptions?.dispense) {
      electron.prescriptions.dispense(id);
    }

    toast.success(`✓ Prescription ${id} marked as dispensed`);
    setDispenseConfirmId(null);
  };

  const handleGoToCart = (rx: Prescription) => {
    const count = loadPrescription(rx.medications);
    toast.success(`Prescription loaded — ${count} item(s) added to cart. Redirecting to POS...`);
    setTimeout(() => navigate("/pos"), 300);
  };

  const handleDelete = () => {
    if (!deleteTarget || !deleteReason.trim() || !user) return;
    logAuditEvent(
      { id: user.id, name: user.name, role: user.role },
      "Prescription",
      `Deleted ${deleteTarget.id} | Patient: ${deleteTarget.patientName} | Reason: ${deleteReason}`
    );
    setPrescriptions((prev) => prev.filter((rx) => rx.id !== deleteTarget.id));
    toast.success("Prescription deleted");
    setDeleteTarget(null);
    setDeleteReason("");
  };

  const canEditRx = (rx: Prescription) => {
    if (isAdmin) return true;
    if (role === "pharmacist" && rx.status === "pending") return true;
    return false;
  };

  const pendingCount = prescriptions.filter((r) => r.status === "pending").length;
  const dispensedCount = prescriptions.filter((r) => r.status === "dispensed").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Prescriptions</h1>
          <p className="text-sm text-muted-foreground">Manage patient prescriptions and dispensing</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1.5 py-1">
            <FileText className="h-3.5 w-3.5" />
            {pendingCount} Pending
          </Badge>
          <Badge variant="secondary" className="gap-1.5 py-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {dispensedCount} Dispensed
          </Badge>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by patient, doctor, or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="dispensed">Dispensed</SelectItem>
          </SelectContent>
        </Select>
        {canAdd && (
          <Button onClick={() => { setEditTarget(null); setFormOpen(true); }}>
            <Plus className="h-4 w-4 mr-1.5" /> New Prescription
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-xl border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Rx ID</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead className="hidden sm:table-cell">Doctor</TableHead>
              <TableHead className="hidden md:table-cell">Date</TableHead>
              <TableHead className="text-center">Medications</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  No prescriptions found
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((rx) => (
                <TableRow key={rx.id} className={cn(rx.status === "dispensed" && "opacity-60")}>
                  <TableCell className="font-mono text-xs font-semibold">{rx.id}</TableCell>
                  <TableCell className="font-medium">{rx.patientName}</TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">{rx.prescribingDoctor}</TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">{rx.prescriptionDate}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline">{rx.medications.length}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={rx.status === "dispensed" ? "secondary" : "default"}
                      className={cn(
                        rx.status === "pending" && "bg-amber-100 text-amber-700 border-amber-200",
                        rx.status === "dispensed" && "bg-green-100 text-green-700 border-green-200"
                      )}
                    >
                      {rx.status === "dispensed" ? "Dispensed" : "Pending"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      {/* Cashier: Go to Cart button for pending */}
                      {canGoToCart && rx.status === "pending" && (
                        <Button
                          size="sm"
                          className="h-7 gap-1 bg-teal-600 hover:bg-teal-700 text-white text-xs"
                          onClick={() => handleGoToCart(rx)}
                        >
                          <ShoppingCart className="h-3 w-3" />
                          Go to Cart
                        </Button>
                      )}

                      {/* Attendant: Mark Dispensed button for pending */}
                      {canDispense && rx.status === "pending" && (
                        <Popover
                          open={dispenseConfirmId === rx.id}
                          onOpenChange={(open) => setDispenseConfirmId(open ? rx.id : null)}
                        >
                          <PopoverTrigger asChild>
                            <Button
                              size="sm"
                              className="h-7 gap-1 bg-green-600 hover:bg-green-700 text-white text-xs"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Mark Dispensed
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-3" align="end">
                            <p className="text-sm mb-2">Mark this prescription as dispensed?</p>
                            <div className="flex gap-2 justify-end">
                              <Button size="sm" variant="outline" onClick={() => setDispenseConfirmId(null)}>Cancel</Button>
                              <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => handleDispense(rx.id)}>Confirm</Button>
                            </div>
                          </PopoverContent>
                        </Popover>
                      )}

                      {/* Dropdown for Edit/Delete/View (admin, pharmacist) */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setViewPrescription(rx)}>
                            <Eye className="h-4 w-4 mr-2" /> View Details
                          </DropdownMenuItem>
                          {canEditRx(rx) && (
                            <DropdownMenuItem onClick={() => { setEditTarget(rx); setFormOpen(true); }}>
                              <Edit className="h-4 w-4 mr-2" /> Edit
                            </DropdownMenuItem>
                          )}
                          {canDelete && (
                            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteTarget(rx)}>
                              <Trash2 className="h-4 w-4 mr-2" /> Delete
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Form Dialog */}
      <PrescriptionForm
        open={formOpen}
        onOpenChange={(v) => { if (!v) { setFormOpen(false); setEditTarget(null); } else setFormOpen(true); }}
        onSave={handleSave}
        defaultValues={editTarget ? {
          patientName: editTarget.patientName,
          prescriptionDate: editTarget.prescriptionDate,
          prescribingDoctor: editTarget.prescribingDoctor,
          medications: editTarget.medications,
        } : undefined}
      />

      {/* View Dialog */}
      <Dialog open={viewPrescription !== null} onOpenChange={(v) => { if (!v) setViewPrescription(null); }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">Prescription {viewPrescription?.id}</DialogTitle>
          </DialogHeader>
          {viewPrescription && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Patient:</span> <strong>{viewPrescription.patientName}</strong></div>
                <div><span className="text-muted-foreground">Doctor:</span> <strong>{viewPrescription.prescribingDoctor}</strong></div>
                <div><span className="text-muted-foreground">Date:</span> <strong>{viewPrescription.prescriptionDate}</strong></div>
                <div><span className="text-muted-foreground">Status:</span>{" "}
                  <Badge
                    variant={viewPrescription.status === "dispensed" ? "secondary" : "default"}
                    className={cn(
                      viewPrescription.status === "pending" && "bg-amber-100 text-amber-700 border-amber-200",
                      viewPrescription.status === "dispensed" && "bg-green-100 text-green-700 border-green-200"
                    )}
                  >
                    {viewPrescription.status}
                  </Badge>
                </div>
              </div>

              <div className="rounded-lg border bg-muted/30 px-4 py-3 space-y-1 text-sm">
                <div>
                  <span className="text-muted-foreground">Prescribed by:</span>{" "}
                  <strong>{viewPrescription.createdBy}</strong> on {viewPrescription.prescriptionDate}
                </div>
                {viewPrescription.status === "dispensed" && viewPrescription.dispensedBy && (
                  <div>
                    <span className="text-muted-foreground">Dispensed by:</span>{" "}
                    <strong>{viewPrescription.dispensedBy}</strong>
                    {viewPrescription.dispensedAt && (
                      <span className="text-muted-foreground">
                        {" "}at {new Date(viewPrescription.dispensedAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-lg border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Drug Name</TableHead>
                      <TableHead>Dosage</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead>Instructions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewPrescription.medications.map((med, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{med.drugName}</TableCell>
                        <TableCell>{med.dosage}</TableCell>
                        <TableCell className="text-right">{med.quantity}</TableCell>
                        <TableCell className="text-muted-foreground text-xs">{med.instructions}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Action buttons in view dialog */}
              <div className="flex gap-2">
                {canGoToCart && viewPrescription.status === "pending" && (
                  <Button
                    className="flex-1 bg-teal-600 hover:bg-teal-700 text-white"
                    onClick={() => { handleGoToCart(viewPrescription); setViewPrescription(null); }}
                  >
                    <ShoppingCart className="h-4 w-4 mr-1.5" /> Go to Cart
                  </Button>
                )}
                {canDispense && viewPrescription.status === "pending" && (
                  <Button
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                    onClick={() => { handleDispense(viewPrescription.id); setViewPrescription(null); }}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1.5" /> Mark as Dispensed
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog (Admin only) */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={(v) => { if (!v) { setDeleteTarget(null); setDeleteReason(""); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Prescription {deleteTarget?.id}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the prescription for <strong>{deleteTarget?.patientName}</strong>. Please provide a reason.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 py-2">
            <Label>Deletion Reason (required)</Label>
            <Textarea
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Reason for deleting this prescription…"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={!deleteReason.trim()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              <Trash2 className="h-4 w-4 mr-1.5" /> Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default PrescriptionDashboard;
