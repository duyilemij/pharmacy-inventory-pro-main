import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatCard } from "@/components/analytics/StatCard";
import { MOCK_DAILY_SALES } from "@/data/analytics";
import { DollarSign, TrendingUp, Wallet, CreditCard, Download } from "lucide-react";

type Period = "today" | "week" | "month";

interface LedgerRow {
  date: string;
  revenue: number;
  cash: number;
  card: number;
  cogs: number;
  grossProfit: number;
  profitMargin: number;
}

const COGS_RATIO = 0.55; // mock: cost ~55% of revenue

function buildLedger(sales: typeof MOCK_DAILY_SALES): LedgerRow[] {
  return sales.map((s) => {
    const cogs = Math.round(s.total * COGS_RATIO * 100) / 100;
    const grossProfit = Math.round((s.total - cogs) * 100) / 100;
    const profitMargin = s.total > 0 ? Math.round((grossProfit / s.total) * 10000) / 100 : 0;
    return { date: s.date, revenue: s.total, cash: s.cash, card: s.card, cogs, grossProfit, profitMargin };
  });
}

function filterByPeriod(rows: LedgerRow[], period: Period): LedgerRow[] {
  const now = new Date();
  const today = now.toISOString().split("T")[0];
  if (period === "today") return rows.filter((r) => r.date === today);
  if (period === "week") {
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const cutoff = weekAgo.toISOString().split("T")[0];
    return rows.filter((r) => r.date >= cutoff);
  }
  return rows; // month — all 30 days
}

function fmt(n: number) {
  return "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function AccountingDashboard() {
  const [period, setPeriod] = useState<Period>("month");
  const allRows = useMemo(() => buildLedger(MOCK_DAILY_SALES), []);
  const rows = useMemo(() => filterByPeriod(allRows, period), [allRows, period]);

  const totals = useMemo(() => {
    const t = { revenue: 0, cogs: 0, grossProfit: 0, cash: 0, card: 0 };
    rows.forEach((r) => {
      t.revenue += r.revenue;
      t.cogs += r.cogs;
      t.grossProfit += r.grossProfit;
      t.cash += r.cash;
      t.card += r.card;
    });
    return t;
  }, [rows]);

  const overallMargin = totals.revenue > 0 ? Math.round((totals.grossProfit / totals.revenue) * 10000) / 100 : 0;

  const exportCSV = () => {
    const header = "Date,Revenue,Cash,Card,COGS,Gross Profit,Profit Margin %";
    const csvRows = rows.map((r) => `${r.date},${r.revenue},${r.cash},${r.card},${r.cogs},${r.grossProfit},${r.profitMargin}`);
    const blob = new Blob([header + "\n" + csvRows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `accounting-${period}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display text-foreground">Accounting</h1>
          <p className="text-sm text-muted-foreground">Revenue, costs &amp; profit overview</p>
        </div>
        <div className="flex items-center gap-3">
          <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <TabsList>
              <TabsTrigger value="today">Today</TabsTrigger>
              <TabsTrigger value="week">This Week</TabsTrigger>
              <TabsTrigger value="month">This Month</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="outline" size="sm" onClick={exportCSV}>
            <Download className="h-4 w-4 mr-1" /> Export CSV
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Revenue" value={fmt(totals.revenue)} icon={DollarSign} trend={{ value: overallMargin, label: "margin" }} />
        <StatCard title="Total COGS" value={fmt(totals.cogs)} icon={Wallet} variant="warning" />
        <StatCard title="Gross Profit" value={fmt(totals.grossProfit)} icon={TrendingUp} variant="success" subtitle={`${overallMargin}% margin`} />
        <StatCard title="Cash / Card Split" value={`${Math.round((totals.cash / (totals.revenue || 1)) * 100)}% / ${Math.round((totals.card / (totals.revenue || 1)) * 100)}%`} icon={CreditCard} subtitle={`₦${totals.cash.toFixed(0)} cash · ₦${totals.card.toFixed(0)} card`} />
      </div>

      {/* Ledger table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Daily Ledger</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No records for this period.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Cash</TableHead>
                  <TableHead className="text-right">Card</TableHead>
                  <TableHead className="text-right">COGS</TableHead>
                  <TableHead className="text-right">Gross Profit</TableHead>
                  <TableHead className="text-right">Margin %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.date}>
                    <TableCell className="font-medium">{r.date}</TableCell>
                    <TableCell className="text-right">{fmt(r.revenue)}</TableCell>
                    <TableCell className="text-right">{fmt(r.cash)}</TableCell>
                    <TableCell className="text-right">{fmt(r.card)}</TableCell>
                    <TableCell className="text-right text-warning">{fmt(r.cogs)}</TableCell>
                    <TableCell className="text-right text-success">{fmt(r.grossProfit)}</TableCell>
                    <TableCell className="text-right">{r.profitMargin}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
