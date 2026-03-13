import { useState, useMemo } from "react";
import MainLayout from "@/components/layout/MainLayout";
import { getAuditEvents, AUDIT_ACTION_TYPES, AuditEvent } from "@/lib/auditLog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ClipboardList, Download, Search } from "lucide-react";

const AuditLogPage = () => {
  const [actionFilter, setActionFilter] = useState("All");
  const [userSearch, setUserSearch] = useState("");
  const [dateFrom, setDateFrom] = useState(() => new Date().toISOString().split("T")[0]);
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split("T")[0]);

  const allEvents = getAuditEvents();

  const filtered = useMemo(() => {
    return allEvents.filter((e) => {
      const matchAction = actionFilter === "All" || e.action === actionFilter;
      const matchUser =
        userSearch === "" ||
        e.userName.toLowerCase().includes(userSearch.toLowerCase());
      const eventDate = e.timestamp.split("T")[0];
      const matchDate = eventDate >= dateFrom && eventDate <= dateTo;
      return matchAction && matchUser && matchDate;
    });
  }, [allEvents, actionFilter, userSearch, dateFrom, dateTo]);

  const exportCsv = () => {
    const header = "Timestamp,User,Role,Action,Details";
    const rows = filtered.map(
      (e) =>
        `"${new Date(e.timestamp).toLocaleString()}","${e.userName}","${e.userRole}","${e.action}","${e.details.replace(/"/g, '""')}"`
    );
    const blob = new Blob([header + "\n" + rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-log-${dateFrom}-to-${dateTo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
              <ClipboardList className="h-6 w-6" /> Audit Log
            </h1>
            <p className="text-sm text-muted-foreground">Full activity log of all user actions</p>
          </div>
          <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
            <Download className="h-4 w-4 mr-1.5" /> Export CSV
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by user name…"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {AUDIT_ACTION_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-[150px]"
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-[150px]"
          />
        </div>

        {/* Table */}
        <div className="rounded-xl border shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Timestamp</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    No audit events found
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {new Date(event.timestamp).toLocaleString("en-US", {
                        month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit",
                      })}
                    </TableCell>
                    <TableCell className="font-medium text-sm">{event.userName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs capitalize">{event.userRole}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">{event.action}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{event.details}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <p className="text-xs text-muted-foreground text-center">
          Showing {filtered.length} of {allEvents.length} total events
        </p>
      </div>
    </MainLayout>
  );
};

export default AuditLogPage;
