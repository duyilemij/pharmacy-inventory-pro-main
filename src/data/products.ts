export interface Batch {
  id: string;
  batchNumber: string;
  quantity: number;
  expiryDate: string;
  costPrice: number;
  receivedAt: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  supplier: string;
  costPrice: number;
  sellingPrice: number;
  stockQuantity: number;
  reorderLevel: number;
  expiryDate: string;
  category: string;
  batchNumber: string;
  batches?: Batch[];
}

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "1", name: "Paracetamol 500mg", sku: "PCM-500", barcode: "8901234567890",
    supplier: "PharmaCorp", costPrice: 2.50, sellingPrice: 4.99, stockQuantity: 250,
    reorderLevel: 50, expiryDate: "2026-08-15", category: "Pain Relief", batchNumber: "B2024-001",
    batches: [
      { id: "b1a", batchNumber: "B2024-001", quantity: 150, expiryDate: "2026-08-15", costPrice: 2.50, receivedAt: "2024-01-10" },
      { id: "b1b", batchNumber: "B2024-011", quantity: 100, expiryDate: "2026-12-31", costPrice: 2.60, receivedAt: "2024-06-01" },
    ],
  },
  {
    id: "2", name: "Amoxicillin 250mg", sku: "AMX-250", barcode: "8901234567891",
    supplier: "MedLife Labs", costPrice: 5.00, sellingPrice: 9.50, stockQuantity: 15,
    reorderLevel: 30, expiryDate: "2026-04-10", category: "Antibiotics", batchNumber: "B2024-002",
    batches: [
      { id: "b2a", batchNumber: "B2024-002", quantity: 15, expiryDate: "2026-04-10", costPrice: 5.00, receivedAt: "2024-02-15" },
    ],
  },
  {
    id: "3", name: "Ibuprofen 400mg", sku: "IBU-400", barcode: "8901234567892",
    supplier: "PharmaCorp", costPrice: 3.00, sellingPrice: 5.99, stockQuantity: 180,
    reorderLevel: 40, expiryDate: "2027-01-20", category: "Pain Relief", batchNumber: "B2024-003",
    batches: [
      { id: "b3a", batchNumber: "B2024-003", quantity: 100, expiryDate: "2027-01-20", costPrice: 3.00, receivedAt: "2024-03-01" },
      { id: "b3b", batchNumber: "B2024-013", quantity: 80, expiryDate: "2027-06-15", costPrice: 3.10, receivedAt: "2024-07-10" },
    ],
  },
  {
    id: "4", name: "Metformin 500mg", sku: "MET-500", barcode: "8901234567893",
    supplier: "HealthPharma", costPrice: 4.00, sellingPrice: 7.50, stockQuantity: 8,
    reorderLevel: 25, expiryDate: "2026-03-20", category: "Diabetes", batchNumber: "B2024-004",
    batches: [
      { id: "b4a", batchNumber: "B2024-004", quantity: 8, expiryDate: "2026-03-20", costPrice: 4.00, receivedAt: "2024-01-20" },
    ],
  },
  {
    id: "5", name: "Omeprazole 20mg", sku: "OMP-020", barcode: "8901234567894",
    supplier: "MedLife Labs", costPrice: 3.50, sellingPrice: 6.99, stockQuantity: 90,
    reorderLevel: 20, expiryDate: "2026-11-30", category: "Gastrointestinal", batchNumber: "B2024-005",
    batches: [
      { id: "b5a", batchNumber: "B2024-005", quantity: 50, expiryDate: "2026-11-30", costPrice: 3.50, receivedAt: "2024-04-01" },
      { id: "b5b", batchNumber: "B2024-015", quantity: 40, expiryDate: "2027-03-15", costPrice: 3.55, receivedAt: "2024-08-20" },
    ],
  },
  {
    id: "6", name: "Cetirizine 10mg", sku: "CTZ-010", barcode: "8901234567895",
    supplier: "AllCure Pharma", costPrice: 1.80, sellingPrice: 3.49, stockQuantity: 320,
    reorderLevel: 60, expiryDate: "2027-05-15", category: "Allergy", batchNumber: "B2024-006",
    batches: [
      { id: "b6a", batchNumber: "B2024-006", quantity: 200, expiryDate: "2027-05-15", costPrice: 1.80, receivedAt: "2024-02-01" },
      { id: "b6b", batchNumber: "B2024-016", quantity: 120, expiryDate: "2027-09-30", costPrice: 1.85, receivedAt: "2024-09-01" },
    ],
  },
  {
    id: "7", name: "Losartan 50mg", sku: "LOS-050", barcode: "8901234567896",
    supplier: "HealthPharma", costPrice: 6.00, sellingPrice: 11.99, stockQuantity: 12,
    reorderLevel: 20, expiryDate: "2026-03-25", category: "Cardiovascular", batchNumber: "B2024-007",
    batches: [
      { id: "b7a", batchNumber: "B2024-007", quantity: 12, expiryDate: "2026-03-25", costPrice: 6.00, receivedAt: "2024-03-10" },
    ],
  },
  {
    id: "8", name: "Vitamin D3 1000IU", sku: "VTD-1000", barcode: "8901234567897",
    supplier: "NutriHealth", costPrice: 4.50, sellingPrice: 8.99, stockQuantity: 200,
    reorderLevel: 30, expiryDate: "2028-02-28", category: "Vitamins", batchNumber: "B2024-008",
    batches: [
      { id: "b8a", batchNumber: "B2024-008", quantity: 120, expiryDate: "2028-02-28", costPrice: 4.50, receivedAt: "2024-05-01" },
      { id: "b8b", batchNumber: "B2024-018", quantity: 80, expiryDate: "2028-08-15", costPrice: 4.55, receivedAt: "2024-10-15" },
    ],
  },
  {
    id: "9", name: "Azithromycin 500mg", sku: "AZT-500", barcode: "8901234567898",
    supplier: "MedLife Labs", costPrice: 8.00, sellingPrice: 14.99, stockQuantity: 5,
    reorderLevel: 15, expiryDate: "2026-06-01", category: "Antibiotics", batchNumber: "B2024-009",
    batches: [
      { id: "b9a", batchNumber: "B2024-009", quantity: 5, expiryDate: "2026-06-01", costPrice: 8.00, receivedAt: "2024-06-15" },
    ],
  },
  {
    id: "10", name: "Salbutamol Inhaler", sku: "SAL-INH", barcode: "8901234567899",
    supplier: "AllCure Pharma", costPrice: 12.00, sellingPrice: 22.50, stockQuantity: 45,
    reorderLevel: 10, expiryDate: "2026-09-30", category: "Respiratory", batchNumber: "B2024-010",
    batches: [
      { id: "b10a", batchNumber: "B2024-010", quantity: 25, expiryDate: "2026-09-30", costPrice: 12.00, receivedAt: "2024-07-01" },
      { id: "b10b", batchNumber: "B2024-020", quantity: 20, expiryDate: "2027-02-28", costPrice: 12.20, receivedAt: "2024-11-01" },
    ],
  },
];
