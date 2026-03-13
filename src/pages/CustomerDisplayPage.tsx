import { useEffect, useState } from "react";
import { Package } from "lucide-react";

export interface DisplayItem {
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}
// Demo items — only loaded when DEV_MODE is true
const DEMO_ITEMS: DisplayItem[] = [
  { name: "Paracetamol 500mg", unitPrice: 4.99, quantity: 2, lineTotal: 9.98 },
  { name: "Vitamin D3 1000IU", unitPrice: 8.99, quantity: 1, lineTotal: 8.99 },
  { name: "Cetirizine 10mg", unitPrice: 3.49, quantity: 3, lineTotal: 10.47 },
];

/** Set to true to auto-load demo items without a POS connection (development only) */
const DEV_MODE = false;

const CustomerDisplayPage = () => {
  const [items, setItems] = useState<DisplayItem[]>([]);
  const [lastScanned, setLastScanned] = useState<DisplayItem | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const channel = new BroadcastChannel("pos-customer-display");
    channel.onmessage = (event) => {
      const { type, payload } = event.data;
      if (type === "UPDATE_ITEMS") {
        setItems(payload.items);
        setLastScanned(payload.lastScanned ?? null);
      }
      if (type === "CLEAR") {
        setItems([]);
        setLastScanned(null);
      }
    };

    // Only load demo data in development mode
    if (DEV_MODE) {
      setItems(DEMO_ITEMS);
      setLastScanned(DEMO_ITEMS[DEMO_ITEMS.length - 1]);
    }

    return () => channel.close();
  }, []);

  // Clock
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const runningTotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen bg-[hsl(215,28%,10%)] text-[hsl(210,20%,95%)] flex flex-col select-none cursor-default">
      {/* Header */}
      <header className="flex items-center justify-between px-10 py-6 border-b border-[hsl(215,20%,20%)]">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[hsl(152,58%,42%)]">
            <Package className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
              PharmaCare
            </h1>
            <p className="text-sm text-[hsl(210,20%,60%)]">Thank you for shopping with us</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-3xl font-semibold tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
            {currentTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </p>
          <p className="text-sm text-[hsl(210,20%,60%)]">
            {currentTime.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
          </p>
        </div>
      </header>

      {/* Last scanned item highlight */}
      {lastScanned && (
        <div className="mx-10 mt-6 rounded-2xl bg-[hsl(152,58%,42%)]/10 border border-[hsl(152,58%,42%)]/30 p-6 animate-in fade-in slide-in-from-top-2 duration-300">
          <p className="text-sm font-medium text-[hsl(152,58%,60%)] uppercase tracking-widest mb-1">Last Scanned</p>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-4xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
                {lastScanned.name}
              </p>
              <p className="text-xl text-[hsl(210,20%,60%)] mt-1">
                {lastScanned.quantity} × ₦{lastScanned.unitPrice.toFixed(2)}
              </p>
            </div>
            <p className="text-5xl font-extrabold text-[hsl(152,58%,55%)]" style={{ fontFamily: "var(--font-display)" }}>
              ₦{lastScanned.lineTotal.toFixed(2)}
            </p>
          </div>
        </div>
      )}

      {/* Items list */}
      <div className="flex-1 overflow-auto px-10 py-6">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full opacity-40">
            <Package className="h-24 w-24 mb-6" />
            <p className="text-3xl font-semibold" style={{ fontFamily: "var(--font-display)" }}>
              Waiting for items…
            </p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="text-[hsl(210,20%,50%)] text-sm uppercase tracking-widest border-b border-[hsl(215,20%,18%)]">
                <th className="text-left pb-4 font-medium">Item</th>
                <th className="text-right pb-4 font-medium">Price</th>
                <th className="text-right pb-4 font-medium">Qty</th>
                <th className="text-right pb-4 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr
                  key={idx}
                  className={`border-b border-[hsl(215,20%,15%)] ${
                    item === lastScanned ? "bg-[hsl(152,58%,42%)]/5" : ""
                  }`}
                >
                  <td className="py-5 text-2xl font-medium">{item.name}</td>
                  <td className="py-5 text-2xl text-right tabular-nums text-[hsl(210,20%,70%)]">
                    ₦{item.unitPrice.toFixed(2)}
                  </td>
                  <td className="py-5 text-2xl text-right tabular-nums">{item.quantity}</td>
                  <td className="py-5 text-2xl text-right tabular-nums font-semibold">
                    ₦{item.lineTotal.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer — running total */}
      <footer className="border-t-2 border-[hsl(152,58%,42%)]/40 bg-[hsl(215,30%,8%)] px-10 py-8">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-lg text-[hsl(210,20%,50%)]">
              {totalItems} {totalItems === 1 ? "item" : "items"}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-[hsl(210,20%,50%)] uppercase tracking-widest mb-1">Total</p>
            <p className="text-7xl font-extrabold text-[hsl(152,58%,55%)] tabular-nums" style={{ fontFamily: "var(--font-display)" }}>
              ₦{runningTotal.toFixed(2)}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default CustomerDisplayPage;
