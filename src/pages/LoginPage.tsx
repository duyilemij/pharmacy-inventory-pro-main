import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { logAuditEvent } from "@/lib/auditLog";
import { ROLE_DEFAULT_ROUTES, MOCK_USERS } from "@/data/users";
import {
  getSecurityQuestions, verifySecurityAnswers, findUserByName, getFullEmail,
} from "@/data/securityQuestions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PasswordStrengthBar } from "@/components/auth/PasswordStrengthBar";
import {
  Pill, LogIn, Eye, EyeOff, Loader2, ArrowLeft, CheckCircle, ShieldQuestion, Search,
} from "lucide-react";

type ViewMode = "login" | "forgot-pw" | "forgot-email";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  // View mode
  const [view, setView] = useState<ViewMode>("login");

  // Forgot password state
  const [fpStep, setFpStep] = useState(1);
  const [fpEmail, setFpEmail] = useState("");
  const [fpError, setFpError] = useState("");
  const [fpQuestions, setFpQuestions] = useState<{ question1: string; question2: string } | null>(null);
  const [fpA1, setFpA1] = useState("");
  const [fpA2, setFpA2] = useState("");
  const [fpAttempts, setFpAttempts] = useState(0);
  const [fpUserId, setFpUserId] = useState("");
  const [fpNewPw, setFpNewPw] = useState("");
  const [fpConfirmPw, setFpConfirmPw] = useState("");
  const [fpShowPw, setFpShowPw] = useState(false);
  const [fpSuccess, setFpSuccess] = useState(false);

  // Forgot email state
  const [feName, setFeName] = useState("");
  const [feStep, setFeStep] = useState(1);
  const [feError, setFeError] = useState("");
  const [feFound, setFeFound] = useState<{ id: string; name: string; maskedEmail: string } | null>(null);
  const [feQuestions, setFeQuestions] = useState<{ question1: string; question2: string } | null>(null);
  const [feA1, setFeA1] = useState("");
  const [feA2, setFeA2] = useState("");
  const [feAttempts, setFeAttempts] = useState(0);
  const [feRevealedEmail, setFeRevealedEmail] = useState("");

  const resetAll = () => {
    setView("login");
    setFpStep(1); setFpEmail(""); setFpError(""); setFpQuestions(null);
    setFpA1(""); setFpA2(""); setFpAttempts(0); setFpUserId("");
    setFpNewPw(""); setFpConfirmPw(""); setFpShowPw(false); setFpSuccess(false);
    setFeName(""); setFeStep(1); setFeError(""); setFeFound(null);
    setFeQuestions(null); setFeA1(""); setFeA2(""); setFeAttempts(0); setFeRevealedEmail("");
  };

  // --- LOGIN ---
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setTimeout(() => {
      const result = login(email, password);
      if (result.success && result.user) {
        logAuditEvent(
          { id: result.user.id, name: result.user.name, role: result.user.role },
          "Login", `Successful login from ${email}`
        );
        navigate(ROLE_DEFAULT_ROUTES[result.user.role] || "/", { replace: true });
      } else {
        logAuditEvent(
          { id: "unknown", name: email, role: "unknown" },
          "Login", `Failed login attempt for ${email}: ${result.error}`
        );
        setError(result.error || "Login failed.");
      }
      setLoading(false);
    }, 400);
  };

  // --- FORGOT PASSWORD ---
  const handleFpStep1 = () => {
    setFpError("");
    const qs = getSecurityQuestions(fpEmail);
    if (!qs) {
      setFpError("No account found with this email, or security questions have not been set up. Please contact your administrator.");
      return;
    }
    setFpQuestions(qs);
    setFpStep(2);
  };

  const handleFpStep2 = () => {
    setFpError("");
    const result = verifySecurityAnswers(fpEmail, { answer1: fpA1, answer2: fpA2 });
    if (result.success && result.userId) {
      setFpUserId(result.userId);
      setFpStep(3);
    } else {
      const newAttempts = fpAttempts + 1;
      setFpAttempts(newAttempts);
      if (newAttempts >= 3) {
        setFpError("Too many failed attempts. Please ask your administrator to reset your password.");
      } else {
        setFpError("One or more answers are incorrect. Please try again.");
      }
    }
  };

  const handleFpStep3 = () => {
    setFpError("");
    if (fpNewPw.length < 6) { setFpError("Minimum 6 characters"); return; }
    if (fpNewPw !== fpConfirmPw) { setFpError("Passwords don't match"); return; }
    if (fpNewPw.toLowerCase() === fpEmail.toLowerCase()) { setFpError("Cannot be the same as your email"); return; }
    // Browser fallback: just mark success
    setFpSuccess(true);
  };

  // --- FORGOT EMAIL ---
  const handleFeLookup = () => {
    setFeError("");
    const found = findUserByName(feName);
    if (!found) { setFeError("No account found with that name. Please contact your administrator."); return; }
    setFeFound(found);
    setFeStep(2);
  };

  const handleFeConfirm = () => {
    if (!feFound) return;
    const user = MOCK_USERS.find(u => u.id === feFound.id);
    if (!user) return;
    const qs = getSecurityQuestions(user.email);
    if (!qs) { setFeError("Security questions not set up for this account."); return; }
    setFeQuestions(qs);
    setFeStep(3);
  };

  const handleFeVerify = () => {
    setFeError("");
    if (!feFound) return;
    const user = MOCK_USERS.find(u => u.id === feFound.id);
    if (!user) return;
    const result = verifySecurityAnswers(user.email, { answer1: feA1, answer2: feA2 });
    if (result.success) {
      const fullEmail = getFullEmail(feFound.id);
      setFeRevealedEmail(fullEmail || "");
      setFeStep(4);
    } else {
      const newAttempts = feAttempts + 1;
      setFeAttempts(newAttempts);
      if (newAttempts >= 3) {
        setFeError("Too many failed attempts. Please ask your administrator.");
      } else {
        setFeError("One or more answers are incorrect. Please try again.");
      }
    }
  };

  // Step indicator
  const StepDots = ({ current, total }: { current: number; total: number }) => (
    <div className="flex items-center gap-1.5 justify-center mb-3">
      {Array.from({ length: total }, (_, i) => (
        <div key={i} className={`h-2 w-2 rounded-full ${i + 1 <= current ? "bg-primary" : "bg-muted-foreground/30"}`} />
      ))}
      <span className="text-xs text-muted-foreground ml-2">Step {current} of {total}</span>
    </div>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary">
            <Pill className="h-7 w-7 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl font-bold text-foreground">PharmaCare</CardTitle>
          <CardDescription>
            {view === "login" && "Sign in to your account"}
            {view === "forgot-pw" && "Account Recovery"}
            {view === "forgot-email" && "Find Your Account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* ========== LOGIN VIEW ========== */}
          {view === "login" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="you@pharmacare.com" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} className="pr-10" required />
                  <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full w-10 hover:bg-transparent" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                  </Button>
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <LogIn className="h-4 w-4 mr-2" />}
                {loading ? "Signing in…" : "Sign In"}
              </Button>
              <div className="flex justify-between text-xs">
                <button type="button" className="text-primary hover:underline" onClick={() => { setView("forgot-pw"); setFpStep(1); setFpError(""); }}>
                  Forgot password?
                </button>
                <button type="button" className="text-primary hover:underline" onClick={() => { setView("forgot-email"); setFeStep(1); setFeError(""); }}>
                  Forgot your email?
                </button>
              </div>
              <div className="text-xs text-muted-foreground text-center mt-4 space-y-1">
                <p className="font-medium">Demo Accounts:</p>
                <p>admin@pharmacare.com · alice@pharmacare.com · brian@pharmacare.com</p>
                <p>carol@pharmacare.com · david@pharmacare.com</p>
                <p className="text-muted-foreground/60">Any password works in demo mode</p>
              </div>
            </form>
          )}

          {/* ========== FORGOT PASSWORD ========== */}
          {view === "forgot-pw" && (
            <div className="space-y-4">
              {!fpSuccess && <StepDots current={fpStep} total={3} />}

              {fpStep === 1 && (
                <>
                  <p className="text-sm text-muted-foreground">Enter your registered email address</p>
                  {fpError && <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{fpError}</div>}
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" value={fpEmail} onChange={e => setFpEmail(e.target.value)} placeholder="you@pharmacare.com" />
                  </div>
                  <Button className="w-full" onClick={handleFpStep1} disabled={!fpEmail.trim()}>Continue</Button>
                  <button type="button" className="text-xs text-primary hover:underline w-full text-center" onClick={resetAll}>
                    <ArrowLeft className="h-3 w-3 inline mr-1" />Back to Login
                  </button>
                </>
              )}

              {fpStep === 2 && (
                <>
                  <p className="text-sm text-muted-foreground">Answer both questions exactly as you set them up</p>
                  {fpError && <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{fpError}</div>}
                  {fpAttempts < 3 ? (
                    <>
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">{fpQuestions?.question1}</Label>
                        <Input value={fpA1} onChange={e => setFpA1(e.target.value)} autoComplete="off" placeholder="Your answer" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">{fpQuestions?.question2}</Label>
                        <Input value={fpA2} onChange={e => setFpA2(e.target.value)} autoComplete="off" placeholder="Your answer" />
                      </div>
                      <Button className="w-full" onClick={handleFpStep2} disabled={!fpA1.trim() || !fpA2.trim()}>
                        <ShieldQuestion className="h-4 w-4 mr-2" /> Verify Answers
                      </Button>
                      <button type="button" className="text-xs text-primary hover:underline w-full text-center" onClick={() => { setFpStep(1); setFpError(""); setFpA1(""); setFpA2(""); }}>
                        <ArrowLeft className="h-3 w-3 inline mr-1" />Back
                      </button>
                    </>
                  ) : (
                    <button type="button" className="text-xs text-primary hover:underline w-full text-center" onClick={resetAll}>
                      <ArrowLeft className="h-3 w-3 inline mr-1" />Back to Login
                    </button>
                  )}
                </>
              )}

              {fpStep === 3 && !fpSuccess && (
                <>
                  <p className="text-sm text-muted-foreground">Choose a strong password for your account</p>
                  {fpError && <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{fpError}</div>}
                  <div className="space-y-2">
                    <Label>New Password</Label>
                    <div className="relative">
                      <Input type={fpShowPw ? "text" : "password"} value={fpNewPw} onChange={e => setFpNewPw(e.target.value)} className="pr-10" />
                      <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full w-10 hover:bg-transparent" onClick={() => setFpShowPw(!fpShowPw)}>
                        {fpShowPw ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
                      </Button>
                    </div>
                    <PasswordStrengthBar password={fpNewPw} />
                  </div>
                  <div className="space-y-2">
                    <Label>Confirm Password</Label>
                    <Input type="password" value={fpConfirmPw} onChange={e => setFpConfirmPw(e.target.value)} />
                  </div>
                  <Button className="w-full" onClick={handleFpStep3}>Reset Password</Button>
                  <button type="button" className="text-xs text-primary hover:underline w-full text-center" onClick={() => { setFpStep(2); setFpA1(""); setFpA2(""); setFpError(""); }}>
                    <ArrowLeft className="h-3 w-3 inline mr-1" />Back
                  </button>
                </>
              )}

              {fpSuccess && (
                <div className="text-center space-y-4 py-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Password reset successfully</p>
                    <p className="text-sm text-muted-foreground">You can now log in with your new password.</p>
                  </div>
                  <Button className="w-full" onClick={resetAll}>Go to Login</Button>
                </div>
              )}
            </div>
          )}

          {/* ========== FORGOT EMAIL ========== */}
          {view === "forgot-email" && (
            <div className="space-y-4">
              {feStep === 1 && (
                <>
                  <p className="text-sm text-muted-foreground">Enter your full name as registered</p>
                  {feError && <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{feError}</div>}
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input value={feName} onChange={e => setFeName(e.target.value)} placeholder="e.g. Alice Njeri" />
                  </div>
                  <Button className="w-full" onClick={handleFeLookup} disabled={!feName.trim()}>
                    <Search className="h-4 w-4 mr-2" /> Look Up
                  </Button>
                  <button type="button" className="text-xs text-primary hover:underline w-full text-center" onClick={resetAll}>
                    <ArrowLeft className="h-3 w-3 inline mr-1" />Back to Login
                  </button>
                </>
              )}

              {feStep === 2 && feFound && (
                <>
                  <p className="text-sm text-muted-foreground">Is this your account?</p>
                  <div className="rounded-lg border p-4 text-center">
                    <p className="font-medium text-foreground">{feFound.name}</p>
                    <p className="text-sm text-muted-foreground font-mono">{feFound.maskedEmail}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={() => { setFeStep(1); setFeFound(null); setFeName(""); }}>No, try again</Button>
                    <Button className="flex-1" onClick={handleFeConfirm}>Yes, continue</Button>
                  </div>
                </>
              )}

              {feStep === 3 && feQuestions && (
                <>
                  <p className="text-sm text-muted-foreground">Verify your identity</p>
                  {feError && <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{feError}</div>}
                  {feAttempts < 3 ? (
                    <>
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">{feQuestions.question1}</Label>
                        <Input value={feA1} onChange={e => setFeA1(e.target.value)} autoComplete="off" placeholder="Your answer" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">{feQuestions.question2}</Label>
                        <Input value={feA2} onChange={e => setFeA2(e.target.value)} autoComplete="off" placeholder="Your answer" />
                      </div>
                      <Button className="w-full" onClick={handleFeVerify} disabled={!feA1.trim() || !feA2.trim()}>
                        <ShieldQuestion className="h-4 w-4 mr-2" /> Verify
                      </Button>
                      <button type="button" className="text-xs text-primary hover:underline w-full text-center" onClick={resetAll}>
                        <ArrowLeft className="h-3 w-3 inline mr-1" />Back to Login
                      </button>
                    </>
                  ) : (
                    <button type="button" className="text-xs text-primary hover:underline w-full text-center" onClick={resetAll}>
                      <ArrowLeft className="h-3 w-3 inline mr-1" />Back to Login
                    </button>
                  )}
                </>
              )}

              {feStep === 4 && (
                <div className="space-y-4">
                  <div className="rounded-lg border p-4 text-center bg-muted/30">
                    <p className="text-sm text-muted-foreground">Your registered email is:</p>
                    <p className="text-lg font-semibold text-foreground font-mono mt-1">{feRevealedEmail}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button className="flex-1" onClick={() => { setEmail(feRevealedEmail); resetAll(); }}>
                      Login with this email
                    </Button>
                    <Button variant="outline" className="flex-1" onClick={() => {
                      // Jump to forgot-pw step 3 with userId
                      setView("forgot-pw");
                      setFpUserId(feFound?.id || "");
                      setFpEmail(feRevealedEmail);
                      setFpStep(3);
                      setFpSuccess(false);
                    }}>
                      Also reset my password
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default LoginPage;
