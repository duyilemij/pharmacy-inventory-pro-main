import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { logAuditEvent } from "@/lib/auditLog";
import { MOCK_USERS } from "@/data/users";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { PasswordStrengthBar } from "./PasswordStrengthBar";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MyAccountDialog({ open, onOpenChange }: Props) {
  const { user, updateUser } = useAuth();

  // Password fields
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [pwError, setPwError] = useState("");

  // Email fields
  const [newEmail, setNewEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [emailError, setEmailError] = useState("");

  const resetForm = () => {
    setCurrentPw(""); setNewPw(""); setConfirmPw("");
    setShowCurrent(false); setShowNew(false); setPwError("");
    setNewEmail(""); setConfirmEmail(""); setEmailError("");
  };

  const handlePasswordUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setPwError("");

    // Browser fallback: any password works for current validation in demo
    if (!currentPw) { setPwError("Current password is required"); return; }
    if (newPw.length < 6) { setPwError("New password must be at least 6 characters"); return; }
    if (newPw !== confirmPw) { setPwError("Passwords don't match"); return; }

    logAuditEvent(
      { id: user.id, name: user.name, role: user.role },
      "Password Changed",
      "User changed their own password"
    );
    toast.success("Password updated successfully");
    setCurrentPw(""); setNewPw(""); setConfirmPw("");
  };

  const handleEmailUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setEmailError("");

    if (!newEmail || !confirmEmail) { setEmailError("Both fields are required"); return; }
    if (newEmail !== confirmEmail) { setEmailError("Emails don't match"); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) { setEmailError("Invalid email format"); return; }

    // Check duplicate in browser fallback
    const existing = MOCK_USERS.find(u => u.email.toLowerCase() === newEmail.toLowerCase() && u.id !== user.id);
    if (existing) { setEmailError("This email is already in use"); return; }

    const oldEmail = user.email;
    // Update mock data
    const mockUser = MOCK_USERS.find(u => u.id === user.id);
    if (mockUser) mockUser.email = newEmail;

    updateUser({ email: newEmail });
    logAuditEvent(
      { id: user.id, name: user.name, role: user.role },
      "Email Updated",
      `Changed from ${oldEmail} to ${newEmail}`
    );
    toast.success("Email updated successfully");
    setNewEmail(""); setConfirmEmail("");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); onOpenChange(v); }}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">My Account</DialogTitle>
        </DialogHeader>

        {/* Change Password */}
        <form onSubmit={handlePasswordUpdate} className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Lock className="h-4 w-4" /> Change Password
          </div>
          {pwError && (
            <div className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">{pwError}</div>
          )}
          <div className="space-y-1.5">
            <Label className="text-xs">Current Password</Label>
            <div className="relative">
              <Input type={showCurrent ? "text" : "password"} value={currentPw}
                onChange={e => setCurrentPw(e.target.value)} className="pr-10" />
              <Button type="button" variant="ghost" size="icon"
                className="absolute right-0 top-0 h-full w-10 hover:bg-transparent"
                onClick={() => setShowCurrent(!showCurrent)}>
                {showCurrent ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">New Password</Label>
            <div className="relative">
              <Input type={showNew ? "text" : "password"} value={newPw}
                onChange={e => setNewPw(e.target.value)} className="pr-10" />
              <Button type="button" variant="ghost" size="icon"
                className="absolute right-0 top-0 h-full w-10 hover:bg-transparent"
                onClick={() => setShowNew(!showNew)}>
                {showNew ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
              </Button>
            </div>
            <PasswordStrengthBar password={newPw} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Confirm New Password</Label>
            <Input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} />
          </div>
          <Button type="submit" size="sm">Update Password</Button>
        </form>

        <Separator />

        {/* Update Email */}
        <form onSubmit={handleEmailUpdate} className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Mail className="h-4 w-4" /> Update Email
          </div>
          {emailError && (
            <div className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">{emailError}</div>
          )}
          <div className="space-y-1.5">
            <Label className="text-xs">Current Email</Label>
            <Input value={user?.email ?? ""} disabled className="bg-muted" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">New Email</Label>
            <Input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="new@example.com" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Confirm New Email</Label>
            <Input type="email" value={confirmEmail} onChange={e => setConfirmEmail(e.target.value)} placeholder="new@example.com" />
          </div>
          <Button type="submit" size="sm">Update Email</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
