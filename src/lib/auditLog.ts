export interface AuditEvent {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: string;
  action: string;
  details: string;
}

const events: AuditEvent[] = [];

export function logAuditEvent(
  user: { id: string; name: string; role: string },
  action: string,
  details: string
): void {
  events.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    timestamp: new Date().toISOString(),
    userId: user.id,
    userName: user.name,
    userRole: user.role,
    action,
    details,
  });
}

export function getAuditEvents(): AuditEvent[] {
  return [...events].reverse();
}

export function getAuditEventsForUser(userId: string): AuditEvent[] {
  return events.filter((e) => e.userId === userId).reverse();
}

export const AUDIT_ACTION_TYPES = [
  "All",
  "Login",
  "Logout",
  "Sale",
  "Return",
  "Stock Adjustment",
  "Prescription",
  "User Management",
  "Settings Change",
] as const;
