import { useState, useEffect } from "react";
import { Medication } from "@/data/prescriptions";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface PrescriptionFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: {
    patientName: string;
    prescriptionDate: string;
    prescribingDoctor: string;
    medications: Medication[];
  }) => void;
  defaultValues?: {
    patientName: string;
    prescriptionDate: string;
    prescribingDoctor: string;
    medications: Medication[];
  };
}

const emptyMedication: Medication = {
  drugName: "", dosage: "", quantity: 0, instructions: "",
};

export function PrescriptionForm({ open, onOpenChange, onSave, defaultValues }: PrescriptionFormProps) {
  const [patientName, setPatientName] = useState(defaultValues?.patientName || "");
  const [prescriptionDate, setPrescriptionDate] = useState(defaultValues?.prescriptionDate || new Date().toISOString().split("T")[0]);
  const [prescribingDoctor, setPrescribingDoctor] = useState(defaultValues?.prescribingDoctor || "");
  const [medications, setMedications] = useState<Medication[]>(defaultValues?.medications || [{ ...emptyMedication }]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Sync with defaultValues when dialog opens with edit data
  useEffect(() => {
    if (open && defaultValues) {
      setPatientName(defaultValues.patientName);
      setPrescriptionDate(defaultValues.prescriptionDate);
      setPrescribingDoctor(defaultValues.prescribingDoctor);
      setMedications([...defaultValues.medications]);
    } else if (open && !defaultValues) {
      setPatientName("");
      setPrescriptionDate(new Date().toISOString().split("T")[0]);
      setPrescribingDoctor("");
      setMedications([{ ...emptyMedication }]);
    }
  }, [open, defaultValues]);

  const resetForm = () => {
    setPatientName("");
    setPrescriptionDate(new Date().toISOString().split("T")[0]);
    setPrescribingDoctor("");
    setMedications([{ ...emptyMedication }]);
    setErrors({});
  };

  const handleClose = (val: boolean) => {
    if (!val) resetForm();
    onOpenChange(val);
  };

  const addMedication = () => {
    setMedications(prev => [...prev, { ...emptyMedication }]);
  };

  const removeMedication = (index: number) => {
    if (medications.length <= 1) return;
    setMedications(prev => prev.filter((_, i) => i !== index));
  };

  const updateMedication = (index: number, field: keyof Medication, value: string | number) => {
    setMedications(prev =>
      prev.map((m, i) => (i === index ? { ...m, [field]: value } : m))
    );
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!patientName.trim()) errs.patientName = "Required";
    if (!prescriptionDate) errs.prescriptionDate = "Required";
    if (!prescribingDoctor.trim()) errs.prescribingDoctor = "Required";

    const validMeds = medications.filter(m => m.drugName.trim());
    if (validMeds.length === 0) errs.medications = "Add at least one medication";

    medications.forEach((m, i) => {
      if (m.drugName.trim() && m.quantity <= 0) errs[`med_qty_${i}`] = "Qty required";
      if (m.drugName.trim() && !m.dosage.trim()) errs[`med_dos_${i}`] = "Dosage required";
    });

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error("Please fix the highlighted errors");
      return;
    }
    const validMeds = medications.filter(m => m.drugName.trim());
    onSave({ patientName: patientName.trim(), prescriptionDate, prescribingDoctor: prescribingDoctor.trim(), medications: validMeds });
    resetForm();
    toast.success("Prescription saved successfully");
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">New Prescription</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Patient & Doctor Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="patientName">Patient Name <span className="text-destructive">*</span></Label>
              <Input id="patientName" value={patientName} onChange={e => setPatientName(e.target.value)} placeholder="e.g. John Mwangi" className={errors.patientName ? "border-destructive" : ""} />
              {errors.patientName && <p className="text-xs text-destructive mt-1">{errors.patientName}</p>}
            </div>
            <div>
              <Label htmlFor="prescriptionDate">Prescription Date <span className="text-destructive">*</span></Label>
              <Input id="prescriptionDate" type="date" value={prescriptionDate} onChange={e => setPrescriptionDate(e.target.value)} className={errors.prescriptionDate ? "border-destructive" : ""} />
              {errors.prescriptionDate && <p className="text-xs text-destructive mt-1">{errors.prescriptionDate}</p>}
            </div>
            <div>
              <Label htmlFor="prescribingDoctor">Prescribing Doctor <span className="text-destructive">*</span></Label>
              <Input id="prescribingDoctor" value={prescribingDoctor} onChange={e => setPrescribingDoctor(e.target.value)} placeholder="e.g. Dr. Amina Osei" className={errors.prescribingDoctor ? "border-destructive" : ""} />
              {errors.prescribingDoctor && <p className="text-xs text-destructive mt-1">{errors.prescribingDoctor}</p>}
            </div>
          </div>

          {/* Medication Table */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-semibold">Medications <span className="text-destructive">*</span></Label>
              <Button type="button" variant="outline" size="sm" onClick={addMedication}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Row
              </Button>
            </div>
            {errors.medications && <p className="text-xs text-destructive mb-2">{errors.medications}</p>}
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="min-w-[160px]">Drug Name</TableHead>
                    <TableHead className="min-w-[100px]">Dosage</TableHead>
                    <TableHead className="w-[80px] text-right">Qty</TableHead>
                    <TableHead className="min-w-[180px]">Instructions</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {medications.map((med, i) => (
                    <TableRow key={i}>
                      <TableCell className="p-1.5">
                        <Input
                          value={med.drugName}
                          onChange={e => updateMedication(i, "drugName", e.target.value)}
                          placeholder="Drug name"
                          className="h-8 text-sm"
                        />
                      </TableCell>
                      <TableCell className="p-1.5">
                        <Input
                          value={med.dosage}
                          onChange={e => updateMedication(i, "dosage", e.target.value)}
                          placeholder="e.g. 1 tablet"
                          className={cn("h-8 text-sm", errors[`med_dos_${i}`] && "border-destructive")}
                        />
                      </TableCell>
                      <TableCell className="p-1.5">
                        <Input
                          type="number"
                          min="0"
                          value={med.quantity || ""}
                          onChange={e => updateMedication(i, "quantity", parseInt(e.target.value) || 0)}
                          className={cn("h-8 text-sm text-right", errors[`med_qty_${i}`] && "border-destructive")}
                        />
                      </TableCell>
                      <TableCell className="p-1.5">
                        <Input
                          value={med.instructions}
                          onChange={e => updateMedication(i, "instructions", e.target.value)}
                          placeholder="Instructions"
                          className="h-8 text-sm"
                        />
                      </TableCell>
                      <TableCell className="p-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => removeMedication(i)}
                          disabled={medications.length <= 1}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => handleClose(false)}>Cancel</Button>
            <Button type="submit">
              <Save className="h-4 w-4 mr-1.5" /> Save Prescription
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
