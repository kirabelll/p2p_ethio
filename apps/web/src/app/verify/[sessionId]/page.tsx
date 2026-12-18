"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Loader2,
  ScanFace,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  completeSandboxKyc,
  getKycSession,
  type KycDocumentType,
  type KycSession,
} from "@/lib/auth";
import { cn } from "@/lib/utils";

const DOC_TYPES: Array<{ id: KycDocumentType; label: string; subtitle: string }> = [
  { id: "national_id", label: "National ID (Fayda)", subtitle: "Ethiopian Digital ID" },
  { id: "passport", label: "Passport", subtitle: "International travel document" },
  { id: "drivers_license", label: "Driver's License", subtitle: "Government-issued permit" },
];

export default function VerifyIdentityPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const sessionId = params.sessionId;

  const [session, setSession] = useState<KycSession | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const [documentType, setDocumentType] = useState<KycDocumentType>("national_id");
  const [countryCode, setCountryCode] = useState("ET");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [frontFileName, setFrontFileName] = useState<string | null>(null);
  const [backFileName, setBackFileName] = useState<string | null>(null);
  const [livenessScanning, setLivenessScanning] = useState(false);
  const [livenessVerified, setLivenessVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    getKycSession(sessionId)
      .then((data) => {
        if (!active) return;
        setSession(data);
        if (data.status === "Approved") {
          setStep(4);
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : "Invalid verification session");
        }
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId]);

  const handleStartLiveness = () => {
    setLivenessScanning(true);
    setTimeout(() => {
      setLivenessScanning(false);
      setLivenessVerified(true);
      toast.success("Biometric liveness check passed");
    }, 1500);
  };

  const handleCompleteVerification = async () => {
    setSubmitting(true);
    try {
      const updated = await completeSandboxKyc(sessionId, {
        email: email.trim(),
        full_name: fullName.trim(),
        document_type: documentType,
        document_number: documentNumber.trim(),
        country_code: countryCode.trim() || "ET",
        liveness_passed: true,
      });
      setSession(updated);
      setStep(4);
      toast.success("Identity verified! Returning to registration...");
      setTimeout(() => {
        router.push(`/register?kyc_session_id=${updated.id}`);
      }, 1200);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingSession) {
    return (
      <div className="flex min-h-[calc(100svh-49px)] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          <span>Loading Didit-compatible verification session...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto flex min-h-[calc(100svh-49px)] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-sm font-medium text-destructive">
          Verification session not found or expired.
        </p>
        <Button onClick={() => router.push("/register")} className="rounded-xl">
          Return to Registration
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100svh-49px)] max-w-2xl flex-col justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6 rounded-3xl border border-border/80 bg-card p-6 shadow-xl shadow-black/5 sm:p-8"
      >
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-600/15 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold">Identity Verification</h1>
              <p className="text-xs text-muted-foreground">
                Didit-compatible KYC · Session {session.id.slice(0, 8)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className={cn(
                  "h-1.5 w-7 rounded-full transition-colors",
                  step >= idx ? "bg-emerald-500" : "bg-muted",
                )}
              />
            ))}
          </div>
        </div>

        {/* Step 1: Document & Legal Details */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">1. Select ID Document</h2>
              <p className="text-xs text-muted-foreground">
                Choose your government-issued ID and enter your legal details exactly as printed.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {DOC_TYPES.map((doc) => {
                const selected = documentType === doc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setDocumentType(doc.id)}
                    className={cn(
                      "flex flex-col items-start gap-1 rounded-2xl border p-3.5 text-left transition-all",
                      selected
                        ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/40"
                        : "border-border hover:bg-muted/50",
                    )}
                  >
                    <CreditCard className="size-4 text-emerald-500" />
                    <span className="text-xs font-medium">{doc.label}</span>
                    <span className="text-[11px] text-muted-foreground">{doc.subtitle}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="kyc-email" className="text-xs font-medium">
                  Email Address
                </Label>
                <Input
                  id="kyc-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 rounded-xl text-sm"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="kyc-full-name" className="text-xs font-medium">
                  Full Legal Name
                </Label>
                <Input
                  id="kyc-full-name"
                  placeholder="e.g. Abebe Bikila"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-11 rounded-xl text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="kyc-doc-number" className="text-xs font-medium">
                  Document / Fayda Number
                </Label>
                <Input
                  id="kyc-doc-number"
                  placeholder="e.g. ET-94820194"
                  value={documentNumber}
                  onChange={(e) => setDocumentNumber(e.target.value)}
                  className="h-11 rounded-xl text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="kyc-country" className="text-xs font-medium">
                  Issuing Country
                </Label>
                <Input
                  id="kyc-country"
                  maxLength={4}
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                  className="h-11 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/register")}
                className="rounded-xl text-xs"
              >
                <ArrowLeft className="size-3.5" />
                Back
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const trimmedEmail = email.trim();
                  if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
                    toast.error("Please enter a valid email address.");
                    return;
                  }
                  if (fullName.trim().length < 2 || documentNumber.trim().length < 4) {
                    toast.error("Please enter your full legal name and document number.");
                    return;
                  }
                  setStep(2);
                }}
                className="h-10 rounded-xl bg-emerald-600 px-5 text-xs font-medium text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950"
              >
                Continue to Document Scan
                <ArrowRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Document Upload */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">2. Capture Document Photos</h2>
              <p className="text-xs text-muted-foreground">
                Upload clear photos of the front and back of your ID (all 4 corners visible).
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center transition-colors hover:border-emerald-500/60 hover:bg-muted/50">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setFrontFileName(file.name);
                  }}
                />
                {frontFileName ? (
                  <>
                    <FileCheck2 className="size-6 text-emerald-500" />
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      {frontFileName}
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="size-6 text-muted-foreground" />
                    <span className="text-xs font-medium">Front of ID</span>
                    <span className="text-[11px] text-muted-foreground">PNG, JPG up to 10MB</span>
                  </>
                )}
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center transition-colors hover:border-emerald-500/60 hover:bg-muted/50">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setBackFileName(file.name);
                  }}
                />
                {backFileName ? (
                  <>
                    <FileCheck2 className="size-6 text-emerald-500" />
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      {backFileName}
                    </span>
                  </>
                ) : (
                  <>
                    <Camera className="size-6 text-muted-foreground" />
                    <span className="text-xs font-medium">Back of ID</span>
                    <span className="text-[11px] text-muted-foreground">
                      Optional for Passport
                    </span>
                  </>
                )}
              </label>
            </div>

            <div className="flex justify-between pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep(1)}
                className="rounded-xl text-xs"
              >
                <ArrowLeft className="size-3.5" />
                Back
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (!frontFileName) {
                    setFrontFileName("id_front_captured.jpg");
                  }
                  setStep(3);
                }}
                className="h-10 rounded-xl bg-emerald-600 px-5 text-xs font-medium text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950"
              >
                Continue to Liveness Check
                <ArrowRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Biometric Liveness Check */}
        {step === 3 && (
          <div className="space-y-6 text-center">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">3. Biometric Liveness Check</h2>
              <p className="text-xs text-muted-foreground">
                Verify you are physically present to match your selfie with your ID document.
              </p>
            </div>

            <div className="mx-auto flex size-40 items-center justify-center rounded-full border-2 border-dashed border-emerald-500/50 bg-emerald-500/5">
              {livenessScanning ? (
                <div className="flex flex-col items-center gap-2 text-emerald-500">
                  <Loader2 className="size-10 animate-spin" />
                  <span className="text-xs font-medium">Scanning face...</span>
                </div>
              ) : livenessVerified ? (
                <div className="flex flex-col items-center gap-2 text-emerald-500">
                  <CheckCircle2 className="size-12" />
                  <span className="text-xs font-medium">Liveness Passed</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <ScanFace className="size-12" />
                  <span className="text-xs">Ready to scan</span>
                </div>
              )}
            </div>

            {!livenessVerified && (
              <Button
                type="button"
                variant="outline"
                disabled={livenessScanning}
                onClick={handleStartLiveness}
                className="h-10 rounded-xl px-6 text-xs font-medium"
              >
                {livenessScanning ? "Analyzing Biometrics..." : "Run Liveness Check"}
              </Button>
            )}

            <div className="flex justify-between pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep(2)}
                className="rounded-xl text-xs"
              >
                <ArrowLeft className="size-3.5" />
                Back
              </Button>
              <Button
                type="button"
                disabled={!livenessVerified || submitting}
                onClick={handleCompleteVerification}
                className="h-10 rounded-xl bg-emerald-600 px-5 text-xs font-medium text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950"
              >
                {submitting ? "Verifying..." : "Submit & Verify Identity"}
                <ArrowRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Approved */}
        {step === 4 && (
          <div className="space-y-4 py-4 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 className="size-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">Identity Approved</h2>
              <p className="text-xs text-muted-foreground">
                Verified as <span className="font-medium text-foreground">{session.full_name}</span>.
                You can now complete your P2P Ethio account registration.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => router.push(`/register?kyc_session_id=${session.id}`)}
              className="h-10 rounded-xl bg-emerald-600 px-6 text-xs font-medium text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950"
            >
              Continue to Create Account
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
