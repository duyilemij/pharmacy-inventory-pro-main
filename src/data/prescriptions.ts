export type PrescriptionStatus = "pending" | "dispensed";

export interface Medication {
  drugName: string;
  dosage: string;
  quantity: number;
  instructions: string;
}

export interface Prescription {
  id: string;
  patientName: string;
  prescriptionDate: string;
  prescribingDoctor: string;
  medications: Medication[];
  status: PrescriptionStatus;
  createdBy: string;
  dispensedAt?: string;
  dispensedBy?: string;
}

export const MOCK_PRESCRIPTIONS: Prescription[] = [
  {
    id: "RX-001",
    patientName: "John Mwangi",
    prescriptionDate: "2026-03-01",
    prescribingDoctor: "Dr. Amina Osei",
    medications: [
      { drugName: "Amoxicillin 250mg", dosage: "1 capsule", quantity: 21, instructions: "Take 3 times daily after meals for 7 days" },
      { drugName: "Paracetamol 500mg", dosage: "2 tablets", quantity: 20, instructions: "Take every 6 hours as needed for pain" },
    ],
    status: "pending",
    createdBy: "Alice Njeri",
  },
  {
    id: "RX-002",
    patientName: "Grace Wambui",
    prescriptionDate: "2026-03-03",
    prescribingDoctor: "Dr. Kofi Mensah",
    medications: [
      { drugName: "Metformin 500mg", dosage: "1 tablet", quantity: 60, instructions: "Take twice daily with meals" },
    ],
    status: "dispensed",
    createdBy: "Alice Njeri",
    dispensedAt: "2026-03-03T14:30:00Z",
    dispensedBy: "Carol Wanjiku",
  },
  {
    id: "RX-003",
    patientName: "Peter Kamau",
    prescriptionDate: "2026-03-05",
    prescribingDoctor: "Dr. Amina Osei",
    medications: [
      { drugName: "Omeprazole 20mg", dosage: "1 capsule", quantity: 14, instructions: "Take once daily before breakfast" },
      { drugName: "Cetirizine 10mg", dosage: "1 tablet", quantity: 10, instructions: "Take once daily at bedtime" },
      { drugName: "Vitamin D3 1000IU", dosage: "1 tablet", quantity: 30, instructions: "Take once daily with food" },
    ],
    status: "pending",
    createdBy: "Alice Njeri",
  },
];
