export type AppRole = "admin" | "pharmacist" | "cashier" | "attendant" | "accountant";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: AppRole;
  enabled: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface LoginEntry {
  id: string;
  userId: string;
  timestamp: string;
  ip: string;
  status: "success" | "failed";
}

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Admin",
  pharmacist: "Pharmacist",
  cashier: "Cashier",
  attendant: "Attendant",
  accountant: "Accountant",
};

export const ROLE_COLORS: Record<AppRole, string> = {
  admin: "bg-destructive/10 text-destructive border-destructive/20",
  pharmacist: "bg-primary/10 text-primary border-primary/20",
  cashier: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  attendant: "bg-warning/10 text-warning border-warning/20",
  accountant: "bg-purple-500/10 text-purple-600 border-purple-500/20",
};

export const ROLE_PERMISSIONS: Record<AppRole, string[]> = {
  admin: [
    "manage_users", "manage_inventory", "manage_prescriptions", "view_reports",
    "manage_settings", "pos", "accounting", "alerts", "returns", "audit_log",
    "delete_prescriptions",
  ],
  pharmacist: ["manage_inventory", "manage_prescriptions", "view_reports", "pos", "alerts"],
  cashier: ["pos", "view_prescriptions", "alerts"],
  attendant: ["view_pos", "view_prescriptions", "dispense_prescriptions"],
  accountant: ["view_reports", "accounting", "alerts"],
};

export const MOCK_USERS: AppUser[] = [
  { id: "u1", name: "Dr. James Otieno", email: "admin@pharmacare.com", role: "admin", enabled: true, createdAt: "2025-06-01", lastLogin: "2026-03-05T08:30:00Z" },
  { id: "u2", name: "Alice Njeri", email: "alice@pharmacare.com", role: "pharmacist", enabled: true, createdAt: "2025-07-15", lastLogin: "2026-03-05T09:15:00Z" },
  { id: "u3", name: "Brian Ouma", email: "brian@pharmacare.com", role: "cashier", enabled: true, createdAt: "2025-08-20", lastLogin: "2026-03-04T17:45:00Z" },
  { id: "u4", name: "Carol Wanjiku", email: "carol@pharmacare.com", role: "attendant", enabled: true, createdAt: "2025-09-01", lastLogin: "2026-03-05T07:00:00Z" },
  { id: "u5", name: "David Kiprop", email: "david@pharmacare.com", role: "accountant", enabled: true, createdAt: "2025-10-10", lastLogin: "2026-02-28T12:00:00Z" },
  { id: "u6", name: "Eva Mutua", email: "eva@pharmacare.com", role: "accountant", enabled: true, createdAt: "2025-11-05", lastLogin: "2026-03-03T10:30:00Z" },
];

export const ROLE_DEFAULT_ROUTES: Record<AppRole, string> = {
  admin: "/",
  pharmacist: "/prescriptions",
  cashier: "/pos",
  attendant: "/prescriptions",
  accountant: "/accounting",
};

export const MOCK_LOGIN_HISTORY: LoginEntry[] = [
  { id: "l1", userId: "u1", timestamp: "2026-03-05T08:30:00Z", ip: "192.168.1.10", status: "success" },
  { id: "l2", userId: "u2", timestamp: "2026-03-05T09:15:00Z", ip: "192.168.1.12", status: "success" },
  { id: "l3", userId: "u3", timestamp: "2026-03-04T17:45:00Z", ip: "192.168.1.15", status: "success" },
  { id: "l4", userId: "u5", timestamp: "2026-03-04T14:00:00Z", ip: "192.168.1.20", status: "failed" },
  { id: "l5", userId: "u4", timestamp: "2026-03-05T07:00:00Z", ip: "192.168.1.18", status: "success" },
  { id: "l6", userId: "u1", timestamp: "2026-03-04T08:00:00Z", ip: "192.168.1.10", status: "success" },
  { id: "l7", userId: "u6", timestamp: "2026-03-03T10:30:00Z", ip: "192.168.1.22", status: "success" },
  { id: "l8", userId: "u3", timestamp: "2026-03-03T08:45:00Z", ip: "10.0.0.5", status: "failed" },
  { id: "l9", userId: "u2", timestamp: "2026-03-04T09:00:00Z", ip: "192.168.1.12", status: "success" },
  { id: "l10", userId: "u1", timestamp: "2026-03-03T07:50:00Z", ip: "192.168.1.10", status: "success" },
];
