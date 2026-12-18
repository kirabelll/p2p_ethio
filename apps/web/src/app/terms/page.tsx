import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10">
      <div className="space-y-2 border-b border-border/70 pb-5">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="size-4" />
          P2P Ethio Legal &amp; Escrow Framework
        </span>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Terms of Service &amp; Escrow Policy
        </h1>
        <p className="text-xs text-muted-foreground">Last updated: December 2026</p>
      </div>

      <section className="space-y-4 text-sm leading-relaxed text-muted-foreground">
        <div className="space-y-1.5">
          <h2 className="text-base font-semibold text-foreground">
            1. Mandatory Identity Verification (KYC)
          </h2>
          <p>
            All users on P2P Ethio must complete identity verification (email, legal name,
            government ID, and biometric liveness via Didit.me) prior to account activation.
            Bank and mobile money accounts used for ETB settlement must match your verified name.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-base font-semibold text-foreground">2. Escrow Protection</h2>
          <p>
            When a trade order is opened, the seller&apos;s digital asset is locked in P2P Ethio
            escrow until payment is confirmed or a dispute is resolved. Never release escrow before
            verifying cleared funds in your Telebirr, CBE Birr, or bank account.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-base font-semibold text-foreground">
            3. Prohibited Activity &amp; Disputes
          </h2>
          <p>
            Third-party payments, chargeback fraud, and off-platform solicitation are strictly
            prohibited. In the event of a dispute, our compliance desk reviews payment receipts
            and bank reference logs before releasing or returning escrowed funds.
          </p>
        </div>
      </section>

      <div className="pt-2">
        <Link
          href="/register"
          className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
        >
          Return to Registration
        </Link>
      </div>
    </main>
  );
}
