import Link from "next/link";
import { ArrowRight, CheckCircle2, Fingerprint, Lock, ShieldCheck, Zap } from "lucide-react";

const STEPS = [
  {
    icon: Fingerprint,
    title: "1. Complete Didit.me Identity Verification",
    description:
      "Every trader verifies their email, legal name, Ethiopian National ID (Fayda) or Passport, and biometric liveness before creating an account.",
  },
  {
    icon: Lock,
    title: "2. Select an Offer & Lock Escrow",
    description:
      "Choose a verified merchant with your preferred rate and payment method (Telebirr, CBE Birr, CBE, Dashen, Awash). The crypto amount is locked in smart escrow.",
  },
  {
    icon: Zap,
    title: "3. Settle in ETB Directly",
    description:
      "Send or receive ETB directly via your local mobile wallet or bank app using the order reference. Never pay third-party accounts.",
  },
  {
    icon: CheckCircle2,
    title: "4. Instant Escrow Release",
    description:
      "Once the payment is confirmed, the escrowed crypto is released directly to the buyer's P2P Ethio wallet within minutes.",
  },
];

export default function HowItWorksPage() {
  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 px-4 py-10">
      <section className="space-y-3 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="size-3.5" />
          P2P Ethio Guide
        </span>
        <h1 className="text-3xl font-semibold tracking-tight">How P2P Escrow Works</h1>
        <p className="mx-auto max-w-2xl text-sm text-muted-foreground">
          Our escrow engine protects both buyers and sellers from counterparty risk on every
          peer-to-peer trade in Ethiopia.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              className="space-y-3 rounded-2xl border border-border/80 bg-card p-6"
            >
              <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <Icon className="size-5" />
              </div>
              <h2 className="text-base font-semibold">{step.title}</h2>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {step.description}
              </p>
            </div>
          );
        })}
      </section>

      <section className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-border/80 bg-card p-6 sm:flex-row sm:p-8">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Ready to start trading safely?</h2>
          <p className="text-xs text-muted-foreground">
            Verify your identity in under 2 minutes and access live ETB offers.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/register"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-5 text-xs font-medium text-white hover:bg-emerald-500"
          >
            <span>Verify &amp; Register</span>
            <ArrowRight className="size-3.5" />
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-xl border border-border px-4 text-xs font-medium hover:bg-muted"
          >
            View Market
          </Link>
        </div>
      </section>
    </main>
  );
}
