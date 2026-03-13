import MainLayout from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Package,
  ShoppingCart,
  AlertTriangle,
  TrendingUp,
  DollarSign,
  Clock,
  Bell,
  LogOut,
} from "lucide-react";
import { MOCK_PRODUCTS } from "@/data/products";
import { MOCK_DAILY_SALES } from "@/data/analytics";
import { MOCK_USERS } from "@/data/users";
import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

type CurrencyCode = "NGN" | "USD" | "EUR" | "GBP";

const RATES: Record<CurrencyCode, number> = { NGN: 1, USD: 1600, EUR: 1750, GBP: 2050 };
const SYMBOLS: Record<CurrencyCode, string> = { NGN: "₦", USD: "$", EUR: "€", GBP: "£" };

// Get cashier names from MOCK_USERS
const cashier1 = MOCK_USERS.find(u => u.role === "cashier")?.name || "Cashier";
const pharmacist1 = MOCK_USERS.find(u => u.role === "pharmacist")?.name || "Pharmacist";

const MOCK_TRANSACTIONS = [
  { id: "RCP-2026-001", time: "09:15:32", cashier: cashier1, items: 2, amount: 1480, method: "cash" },
  { id: "RCP-2026-002", time: "10:02:11", cashier: cashier1, items: 2, amount: 1500, method: "card" },
  { id: "RCP-2026-003", time: "11:45:50", cashier: pharmacist1, items: 2, amount: 1370, method: "transfer" },
  { id: "RCP-2026-004", time: "14:20:05", cashier: cashier1, items: 1, amount: 1140, method: "cash" },
  { id: "RCP-2026-005", time: "16:05:33", cashier: pharmacist1, items: 2, amount: 1650, method: "cash" },
];

const METHOD_STYLES: Record<string, string> = {
  cash: "bg-green-100 text-green-700",
  card: "bg-blue-100 text-blue-700",
  transfer: "bg-purple-100 text-purple-700",
};

const Index = () => {
  const [currency, setCurrency] = useState<CurrencyCode>("NGN");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { logout } = useAuth();

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(t);
  }, []);

  const formatCurrency = (amountInNGN: number) => {
    const rate = RATES[currency];
    const symbol = SYMBOLS[currency];
    const value = amountInNGN / rate;
    if (currency === "NGN") {
      return symbol + value.toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    }
    return symbol + value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const { todayRevenue, todayTransactions, dailyTrend, lowStockItems, expiringItems, totalValue, totalRevenue } = useMemo(() => {
    const now = new Date();
    const threeMonths = new Date(now);
    threeMonths.setMonth(threeMonths.getMonth() + 3);

    const today = MOCK_DAILY_SALES[MOCK_DAILY_SALES.length - 1];
    const yesterday = MOCK_DAILY_SALES[MOCK_DAILY_SALES.length - 2];
    const trend = yesterday?.total > 0 ? Math.round(((today.total - yesterday.total) / yesterday.total) * 100) : 0;

    const lowStock = MOCK_PRODUCTS.filter(p => p.stockQuantity <= p.reorderLevel);
    const expiring = MOCK_PRODUCTS
      .filter(p => {
        const exp = new Date(p.expiryDate);
        return exp <= threeMonths && exp >= now;
      })
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());

    const totalVal = MOCK_PRODUCTS.reduce((s, p) => s + p.costPrice * p.stockQuantity, 0);
    const totalRev = MOCK_DAILY_SALES.reduce((s, d) => s + d.total, 0);

    return {
      todayRevenue: today.total,
      todayTransactions: today.transactions,
      dailyTrend: trend,
      lowStockItems: lowStock,
      expiringItems: expiring,
      totalValue: totalVal,
      totalRevenue: totalRev,
    };
  }, []);

  const todayProfit = todayRevenue * 0.44;
  const totalAlerts = lowStockItems.length + expiringItems.length;

  const dateStr = new Date().toLocaleDateString("en-NG", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const getExpiryBadgeStyle = (dateStr: string) => {
    const exp = new Date(dateStr);
    const now = new Date();
    const diff = (exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    if (diff < 0) return "bg-red-200 text-red-800";
    if (diff <= 30) return "bg-red-100 text-red-700";
    return "bg-orange-100 text-orange-600";
  };

  const formatExpiry = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  };

  const getStockBadgeStyle = (qty: number) => {
    if (qty === 0) return "bg-red-100 text-red-700";
    if (qty < 10) return "bg-amber-100 text-amber-700";
    return "bg-yellow-100 text-yellow-700";
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground">{dateStr}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Currency Selector */}
            <div className="inline-flex border border-input rounded-lg overflow-hidden">
              {(["NGN", "USD", "EUR", "GBP"] as CurrencyCode[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  className={cn(
                    "px-2 py-1 text-xs transition-colors",
                    currency === c
                      ? "bg-teal-600 text-white font-semibold"
                      : "bg-transparent text-muted-foreground hover:bg-muted"
                  )}
                >
                  {SYMBOLS[c]} {c}
                </button>
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate("/alerts")} className="gap-1.5">
              <Bell className="h-4 w-4" />
              Alerts
              {totalAlerts > 0 && (
                <span className="ml-1 h-5 min-w-5 px-1 rounded-full bg-destructive text-destructive-foreground text-xs font-bold flex items-center justify-center">
                  {totalAlerts}
                </span>
              )}
            </Button>
            <Button variant="outline" size="sm" onClick={handleLogout} className="gap-1.5">
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>

        {/* Currency Disclaimer */}
        {currency !== "NGN" && (
          <p className="text-xs text-muted-foreground italic">
            Displaying in {currency} — indicative rate: 1 {currency} ≈ ₦{RATES[currency].toLocaleString()}
          </p>
        )}

        {/* Stat Cards */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {/* Today's Revenue */}
          <Card className="bg-green-50 border-green-100 rounded-xl p-5">
            {loading ? <Skeleton className="h-20 w-full" /> : (
              <div className="flex justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Today's Revenue</p>
                  <p className="text-3xl font-bold mt-1">{formatCurrency(todayRevenue)}</p>
                  <p className="text-sm text-muted-foreground mt-1">{todayTransactions} transactions</p>
                  <p className="text-sm text-green-600 mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3.5 w-3.5" />
                    {dailyTrend >= 0 ? "+" : ""}{dailyTrend}% vs yesterday
                  </p>
                </div>
                <div className="h-10 w-10 rounded-full bg-teal-100 flex items-center justify-center shrink-0">
                  <DollarSign className="h-5 w-5 text-teal-600" />
                </div>
              </div>
            )}
          </Card>

          {/* Today's Profit */}
          <Card className="bg-green-50 border-green-100 rounded-xl p-5">
            {loading ? <Skeleton className="h-20 w-full" /> : (
              <div className="flex justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Today's Profit</p>
                  <p className="text-3xl font-bold mt-1">{formatCurrency(todayProfit)}</p>
                  <p className="text-sm text-muted-foreground mt-1">Margin: 44%</p>
                  <p className="text-sm text-green-600 mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3.5 w-3.5" />
                    {dailyTrend >= 0 ? "+" : ""}{dailyTrend}% vs yesterday
                  </p>
                </div>
                <div className="h-10 w-10 rounded-full bg-teal-100 flex items-center justify-center shrink-0">
                  <TrendingUp className="h-5 w-5 text-teal-600" />
                </div>
              </div>
            )}
          </Card>

          {/* Low Stock */}
          <Card className="bg-amber-50 border-amber-100 rounded-xl p-5">
            {loading ? <Skeleton className="h-20 w-full" /> : (
              <div className="flex justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Low Stock Items</p>
                  <p className="text-3xl font-bold mt-1">{lowStockItems.length}</p>
                  <p className="text-sm text-muted-foreground mt-1">Need restocking</p>
                </div>
                <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                </div>
              </div>
            )}
          </Card>

          {/* Expiring Soon */}
          <Card className="bg-red-50 border-red-100 rounded-xl p-5">
            {loading ? <Skeleton className="h-20 w-full" /> : (
              <div className="flex justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Expiring Soon</p>
                  <p className="text-3xl font-bold mt-1">{expiringItems.length}</p>
                  <p className="text-sm text-muted-foreground mt-1">Within 3 months</p>
                </div>
                <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                  <Clock className="h-5 w-5 text-red-500" />
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Main Two-Column */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left — Recent Transactions */}
          <Card className="lg:col-span-2 bg-card rounded-xl border p-6">
            <div className="flex items-center gap-2 mb-4">
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
              <span className="font-semibold text-base">Recent Transactions</span>
            </div>
            {loading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
              </div>
            ) : (
              <div>
                {MOCK_TRANSACTIONS.map((tx, i) => (
                  <div
                    key={tx.id}
                    className={cn(
                      "flex items-center gap-3 py-4",
                      i < MOCK_TRANSACTIONS.length - 1 && "border-b border-gray-100"
                    )}
                  >
                    <div className="h-9 w-9 rounded-full bg-teal-50 flex items-center justify-center shrink-0">
                      <ShoppingCart className="h-4 w-4 text-teal-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground">{tx.id}</p>
                      <p className="text-xs text-muted-foreground">
                        {tx.time} • {tx.cashier} • {tx.items} item{tx.items > 1 ? "s" : ""}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold">{formatCurrency(tx.amount)}</p>
                      <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium inline-block mt-0.5", METHOD_STYLES[tx.method])}>
                        {tx.method}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Right Column */}
          <div className="flex flex-col gap-6">
            {/* Low Stock Alert */}
            <Card className="bg-card rounded-xl border p-4">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <span className="text-amber-600 font-semibold text-sm">Low Stock Alert</span>
              </div>
              {lowStockItems.length === 0 ? (
                <p className="text-sm text-green-600">All stock levels are healthy ✓</p>
              ) : (
                <div className="space-y-2">
                  {lowStockItems.slice(0, 4).map((p) => (
                    <div key={p.id} className="flex justify-between items-center">
                      <span className="text-sm truncate max-w-[160px]">{p.name}</span>
                      <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", getStockBadgeStyle(p.stockQuantity))}>
                        {p.stockQuantity} left
                      </span>
                    </div>
                  ))}
                  {lowStockItems.length > 4 && (
                    <button onClick={() => navigate("/inventory")} className="text-xs text-teal-600 w-full text-right">
                      View all →
                    </button>
                  )}
                </div>
              )}
            </Card>

            {/* Expiring Soon */}
            <Card className="bg-card rounded-xl border p-4">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="h-4 w-4 text-red-500" />
                <span className="text-red-600 font-semibold text-sm">Expiring Soon</span>
              </div>
              {expiringItems.length === 0 ? (
                <p className="text-sm text-green-600">No products expiring soon ✓</p>
              ) : (
                <div className="space-y-2">
                  {expiringItems.slice(0, 4).map((p) => (
                    <div key={p.id} className="flex justify-between items-center">
                      <span className="text-sm truncate max-w-[160px]">{p.name}</span>
                      <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", getExpiryBadgeStyle(p.expiryDate))}>
                        {formatExpiry(p.expiryDate)}
                      </span>
                    </div>
                  ))}
                  {expiringItems.length > 4 && (
                    <button onClick={() => navigate("/alerts")} className="text-xs text-teal-600 w-full text-right">
                      View all →
                    </button>
                  )}
                </div>
              )}
            </Card>

            {/* Inventory Summary */}
            <Card className="bg-card rounded-xl border p-4">
              <div className="flex items-center gap-2 mb-3">
                <Package className="h-4 w-4 text-muted-foreground" />
                <span className="font-semibold text-sm">Inventory</span>
              </div>
              <div>
                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <span className="text-sm text-muted-foreground">Total Products</span>
                  <span className="text-sm font-medium text-foreground">{MOCK_PRODUCTS.length}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <span className="text-sm text-muted-foreground">Total Value</span>
                  <span className="text-sm font-semibold text-green-600">{formatCurrency(totalValue)}</span>
                </div>
                <div className="flex justify-between items-center py-3">
                  <span className="text-sm text-muted-foreground">Total Revenue</span>
                  <span className="text-sm font-semibold text-foreground">{formatCurrency(totalRevenue)}</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default Index;
