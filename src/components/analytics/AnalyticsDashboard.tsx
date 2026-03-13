import { useState } from "react";
import {
  MOCK_DAILY_SALES,
  MOCK_TOP_PRODUCTS,
  MOCK_CASHIER_PERFORMANCE,
} from "@/data/analytics";
import { MOCK_PRODUCTS } from "@/data/products";
import { StatCard } from "./StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DollarSign, TrendingUp, Package, AlertTriangle, Clock,
  CreditCard, Banknote, FileDown, FileSpreadsheet, BarChart3,
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { toast } from "sonner";

const CHART_COLORS = [
  "hsl(152, 58%, 38%)",  // primary green
  "hsl(38, 92%, 50%)",   // warning amber
  "hsl(210, 60%, 50%)",  // blue
  "hsl(340, 65%, 50%)",  // pink
  "hsl(270, 50%, 55%)",  // purple
  "hsl(180, 50%, 40%)",  // teal
  "hsl(20, 70%, 50%)",   // orange
  "hsl(90, 50%, 40%)",   // lime
];

const AnalyticsDashboard = () => {
  const [period, setPeriod] = useState("30");
  const sales = MOCK_DAILY_SALES;

  // Computed stats
  const todaySales = sales[sales.length - 1];
  const yesterdaySales = sales[sales.length - 2];
  const dailyTrend = yesterdaySales.total > 0
    ? Math.round(((todaySales.total - yesterdaySales.total) / yesterdaySales.total) * 100)
    : 0;

  const last7 = sales.slice(-7);
  const weeklySales = last7.reduce((s, d) => s + d.total, 0);
  const prev7 = sales.slice(-14, -7);
  const prevWeeklySales = prev7.reduce((s, d) => s + d.total, 0);
  const weeklyTrend = prevWeeklySales > 0
    ? Math.round(((weeklySales - prevWeeklySales) / prevWeeklySales) * 100)
    : 0;

  const inventoryValue = MOCK_PRODUCTS.reduce((s, p) => s + p.costPrice * p.stockQuantity, 0);
  const retailValue = MOCK_PRODUCTS.reduce((s, p) => s + p.sellingPrice * p.stockQuantity, 0);

  const lowStockCount = MOCK_PRODUCTS.filter(p => p.stockQuantity <= p.reorderLevel).length;
  const expiryAlertCount = MOCK_PRODUCTS.filter(p => {
    const days = Math.ceil((new Date(p.expiryDate).getTime() - Date.now()) / 86400000);
    return days <= 90;
  }).length;

  const totalCash = sales.reduce((s, d) => s + d.cash, 0);
  const totalCard = sales.reduce((s, d) => s + d.card, 0);
  const paymentData = [
    { name: "Cash", value: Math.round(totalCash) },
    { name: "Card", value: Math.round(totalCard) },
  ];

  // Chart data
  const periodDays = parseInt(period);
  const chartSales = sales.slice(-periodDays).map(d => ({
    date: d.date.slice(5), // MM-DD
    Sales: d.total,
    Cash: d.cash,
    Card: d.card,
  }));

  const topProducts = MOCK_TOP_PRODUCTS.slice(0, 6);

  // Export handlers
  const handleExportPDF = () => {
    const content = generateReportText();
    const blob = new Blob([content], { type: "text/plain" });
    downloadBlob(blob, `pharmacy-report-${new Date().toISOString().split("T")[0]}.txt`);
    toast.success("Report exported (text format)");
  };

  const handleExportExcel = () => {
    const rows = [
      ["Date", "Total Sales", "Cash", "Card", "Transactions"],
      ...sales.map(d => [d.date, d.total, d.cash, d.card, d.transactions]),
      [],
      ["Product", "Units Sold", "Revenue"],
      ...MOCK_TOP_PRODUCTS.map(p => [p.name, p.unitsSold, p.revenue]),
      [],
      ["Cashier", "Transactions", "Total Sales", "Avg Transaction"],
      ...MOCK_CASHIER_PERFORMANCE.map(c => [c.name, c.transactions, c.totalSales, c.avgTransaction]),
    ];
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    downloadBlob(blob, `pharmacy-report-${new Date().toISOString().split("T")[0]}.csv`);
    toast.success("Report exported as CSV (Excel-compatible)");
  };

  const generateReportText = () => {
    const lines = [
      "PHARMACARE ANALYTICS REPORT",
      `Generated: ${new Date().toLocaleString()}`,
      "═".repeat(50),
      "",
      `Daily Sales: ₦${todaySales.total.toFixed(2)}`,
      `Weekly Sales: ₦${weeklySales.toFixed(2)}`,
      `Inventory Value (Cost): ₦${inventoryValue.toFixed(2)}`,
      `Inventory Value (Retail): ₦${retailValue.toFixed(2)}`,
      `Low Stock Items: ${lowStockCount}`,
      `Expiry Alerts: ${expiryAlertCount}`,
      "",
      "TOP SELLING PRODUCTS",
      "─".repeat(40),
      ...MOCK_TOP_PRODUCTS.map((p, i) => `${i + 1}. ${p.name} — ${p.unitsSold} units — ₦${p.revenue.toFixed(2)}`),
      "",
      "CASHIER PERFORMANCE",
      "─".repeat(40),
      ...MOCK_CASHIER_PERFORMANCE.map(c => `${c.name}: ${c.transactions} txns, ₦${c.totalSales.toFixed(2)} total, ₦${c.avgTransaction.toFixed(2)} avg`),
    ];
    return lines.join("\n");
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Analytics & Reports</h1>
          <p className="text-sm text-muted-foreground">Track sales performance, inventory health, and staff productivity</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[140px] h-9">
              <BarChart3 className="h-3.5 w-3.5 mr-1.5" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="14">Last 14 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={handleExportPDF}>
            <FileDown className="h-4 w-4 mr-1.5" /> PDF
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportExcel}>
            <FileSpreadsheet className="h-4 w-4 mr-1.5" /> Excel
          </Button>
        </div>
      </div>

      {/* Stat Widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Daily Sales"
          value={`₦${todaySales.total.toFixed(2)}`}
          subtitle={`${todaySales.transactions} transactions`}
          icon={DollarSign}
          trend={{ value: dailyTrend, label: "vs yesterday" }}
          variant="success"
        />
        <StatCard
          title="Weekly Sales"
          value={`₦${weeklySales.toFixed(2)}`}
          subtitle={`${last7.reduce((s, d) => s + d.transactions, 0)} transactions`}
          icon={TrendingUp}
          trend={{ value: weeklyTrend, label: "vs prev week" }}
        />
        <StatCard
          title="Inventory Value"
          value={`₦${inventoryValue.toFixed(0)}`}
          subtitle={`Retail: ₦${retailValue.toFixed(0)}`}
          icon={Package}
        />
        <StatCard
          title="Low Stock"
          value={String(lowStockCount)}
          subtitle="Items below reorder level"
          icon={AlertTriangle}
          variant={lowStockCount > 0 ? "destructive" : "default"}
        />
        <StatCard
          title="Expiry Alerts"
          value={String(expiryAlertCount)}
          subtitle="Expiring within 90 days"
          icon={Clock}
          variant={expiryAlertCount > 0 ? "warning" : "default"}
        />
        <StatCard
          title="Cash vs Card"
          value={`${Math.round((totalCash / (totalCash + totalCard)) * 100)}% / ${Math.round((totalCard / (totalCash + totalCard)) * 100)}%`}
          subtitle={`Cash: ₦${totalCash.toFixed(0)} · Card: ₦${totalCard.toFixed(0)}`}
          icon={CreditCard}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sales Trend */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-display">Sales Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartSales}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(152, 58%, 38%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(152, 58%, 38%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 11 }} className="text-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid hsl(214, 20%, 90%)",
                      fontSize: "12px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="Sales"
                    stroke="hsl(152, 58%, 38%)"
                    strokeWidth={2}
                    fill="url(#salesGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Cash vs Card Pie */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-display">Payment Methods</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    <Cell fill="hsl(152, 58%, 38%)" />
                    <Cell fill="hsl(210, 60%, 50%)" />
                  </Pie>
                  <Tooltip formatter={(v: number) => `₦${v.toLocaleString()}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 mt-2 text-sm">
              <div className="flex items-center gap-1.5">
                <Banknote className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">Cash: <strong>₦{totalCash.toFixed(0)}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-blue-500" />
                <span className="text-muted-foreground">Card: <strong>₦{totalCard.toFixed(0)}</strong></span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Selling Products */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-display">Top Selling Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProducts} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 11 }}
                    width={120}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: "8px", border: "1px solid hsl(214, 20%, 90%)", fontSize: "12px" }}
                    formatter={(v: number, name: string) => [name === "revenue" ? `₦${v}` : v, name === "revenue" ? "Revenue" : "Units"]}
                  />
                  <Bar dataKey="unitsSold" fill="hsl(152, 58%, 38%)" radius={[0, 4, 4, 0]} name="Units Sold" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Cashier Performance */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-base font-display">Cashier Performance</CardTitle>
            <Badge variant="outline" className="text-xs">{MOCK_CASHIER_PERFORMANCE.length} staff</Badge>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Cashier</TableHead>
                    <TableHead className="text-right">Txns</TableHead>
                    <TableHead className="text-right">Total Sales</TableHead>
                    <TableHead className="text-right">Avg / Txn</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {MOCK_CASHIER_PERFORMANCE.map((c, i) => (
                    <TableRow key={c.name}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold text-primary-foreground" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}>
                            {c.name.split(" ").map(n => n[0]).join("")}
                          </div>
                          {c.name}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">{c.transactions}</TableCell>
                      <TableCell className="text-right font-semibold">₦{c.totalSales.toFixed(2)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">₦{c.avgTransaction.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
