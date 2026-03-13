export interface DailySales {
  date: string;
  total: number;
  cash: number;
  card: number;
  transactions: number;
}

export interface TopProduct {
  name: string;
  unitsSold: number;
  revenue: number;
}

export interface CashierPerformance {
  name: string;
  transactions: number;
  totalSales: number;
  avgTransaction: number;
}

// Last 30 days of sales data
export const MOCK_DAILY_SALES: DailySales[] = Array.from({ length: 30 }, (_, i) => {
  const date = new Date();
  date.setDate(date.getDate() - (29 - i));
  const base = 800 + Math.random() * 600;
  const cashRatio = 0.4 + Math.random() * 0.3;
  return {
    date: date.toISOString().split("T")[0],
    total: Math.round(base * 100) / 100,
    cash: Math.round(base * cashRatio * 100) / 100,
    card: Math.round(base * (1 - cashRatio) * 100) / 100,
    transactions: Math.floor(15 + Math.random() * 25),
  };
});

export const MOCK_TOP_PRODUCTS: TopProduct[] = [
  { name: "Paracetamol 500mg", unitsSold: 342, revenue: 1706.58 },
  { name: "Amoxicillin 250mg", unitsSold: 198, revenue: 1881.00 },
  { name: "Cetirizine 10mg", unitsSold: 185, revenue: 645.65 },
  { name: "Vitamin D3 1000IU", unitsSold: 156, revenue: 1402.44 },
  { name: "Omeprazole 20mg", unitsSold: 134, revenue: 936.66 },
  { name: "Ibuprofen 400mg", unitsSold: 128, revenue: 766.72 },
  { name: "Metformin 500mg", unitsSold: 112, revenue: 840.00 },
  { name: "Losartan 50mg", unitsSold: 89, revenue: 1067.11 },
];

export const MOCK_CASHIER_PERFORMANCE: CashierPerformance[] = [
  { name: "Alice Njeri", transactions: 245, totalSales: 5840.50, avgTransaction: 23.84 },
  { name: "Brian Ouma", transactions: 198, totalSales: 4920.30, avgTransaction: 24.85 },
  { name: "Carol Wanjiku", transactions: 176, totalSales: 4150.80, avgTransaction: 23.58 },
  { name: "David Kiprop", transactions: 152, totalSales: 3890.20, avgTransaction: 25.59 },
];
