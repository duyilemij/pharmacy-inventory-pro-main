import { useLocation, Link, useNavigate } from "react-router-dom";
import { useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { logAuditEvent } from "@/lib/auditLog";
import { MOCK_PRODUCTS } from "@/data/products";
import { MyAccountDialog } from "@/components/auth/MyAccountDialog";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  FileText,
  BarChart3,
  Settings,
  Users,
  Bell,
  RotateCcw,
  ClipboardList,
  Calculator,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  LogOut,
  UserCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  permission?: string;
  badge?: number;
}

const ROLE_LABELS_UPPER: Record<string, string> = {
  admin: "ADMINISTRATOR",
  pharmacist: "PHARMACIST",
  cashier: "CASHIER",
  attendant: "ATTENDANT",
  accountant: "ACCOUNTANT",
};

const ROLE_VISIBLE_PATHS: Record<string, string[]> = {
  cashier: ["/", "/pos", "/prescriptions", "/alerts"],
  attendant: ["/", "/pos", "/prescriptions"],
};

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, hasPermission } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const { lowStockCount, expiringCount } = useMemo(() => {
    const now = new Date();
    const threeMonths = new Date(now);
    threeMonths.setMonth(threeMonths.getMonth() + 3);

    const low = MOCK_PRODUCTS.filter(p => p.stockQuantity <= p.reorderLevel).length;
    const expiring = MOCK_PRODUCTS.filter(p => {
      const exp = new Date(p.expiryDate);
      return exp <= threeMonths && exp >= now;
    }).length;
    return { lowStockCount: low, expiringCount: expiring };
  }, []);

  const totalAlerts = lowStockCount + expiringCount;

  const allNavItems: NavItem[] = [
    { title: "Dashboard", icon: LayoutDashboard, path: "/", permission: "admin_only" },
    { title: "Point of Sale", icon: ShoppingCart, path: "/pos", permission: "pos" },
    { title: "Inventory", icon: Package, path: "/inventory", permission: "manage_inventory", badge: lowStockCount },
    { title: "Prescriptions", icon: FileText, path: "/prescriptions", permission: "manage_prescriptions" },
    { title: "Reports", icon: BarChart3, path: "/reports", permission: "view_reports" },
    { title: "Accounting", icon: Calculator, path: "/accounting", permission: "accounting" },
    { title: "Users", icon: Users, path: "/users", permission: "manage_users" },
    { title: "Alerts", icon: Bell, path: "/alerts", permission: "alerts" },
    { title: "Returns", icon: RotateCcw, path: "/returns", permission: "returns" },
    { title: "Audit Log", icon: ClipboardList, path: "/audit-log", permission: "audit_log" },
    { title: "Settings", icon: Settings, path: "/settings", permission: "manage_settings" },
  ];

  const visibleItems = allNavItems.filter((item) => {
    if (!user) return false;
    const overrides = ROLE_VISIBLE_PATHS[user.role];
    if (overrides) return overrides.includes(item.path);
    if (item.permission === "admin_only") return user.role === "admin";
    if (!item.permission) return true;
    return hasPermission(item.permission);
  });

  const handleLogout = () => {
    if (user) {
      logAuditEvent(
        { id: user.id, name: user.name, role: user.role },
        "Logout",
        `${user.name} logged out`
      );
    }
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-[hsl(220,20%,10%)] text-white shrink-0 transition-all duration-200",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700">
          <span className="text-sm font-bold text-white">Rx</span>
        </div>
        {!collapsed && (
          <div className="flex flex-col min-w-0">
            <span className="text-base font-bold text-white leading-tight">PharmaPOS</span>
            <span className="text-xs text-gray-400">Inventory System</span>
          </div>
        )}
      </div>

      {/* User Profile */}
      {user && (
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-600">
            <span className="text-sm font-medium text-white">{user.name.charAt(0)}</span>
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-white truncate">{user.name}</span>
              <span className="text-xs font-semibold text-teal-400">
                {ROLE_LABELS_UPPER[user.role] || user.role.toUpperCase()}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
        {visibleItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg mx-0 cursor-pointer transition-colors",
                active
                  ? "bg-teal-600 text-white font-medium"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="text-sm flex-1">{item.title}</span>}
              {!collapsed && item.badge && item.badge > 0 && (
                <span className="ml-auto h-5 w-5 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="mt-auto">
        {/* Alerts Summary */}
        {totalAlerts > 0 && !collapsed && (
          <div className="mx-3 mb-2 px-3 py-2.5 rounded-lg bg-amber-900/40 border border-amber-700/40">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
              <span className="text-sm font-semibold text-amber-300">{totalAlerts} Alerts</span>
            </div>
            <p className="text-xs text-amber-400/70 mt-0.5 pl-6">
              {lowStockCount} low stock • {expiringCount} expiring
            </p>
          </div>
        )}

        {/* My Account & Logout */}
        <div className={cn("flex border-t border-white/10", collapsed ? "flex-col" : "")}>
          <button
            onClick={() => setAccountOpen(true)}
            className={cn(
              "flex items-center gap-2 py-3 text-gray-400 hover:text-white transition-colors",
              collapsed ? "justify-center w-full" : "flex-1 justify-center"
            )}
            title="My Account"
          >
            <UserCircle className="h-4 w-4" />
            {!collapsed && <span className="text-xs">My Account</span>}
          </button>
          <button
            onClick={handleLogout}
            className={cn(
              "flex items-center gap-2 py-3 text-gray-400 hover:text-red-400 transition-colors",
              collapsed ? "justify-center w-full border-t border-white/10" : "flex-1 justify-center border-l border-white/10"
            )}
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
            {!collapsed && <span className="text-xs">Logout</span>}
          </button>
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center py-3 border-t border-white/10 text-gray-400 hover:text-white transition-colors"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* My Account Dialog */}
      <MyAccountDialog open={accountOpen} onOpenChange={setAccountOpen} />
    </aside>
  );
}
