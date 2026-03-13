import { useState, useEffect } from "react";
import { AppUser, AppRole, ROLE_LABELS } from "@/data/users";
import { SECURITY_QUESTIONS, setupSecurityQuestions } from "@/data/securityQuestions";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { toast } from "sonner";
import { UserPlus, Save, ChevronDown, ShieldQuestion } from "lucide-react";

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: AppUser | null;
  onSave: (data: { name: string; email: string; role: AppRole; password?: string; securityData?: { question1: string; answer1: string; question2: string; answer2: string } }) => void;
}

export function UserFormDialog({ open, onOpenChange, user, onSave }: UserFormDialogProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AppRole>("attendant");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Security questions
  const [sq1, setSq1] = useState("");
  const [sa1, setSa1] = useState("");
  const [sq2, setSq2] = useState("");
  const [sa2, setSa2] = useState("");
  const [securityOpen, setSecurityOpen] = useState(false);

  const isEdit = !!user;

  const resetForm = () => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setRole(user.role);
    } else {
      setName("");
      setEmail("");
      setRole("attendant");
    }
    setPassword("");
    setConfirmPassword("");
    setSq1(""); setSa1(""); setSq2(""); setSa2("");
    setSecurityOpen(false);
    setErrors({});
  };

  useEffect(() => {
    if (open) resetForm();
  }, [open, user]);

  const q2Options = SECURITY_QUESTIONS.filter(q => q !== sq1);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Name is required";
    if (!email.trim()) errs.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = "Invalid email";
    if (!isEdit && !password) errs.password = "Password is required";
    if (password && password.length < 6) errs.password = "Min 6 characters";
    if (password && password !== confirmPassword) errs.confirmPassword = "Passwords don't match";

    // Security questions required for new users
    if (!isEdit) {
      if (!sq1) errs.sq1 = "Select question 1";
      if (!sa1.trim()) errs.sa1 = "Answer 1 is required";
      if (!sq2) errs.sq2 = "Select question 2";
      if (!sa2.trim()) errs.sa2 = "Answer 2 is required";
      if (sq1 && sq2 && sq1 === sq2) errs.sq2 = "Must be different from question 1";
    }
    // For edit, only validate if user started filling security
    if (isEdit && (sq1 || sa1 || sq2 || sa2)) {
      if (!sq1) errs.sq1 = "Select question 1";
      if (!sa1.trim()) errs.sa1 = "Answer 1 is required";
      if (!sq2) errs.sq2 = "Select question 2";
      if (!sa2.trim()) errs.sa2 = "Answer 2 is required";
      if (sq1 && sq2 && sq1 === sq2) errs.sq2 = "Must be different from question 1";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error("Please fix the errors");
      return;
    }

    const hasSecurity = sq1 && sa1.trim() && sq2 && sa2.trim();
    const securityData = hasSecurity ? { question1: sq1, answer1: sa1.trim(), question2: sq2, answer2: sa2.trim() } : undefined;

    onSave({
      name: name.trim(),
      email: email.trim(),
      role,
      ...(password ? { password } : {}),
      securityData,
    });
    toast.success(isEdit ? "User updated" : "User created");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); onOpenChange(v); }}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">
            {isEdit ? "Edit User" : "Create User"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="userName">Full Name <span className="text-destructive">*</span></Label>
            <Input id="userName" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Alice Njeri" className={errors.name ? "border-destructive" : ""} />
            {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
          </div>
          <div>
            <Label htmlFor="userEmail">Email <span className="text-destructive">*</span></Label>
            <Input id="userEmail" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="alice@pharmacare.com" className={errors.email ? "border-destructive" : ""} />
            {errors.email && <p className="text-xs text-destructive mt-1">{errors.email}</p>}
          </div>
          <div>
            <Label htmlFor="userRole">Role <span className="text-destructive">*</span></Label>
            <Select value={role} onValueChange={(v) => setRole(v as AppRole)}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(ROLE_LABELS) as AppRole[]).map(r => (
                  <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="userPassword">{isEdit ? "New Password (leave blank to keep)" : "Password"} {!isEdit && <span className="text-destructive">*</span>}</Label>
            <Input id="userPassword" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 6 characters" className={errors.password ? "border-destructive" : ""} />
            {errors.password && <p className="text-xs text-destructive mt-1">{errors.password}</p>}
          </div>
          {(password || !isEdit) && (
            <div>
              <Label htmlFor="confirmPassword">Confirm Password <span className="text-destructive">*</span></Label>
              <Input id="confirmPassword" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className={errors.confirmPassword ? "border-destructive" : ""} />
              {errors.confirmPassword && <p className="text-xs text-destructive mt-1">{errors.confirmPassword}</p>}
            </div>
          )}

          {/* Security Questions Section */}
          {isEdit ? (
            <Collapsible open={securityOpen} onOpenChange={setSecurityOpen}>
              <CollapsibleTrigger asChild>
                <Button type="button" variant="ghost" className="w-full justify-between text-sm font-medium px-0 hover:bg-transparent">
                  <span className="flex items-center gap-2">
                    <ShieldQuestion className="h-4 w-4" />
                    Update Security Questions (optional)
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${securityOpen ? "rotate-180" : ""}`} />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-3 pt-2">
                <SecurityQuestionsFields
                  sq1={sq1} setSq1={setSq1} sa1={sa1} setSa1={setSa1}
                  sq2={sq2} setSq2={setSq2} sa2={sa2} setSa2={setSa2}
                  q2Options={q2Options} errors={errors}
                />
              </CollapsibleContent>
            </Collapsible>
          ) : (
            <div className="space-y-3 border rounded-lg p-3 bg-muted/30">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ShieldQuestion className="h-4 w-4" />
                Security Setup — Required for Password Recovery
              </div>
              <SecurityQuestionsFields
                sq1={sq1} setSq1={setSq1} sa1={sa1} setSa1={setSa1}
                sq2={sq2} setSq2={setSq2} sa2={sa2} setSa2={setSa2}
                q2Options={q2Options} errors={errors}
              />
              <p className="text-xs text-muted-foreground">
                Answers are not case-sensitive. Remember these answers — they are the only way to recover this account without administrator assistance.
              </p>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit">
              {isEdit ? <Save className="h-4 w-4 mr-1.5" /> : <UserPlus className="h-4 w-4 mr-1.5" />}
              {isEdit ? "Save Changes" : "Create User"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SecurityQuestionsFields({
  sq1, setSq1, sa1, setSa1, sq2, setSq2, sa2, setSa2, q2Options, errors,
}: {
  sq1: string; setSq1: (v: string) => void;
  sa1: string; setSa1: (v: string) => void;
  sq2: string; setSq2: (v: string) => void;
  sa2: string; setSa2: (v: string) => void;
  q2Options: string[];
  errors: Record<string, string>;
}) {
  return (
    <>
      <div>
        <Label className="text-xs">Question 1 <span className="text-destructive">*</span></Label>
        <Select value={sq1} onValueChange={setSq1}>
          <SelectTrigger className={`w-full text-xs ${errors.sq1 ? "border-destructive" : ""}`}>
            <SelectValue placeholder="Select a question..." />
          </SelectTrigger>
          <SelectContent>
            {SECURITY_QUESTIONS.map(q => (
              <SelectItem key={q} value={q} className="text-xs">{q}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.sq1 && <p className="text-xs text-destructive mt-0.5">{errors.sq1}</p>}
      </div>
      <div>
        <Label className="text-xs">Answer 1 <span className="text-destructive">*</span></Label>
        <Input value={sa1} onChange={e => setSa1(e.target.value)} placeholder="Your answer" className={`text-sm ${errors.sa1 ? "border-destructive" : ""}`} />
        {errors.sa1 && <p className="text-xs text-destructive mt-0.5">{errors.sa1}</p>}
      </div>
      <div>
        <Label className="text-xs">Question 2 <span className="text-destructive">*</span></Label>
        <Select value={sq2} onValueChange={setSq2}>
          <SelectTrigger className={`w-full text-xs ${errors.sq2 ? "border-destructive" : ""}`}>
            <SelectValue placeholder="Select a question..." />
          </SelectTrigger>
          <SelectContent>
            {q2Options.map(q => (
              <SelectItem key={q} value={q} className="text-xs">{q}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.sq2 && <p className="text-xs text-destructive mt-0.5">{errors.sq2}</p>}
      </div>
      <div>
        <Label className="text-xs">Answer 2 <span className="text-destructive">*</span></Label>
        <Input value={sa2} onChange={e => setSa2(e.target.value)} placeholder="Your answer" className={`text-sm ${errors.sa2 ? "border-destructive" : ""}`} />
        {errors.sa2 && <p className="text-xs text-destructive mt-0.5">{errors.sa2}</p>}
      </div>
    </>
  );
}
