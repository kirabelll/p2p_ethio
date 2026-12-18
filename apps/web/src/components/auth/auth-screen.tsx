"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createKycSession,
  getKycSession,
  loginWithEmail,
  registerWithEmail,
  useAuth,
  type KycSession,
} from "@/lib/auth";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register";

interface AuthScreenProps {
  initialMode?: AuthMode;
}

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  colorClass: string;
} {
  if (!password) return { score: 0, label: "", colorClass: "bg-muted" };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", colorClass: "bg-red-500" };
  if (score === 2) return { score: 2, label: "Fair", colorClass: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", colorClass: "bg-emerald-400" };
  return { score: 4, label: "Strong", colorClass: "bg-emerald-500" };
}

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Escrow-Protected Trades",
    description: "Every peer-to-peer order is secured in smart escrow until both sides confirm.",
  },
  {
    icon: Zap,
    title: "Instant Local Settlement",
    description: "Seamless ETB settlement across Telebirr, CBE Birr, and major local banks.",
  },
  {
    icon: Users,
    title: "Verified Peer Network",
    description: "Trade with reputation-scored counterparties and real-time dispute protection.",
  },
];

const KYC_STORAGE_KEY = "p2p_ethio_kyc_session_id";

export function AuthScreen({ initialMode = "login" }: AuthScreenProps) {
  const router = useRouter();
  const { user, isHydrated } = useAuth();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [kycSession, setKycSession] = useState<KycSession | null>(null);
  const [kycLoading, setKycLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const paramSessionId = params.get("kyc_session_id");
    const storedSessionId = window.localStorage.getItem(KYC_STORAGE_KEY);
    const targetId = paramSessionId || storedSessionId;
    if (!targetId) return;

    if (paramSessionId) {
      window.localStorage.setItem(KYC_STORAGE_KEY, paramSessionId);
    }

    setKycLoading(true);
    getKycSession(targetId)
      .then((session) => {
        setKycSession(session);
        if (session.status === "Approved" && session.email) {
          setEmail(session.email);
        }
      })
      .catch(() => {
        window.localStorage.removeItem(KYC_STORAGE_KEY);
        setKycSession(null);
      })
      .finally(() => setKycLoading(false));
  }, []);

  useEffect(() => {
    if (isHydrated && user) {
      router.replace("/");
    }
  }, [isHydrated, user, router]);

  const strength = useMemo(() => getPasswordStrength(password), [password]);
  const isKycApproved = kycSession?.status === "Approved";

  const handleStartKyc = async () => {
    setError(null);
    setKycLoading(true);
    try {
      const session = await createKycSession();
      if (typeof window !== "undefined") {
        window.localStorage.setItem(KYC_STORAGE_KEY, session.id);
      }
      setKycSession(session);
      if (session.provider === "didit") {
        window.location.href = session.verification_url;
      } else {
        router.push(`/verify/${session.id}`);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not start identity verification.";
      setError(message);
      toast.error(message);
      setKycLoading(false);
    }
  };

  const handleRefreshKyc = async () => {
    if (!kycSession) return;
    setKycLoading(true);
    try {
      const updated = await getKycSession(kycSession.id);
      setKycSession(updated);
      if (updated.status === "Approved") {
        if (updated.email) {
          setEmail(updated.email);
        }
        toast.success("Identity verification approved!");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to refresh verification status.");
    } finally {
      setKycLoading(false);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    const targetPath = nextMode === "login" ? "/login" : "/register";
    window.history.replaceState(null, "", targetPath);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (mode === "register") {
      if (!kycSession || kycSession.status !== "Approved") {
        setError("Please complete identity verification before creating an account.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      if (!acceptedTerms) {
        setError("Please accept the Terms of Service and Escrow Policy to continue.");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const loggedInUser = await loginWithEmail(trimmedEmail, password);
        toast.success(`Welcome back, ${loggedInUser.email}`);
      } else {
        const createdUser = await registerWithEmail(trimmedEmail, password, kycSession!.id);
        if (typeof window !== "undefined") {
          window.localStorage.removeItem(KYC_STORAGE_KEY);
        }
        toast.success(`Account created! Signed in as ${createdUser.email}`);
      }
      router.push("/");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Authentication failed. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100svh-49px)] w-full overflow-hidden bg-background">
      {/* Ambient background gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -right-40 -bottom-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto grid min-h-[calc(100svh-49px)] max-w-6xl grid-cols-1 lg:grid-cols-12">
        {/* Left Brand & P2P Trust Panel */}
        <section className="hidden flex-col justify-between border-r border-border/60 bg-gradient-to-br from-emerald-950 via-slate-950 to-slate-900 p-10 text-slate-100 lg:col-span-6 lg:flex">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300">
              <Sparkles className="size-3.5" />
              <span>P2P Ethio Exchange Network</span>
            </div>

            <div className="space-y-4">
              <h1 className="text-3xl font-semibold tracking-tight text-white xl:text-4xl">
                Fast, escrow-backed P2P trading built for Ethiopia.
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-slate-300">
                Buy, sell, and settle peer-to-peer orders with zero guesswork. Protected by
                automated escrow and verified counterparties.
              </p>
            </div>

            <div className="space-y-5 pt-2">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm"
                  >
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
                      <Icon className="size-4" />
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-sm font-medium text-white">{item.title}</h2>
                      <p className="text-xs leading-relaxed text-slate-300/90">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
            <div>
              <p className="text-lg font-semibold text-white">99.9%</p>
              <p className="text-xs text-slate-400">Escrow Uptime</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-white">&lt; 3 min</p>
              <p className="text-xs text-slate-400">Avg. Settlement</p>
            </div>
            <div>
              <p className="text-lg font-semibold text-white">24/7</p>
              <p className="text-xs text-slate-400">Dispute Support</p>
            </div>
          </div>
        </section>

        {/* Right Interactive Auth Form */}
        <section className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-md space-y-6 rounded-3xl border border-border/80 bg-card/90 p-6 shadow-xl shadow-black/5 backdrop-blur-md sm:p-8"
          >
            {/* Mobile brand pill */}
            <div className="flex items-center justify-between lg:hidden">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="size-3.5" />
                P2P Ethio
              </span>
            </div>

            {/* Segmented Mode Switcher */}
            <div className="grid grid-cols-2 rounded-2xl border border-border/70 bg-muted/60 p-1">
              {(["login", "register"] as const).map((tab) => {
                const active = mode === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => switchMode(tab)}
                    className={cn(
                      "relative rounded-xl py-2 text-xs font-medium transition-colors sm:text-sm",
                      active
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-tab-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-background shadow-sm ring-1 ring-border/60"
                      />
                    )}
                    <span className="relative z-10">
                      {tab === "login" ? "Sign In" : "Create Account"}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Heading */}
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                {mode === "login" ? "Welcome back" : "Create your P2P account"}
              </h2>
              <p className="text-xs text-muted-foreground sm:text-sm">
                {mode === "login"
                  ? "Sign in to access your P2P wallet, active orders, and escrow."
                  : "Join P2P Ethio in seconds and start trading securely."}
              </p>
            </div>

            {/* Error Banner */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  key="auth-error"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div
                    role="alert"
                    className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
                  >
                    {error}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* KYC Gate Banner on Registration */}
            {mode === "register" && (
              <div
                className={cn(
                  "rounded-2xl border p-4 transition-colors",
                  isKycApproved
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-amber-500/30 bg-amber-500/5",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {isKycApproved ? (
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                    ) : (
                      <Fingerprint className="mt-0.5 size-4 shrink-0 text-amber-500" />
                    )}
                    <div className="space-y-1">
                      <p className="text-xs font-semibold">
                        {isKycApproved
                          ? "Step 1 Complete: Identity Verified"
                          : "Step 1 Required: Identity Verification (Didit.me)"}
                      </p>
                      <p className="text-[11px] leading-relaxed text-muted-foreground">
                        {isKycApproved
                          ? `Verified as ${kycSession?.full_name ?? "User"}${kycSession?.email ? ` (${kycSession.email})` : ""}. Set your password below to finish.`
                          : "To protect P2P escrow traders, verify your email, full name, government ID, and liveness before registering."}
                      </p>
                    </div>
                  </div>
                </div>

                {!isKycApproved && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={kycLoading}
                      onClick={handleStartKyc}
                      className="h-8 rounded-xl bg-emerald-600 px-3.5 text-xs font-medium text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950"
                    >
                      <ShieldCheck className="size-3.5" />
                      <span>
                        {kycLoading
                          ? "Starting verification..."
                          : kycSession
                            ? "Continue Verification"
                            : "Verify Identity Now"}
                      </span>
                    </Button>
                    {kycSession && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={kycLoading}
                        onClick={handleRefreshKyc}
                        className="h-8 rounded-xl px-3 text-xs"
                      >
                        <RefreshCw className="size-3" />
                        <span>Refresh Status ({kycSession.status})</span>
                      </Button>
                    )}
                  </div>
                )}

                {kycSession?.status === "Declined" && (
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-destructive">
                    <ShieldAlert className="size-3.5" />
                    Verification was declined. Please start a new check.
                  </p>
                )}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auth-email" className="text-xs font-medium">
                    Email address
                  </Label>
                  {mode === "register" && isKycApproved && kycSession?.email && (
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      Verified via KYC
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={
                      submitting || (mode === "register" && isKycApproved && Boolean(kycSession?.email))
                    }
                    className="h-11 rounded-xl pl-10 text-sm"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auth-password" className="text-xs font-medium">
                    Password
                  </Label>
                  {mode === "login" && (
                    <span className="text-[11px] text-muted-foreground">
                      Min. 8 characters
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    placeholder={
                      mode === "login" ? "Enter your password" : "Create a strong password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    className="h-11 rounded-xl pr-10 pl-10 text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>

                {/* Password strength meter on register */}
                {mode === "register" && password.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={cn(
                            "h-1.5 rounded-full transition-colors",
                            strength.score >= step ? strength.colorClass : "bg-muted",
                          )}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Password strength:{" "}
                      <span className="font-medium text-foreground">{strength.label}</span>
                    </p>
                  </div>
                )}
              </div>

              {mode === "register" && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="auth-confirm-password" className="text-xs font-medium">
                      Confirm password
                    </Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="auth-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        disabled={submitting}
                        className="h-11 rounded-xl pr-10 pl-10 text-sm"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                        }
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="size-4" />
                        ) : (
                          <Eye className="size-4" />
                        )}
                      </button>
                    </div>
                    {confirmPassword.length > 0 && confirmPassword === password && (
                      <p className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="size-3.5" />
                        Passwords match
                      </p>
                    )}
                  </div>

                  <div className="flex items-start gap-2.5 pt-1">
                    <Checkbox
                      id="auth-terms"
                      checked={acceptedTerms}
                      onCheckedChange={(checked) => setAcceptedTerms(Boolean(checked))}
                      disabled={submitting}
                      className="mt-0.5 rounded"
                    />
                    <Label
                      htmlFor="auth-terms"
                      className="text-xs leading-relaxed font-normal text-muted-foreground"
                    >
                      I agree to the{" "}
                      <Link href="/terms" className="font-medium text-foreground underline">
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link href="/terms" className="font-medium text-foreground underline">
                        P2P Escrow Policy
                      </Link>
                      .
                    </Label>
                  </div>
                </motion.div>
              )}

              <Button
                type="submit"
                disabled={submitting || (mode === "register" && !isKycApproved)}
                className="h-11 w-full rounded-xl bg-emerald-600 text-sm font-medium text-white shadow-sm transition-all hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    {mode === "login" ? "Signing in..." : "Creating account..."}
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    {mode === "login" ? "Sign In to P2P Ethio" : "Create Free Account"}
                    <ArrowRight className="size-4" />
                  </span>
                )}
              </Button>
            </form>

            <p className="text-center text-xs text-muted-foreground">
              {mode === "login" ? (
                <>
                  New to P2P Ethio?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
