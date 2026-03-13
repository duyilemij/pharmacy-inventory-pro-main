import { useState, useEffect } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Settings, Building2, Receipt, Bell, Coins } from "lucide-react";

interface AppSettings {
  businessName: string;
  businessAddress: string;
  businessPhone: string;
  taxId: string;
  receiptHeader: string;
  receiptFooter: string;
  showReceiptLogo: boolean;
  expiryWarningDays: number;
  lowStockLabel: string;
  currencySymbol: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  businessName: "PharmaCare Pharmacy",
  businessAddress: "",
  businessPhone: "",
  taxId: "",
  receiptHeader: "Thank you for shopping with us!",
  receiptFooter: "Get well soon. Visit again!",
  showReceiptLogo: true,
  expiryWarningDays: 90,
  lowStockLabel: "Low Stock",
  currencySymbol: "₦",
};

const CURRENCY_OPTIONS = [
  { value: "₦", label: "₦ — Nigerian Naira" },
  { value: "$", label: "$ — US Dollar" },
  { value: "€", label: "€ — Euro" },
  { value: "£", label: "£ — British Pound" },
  { value: "KSh", label: "KSh — Kenyan Shilling" },
  { value: "GH₵", label: "GH₵ — Ghanaian Cedi" },
];

const STORAGE_KEY = "pharmacare_settings";

function loadSettings(): AppSettings {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
  } catch {}
  return { ...DEFAULT_SETTINGS };
}

const SettingsPage = () => {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    toast({ title: "Settings saved", description: "Your changes have been saved successfully." });
  };

  const handleReset = () => {
    setSettings({ ...DEFAULT_SETTINGS });
    localStorage.removeItem(STORAGE_KEY);
    toast({ title: "Settings reset", description: "All settings have been restored to defaults." });
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Settings className="h-6 w-6" /> Settings
            </h1>
            <p className="text-muted-foreground text-sm">Manage your pharmacy system configuration</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleReset}>Reset to Defaults</Button>
            <Button onClick={handleSave}>Save Changes</Button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Business Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Building2 className="h-5 w-5 text-primary" /> Business Info
              </CardTitle>
              <CardDescription>Your pharmacy's basic information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="businessName">Pharmacy Name</Label>
                <Input id="businessName" value={settings.businessName} onChange={(e) => update("businessName", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="businessAddress">Address</Label>
                <Textarea id="businessAddress" rows={2} value={settings.businessAddress} onChange={(e) => update("businessAddress", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="businessPhone">Phone Number</Label>
                <Input id="businessPhone" value={settings.businessPhone} onChange={(e) => update("businessPhone", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="taxId">Tax ID</Label>
                <Input id="taxId" value={settings.taxId} onChange={(e) => update("taxId", e.target.value)} />
              </div>
            </CardContent>
          </Card>

          {/* Receipt Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Receipt className="h-5 w-5 text-primary" /> Receipt Settings
              </CardTitle>
              <CardDescription>Customize printed receipts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="receiptHeader">Header Text</Label>
                <Textarea id="receiptHeader" rows={2} value={settings.receiptHeader} onChange={(e) => update("receiptHeader", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="receiptFooter">Footer Text</Label>
                <Textarea id="receiptFooter" rows={2} value={settings.receiptFooter} onChange={(e) => update("receiptFooter", e.target.value)} />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <div className="space-y-0.5">
                  <Label>Show Logo on Receipt</Label>
                  <p className="text-sm text-muted-foreground">Display the pharmacy logo on printed receipts</p>
                </div>
                <Switch checked={settings.showReceiptLogo} onCheckedChange={(v) => update("showReceiptLogo", v)} />
              </div>
            </CardContent>
          </Card>

          {/* Alert Thresholds */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Bell className="h-5 w-5 text-primary" /> Alert Thresholds
              </CardTitle>
              <CardDescription>Configure inventory alert defaults</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="expiryWarningDays">Expiry Warning (days before expiry)</Label>
                <Input
                  id="expiryWarningDays"
                  type="number"
                  min={1}
                  max={365}
                  value={settings.expiryWarningDays}
                  onChange={(e) => update("expiryWarningDays", Math.max(1, parseInt(e.target.value) || 1))}
                />
                <p className="text-xs text-muted-foreground">Products expiring within this many days will trigger a warning</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lowStockLabel">Low Stock Label</Label>
                <Input id="lowStockLabel" value={settings.lowStockLabel} onChange={(e) => update("lowStockLabel", e.target.value)} />
                <p className="text-xs text-muted-foreground">Text displayed on low-stock inventory badges</p>
              </div>
            </CardContent>
          </Card>

          {/* Currency */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Coins className="h-5 w-5 text-primary" /> Currency
              </CardTitle>
              <CardDescription>Set the currency used across the system</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Currency Symbol</Label>
                <Select value={settings.currencySymbol} onValueChange={(v) => update("currencySymbol", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCY_OPTIONS.map((c) => (
                      <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="rounded-lg border border-border bg-muted/50 p-4">
                <p className="text-sm text-muted-foreground">Preview</p>
                <p className="text-2xl font-bold text-foreground mt-1">{settings.currencySymbol}1,250.00</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
};

export default SettingsPage;
