import { useState } from "react";
import {
  AppUser, AppRole, LoginEntry,
  MOCK_USERS, MOCK_LOGIN_HISTORY,
  ROLE_LABELS, ROLE_COLORS, ROLE_PERMISSIONS,
} from "@/data/users";
import { setupSecurityQuestions } from "@/data/securityQuestions";
import { useAuth } from "@/contexts/AuthContext";
import { logAuditEvent, getAuditEventsForUser } from "@/lib/auditLog";
import { UserFormDialog } from "./UserFormDialog";
import { AdminResetPasswordDialog } from "./AdminResetPasswordDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@/components/ui/tabs";
import {
  Users, UserPlus, Search, MoreHorizontal, Edit, History,
  Shield, ShieldCheck, ShieldX, CheckCircle2, XCircle, Activity, KeyRound,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const UserManagementDashboard = () => {
  const { user: currentUser, isAdmin } = useAuth();
  const [users, setUsers] = useState<AppUser[]>(MOCK_USERS);
  const [loginHistory] = useState<LoginEntry[]>(MOCK_LOGIN_HISTORY);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editUser, setEditUser] = useState<AppUser | null>(null);
  const [viewHistoryUser, setViewHistoryUser] = useState<AppUser | null>(null);
  const [viewPermissionsUser, setViewPermissionsUser] = useState<AppUser | null>(null);
  const [viewActivityUser, setViewActivityUser] = useState<AppUser | null>(null);
  const [resetPwUser, setResetPwUser] = useState<AppUser | null>(null);

  const filteredUsers = users.filter(u => {
    const matchSearch = searchQuery === "" ||
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    const matchStatus = statusFilter === "all" ||
      (statusFilter === "enabled" && u.enabled) ||
      (statusFilter === "disabled" && !u.enabled);
    return matchSearch && matchRole && matchStatus;
  });

  const handleSave = (data: { name: string; email: string; role: AppRole; password?: string; securityData?: { question1: string; answer1: string; question2: string; answer2: string } }) => {
    if (editUser) {
      setUsers(prev => prev.map(u => u.id === editUser.id ? { ...u, ...data } : u));
      if (data.securityData) {
        setupSecurityQuestions(editUser.id, data.securityData);
      }
      if (currentUser) {
        logAuditEvent(
          { id: currentUser.id, name: currentUser.name, role: currentUser.role },
          "User Management",
          `Edited user: ${data.name} (${data.email})`
        );
      }
      setEditUser(null);
    } else {
      const newUser: AppUser = {
        id: `u${Date.now()}`,
        name: data.name,
        email: data.email,
        role: data.role,
        enabled: true,
        createdAt: new Date().toISOString().split("T")[0],
      };
      setUsers(prev => [...prev, newUser]);
      if (data.securityData) {
        setupSecurityQuestions(newUser.id, data.securityData);
      }
      if (currentUser) {
        logAuditEvent(
          { id: currentUser.id, name: currentUser.name, role: currentUser.role },
          "User Management",
          `Created user: ${data.name} (${data.email}) as ${ROLE_LABELS[data.role]}`
        );
      }
    }
    setFormOpen(false);
  };

  const toggleEnabled = (userId: string) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const next = { ...u, enabled: !u.enabled };
        toast.success(`${next.name} ${next.enabled ? "enabled" : "disabled"}`);
        if (currentUser) {
          logAuditEvent(
            { id: currentUser.id, name: currentUser.name, role: currentUser.role },
            "User Management",
            `${next.enabled ? "Enabled" : "Disabled"} user: ${next.name}`
          );
        }
        return next;
      }
      return u;
    }));
  };

  const getUserLoginHistory = (userId: string) =>
    loginHistory.filter(l => l.userId === userId).sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const roleStats = (Object.keys(ROLE_LABELS) as AppRole[]).map(r => ({
    role: r,
    count: users.filter(u => u.role === r).length,
  }));

  const formatDate = (d?: string) => {
    if (!d) return "Never";
    return new Date(d).toLocaleString("en-US", {
      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
    });
  };

  const activityEvents = viewActivityUser ? getAuditEventsForUser(viewActivityUser.id) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">User Management</h1>
          <p className="text-sm text-muted-foreground">Manage staff accounts, roles, and access control</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1.5 py-1">
            <Users className="h-3.5 w-3.5" />
            {users.length} Users
          </Badge>
          <Badge variant="secondary" className="gap-1.5 py-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            {users.filter(u => u.enabled).length} Active
          </Badge>
        </div>
      </div>

      {/* Role summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {roleStats.map(({ role, count }) => (
          <Card key={role} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setRoleFilter(roleFilter === role ? "all" : role)}>
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{ROLE_LABELS[role]}</p>
                <p className="text-2xl font-bold font-display">{count}</p>
              </div>
              <Badge variant="outline" className={cn("text-xs", ROLE_COLORS[role])}>
                <Shield className="h-3 w-3 mr-1" />
                {ROLE_LABELS[role]}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="history">Login History</TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4 mt-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by name or email..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-9" />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="Role" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {(Object.keys(ROLE_LABELS) as AppRole[]).map(r => (
                  <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="enabled">Enabled</SelectItem>
                <SelectItem value="disabled">Disabled</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={() => { setEditUser(null); setFormOpen(true); }}>
              <UserPlus className="h-4 w-4 mr-1.5" /> Add User
            </Button>
          </div>

          <div className="rounded-xl border shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="hidden md:table-cell">Last Login</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">No users found</TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map(u => (
                    <TableRow key={u.id} className={cn(!u.enabled && "opacity-50")}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                            {u.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{u.name}</p>
                            <p className="text-xs text-muted-foreground sm:hidden">{u.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground text-sm">{u.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("text-xs", ROLE_COLORS[u.role])}>
                          {ROLE_LABELS[u.role]}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                        {formatDate(u.lastLogin)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Switch checked={u.enabled} onCheckedChange={() => toggleEnabled(u.id)} aria-label={`Toggle ${u.name}`} />
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => { setEditUser(u); setFormOpen(true); }}>
                              <Edit className="h-4 w-4 mr-2" /> Edit User
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setViewPermissionsUser(u)}>
                              <Shield className="h-4 w-4 mr-2" /> View Permissions
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setViewHistoryUser(u)}>
                              <History className="h-4 w-4 mr-2" /> Login History
                            </DropdownMenuItem>
                            {isAdmin && (
                              <DropdownMenuItem onClick={() => setResetPwUser(u)}>
                                <KeyRound className="h-4 w-4 mr-2" /> Reset Password
                              </DropdownMenuItem>
                            )}
                            {isAdmin && (
                              <DropdownMenuItem onClick={() => setViewActivityUser(u)}>
                                <Activity className="h-4 w-4 mr-2" /> View Activity
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* Login History Tab */}
        <TabsContent value="history" className="mt-4">
          <div className="rounded-xl border shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>User</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead className="hidden sm:table-cell">IP Address</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loginHistory
                  .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
                  .map(entry => {
                    const u = users.find(x => x.id === entry.userId);
                    return (
                      <TableRow key={entry.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                              {u?.name.split(" ").map(n => n[0]).join("").slice(0, 2) || "?"}
                            </div>
                            <div>
                              <p className="font-medium text-sm">{u?.name || "Unknown"}</p>
                              <p className="text-xs text-muted-foreground">{u?.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(entry.timestamp).toLocaleString("en-US", {
                            month: "short", day: "numeric", year: "numeric",
                            hour: "2-digit", minute: "2-digit",
                          })}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell font-mono text-xs text-muted-foreground">{entry.ip}</TableCell>
                        <TableCell>
                          <Badge variant={entry.status === "success" ? "secondary" : "destructive"} className="text-xs gap-1">
                            {entry.status === "success" ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                            {entry.status === "success" ? "Success" : "Failed"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* User Form */}
      <UserFormDialog
        open={formOpen}
        onOpenChange={(v) => { if (!v) { setFormOpen(false); setEditUser(null); } else setFormOpen(true); }}
        user={editUser}
        onSave={handleSave}
      />

      {/* Permissions Dialog */}
      <Dialog open={viewPermissionsUser !== null} onOpenChange={(v) => { if (!v) setViewPermissionsUser(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Permissions — {viewPermissionsUser?.name}</DialogTitle>
          </DialogHeader>
          {viewPermissionsUser && (
            <div className="space-y-3">
              <Badge variant="outline" className={cn("text-xs", ROLE_COLORS[viewPermissionsUser.role])}>
                <Shield className="h-3 w-3 mr-1" />
                {ROLE_LABELS[viewPermissionsUser.role]}
              </Badge>
              <div className="space-y-1.5">
                {ROLE_PERMISSIONS[viewPermissionsUser.role].map(perm => (
                  <div key={perm} className="flex items-center gap-2 text-sm">
                    <ShieldCheck className="h-3.5 w-3.5 text-success" />
                    <span className="capitalize">{perm.replace(/_/g, " ")}</span>
                  </div>
                ))}
                {Object.values(ROLE_PERMISSIONS).flat().filter((v, i, a) => a.indexOf(v) === i)
                  .filter(p => !ROLE_PERMISSIONS[viewPermissionsUser.role].includes(p))
                  .map(perm => (
                    <div key={perm} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <ShieldX className="h-3.5 w-3.5 text-destructive/50" />
                      <span className="capitalize line-through">{perm.replace(/_/g, " ")}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Login History Dialog */}
      <Dialog open={viewHistoryUser !== null} onOpenChange={(v) => { if (!v) setViewHistoryUser(null); }}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">Login History — {viewHistoryUser?.name}</DialogTitle>
          </DialogHeader>
          {viewHistoryUser && (
            <div className="space-y-2">
              {getUserLoginHistory(viewHistoryUser.id).length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No login records</p>
              ) : (
                getUserLoginHistory(viewHistoryUser.id).map(entry => (
                  <div key={entry.id} className="flex items-center justify-between border rounded-lg px-3 py-2">
                    <div>
                      <p className="text-sm">
                        {new Date(entry.timestamp).toLocaleString("en-US", {
                          month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                        })}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono">{entry.ip}</p>
                    </div>
                    <Badge variant={entry.status === "success" ? "secondary" : "destructive"} className="text-xs gap-1">
                      {entry.status === "success" ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      {entry.status}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Activity Log Dialog (Admin only) */}
      <Dialog open={viewActivityUser !== null} onOpenChange={(v) => { if (!v) setViewActivityUser(null); }}>
        <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{viewActivityUser?.name} — Activity Log</DialogTitle>
          </DialogHeader>
          {viewActivityUser && (
            <div>
              {activityEvents.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No activity recorded yet</p>
              ) : (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Details</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activityEvents.map((e) => (
                        <TableRow key={e.id}>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {new Date(e.timestamp).toLocaleString("en-US", {
                              month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
                            })}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-xs">{e.action}</Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{e.details}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Admin Reset Password */}
      <AdminResetPasswordDialog
        open={resetPwUser !== null}
        onOpenChange={(v) => { if (!v) setResetPwUser(null); }}
        targetUser={resetPwUser}
      />
    </div>
  );
};

export default UserManagementDashboard;
