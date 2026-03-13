import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/contexts/CartContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Index from "./pages/Index";
import POSPage from "./pages/POSPage";
import InventoryPage from "./pages/InventoryPage";
import PrescriptionsPage from "./pages/PrescriptionsPage";
import ReportsPage from "./pages/ReportsPage";
import UsersPage from "./pages/UsersPage";
import AlertsPage from "./pages/AlertsPage";
import CustomerDisplayPage from "./pages/CustomerDisplayPage";
import LoginPage from "./pages/LoginPage";
import ReturnsPage from "./pages/ReturnsPage";
import AccountingPage from "./pages/AccountingPage";
import AuditLogPage from "./pages/AuditLogPage";
import SettingsPage from "./pages/SettingsPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/customer-display" element={<CustomerDisplayPage />} />
              <Route path="/" element={<ProtectedRoute adminOnly><Index /></ProtectedRoute>} />
              <Route path="/pos" element={<ProtectedRoute requiredPermissions={["pos", "view_pos"]}><POSPage /></ProtectedRoute>} />
              <Route path="/inventory" element={<ProtectedRoute requiredPermissions={["manage_inventory"]}><InventoryPage /></ProtectedRoute>} />
              <Route path="/prescriptions" element={<ProtectedRoute requiredPermissions={["manage_prescriptions", "view_prescriptions", "dispense_prescriptions"]}><PrescriptionsPage /></ProtectedRoute>} />
              <Route path="/reports" element={<ProtectedRoute requiredPermissions={["view_reports"]}><ReportsPage /></ProtectedRoute>} />
              <Route path="/users" element={<ProtectedRoute requiredPermissions={["manage_users"]}><UsersPage /></ProtectedRoute>} />
              <Route path="/alerts" element={<ProtectedRoute requiredPermissions={["alerts"]}><AlertsPage /></ProtectedRoute>} />
              <Route path="/accounting" element={<ProtectedRoute requiredPermissions={["accounting"]}><AccountingPage /></ProtectedRoute>} />
              <Route path="/returns" element={<ProtectedRoute requiredPermissions={["returns"]}><ReturnsPage /></ProtectedRoute>} />
              <Route path="/audit-log" element={<ProtectedRoute requiredPermissions={["audit_log"]}><AuditLogPage /></ProtectedRoute>} />
              <Route path="/settings" element={<ProtectedRoute requiredPermissions={["manage_settings"]}><SettingsPage /></ProtectedRoute>} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
