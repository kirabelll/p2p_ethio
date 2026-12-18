"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Lock, ShieldCheck, Wallet } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useMarket } from "@/lib/market";

export default function WalletPage() {
  const { user } = useAuth();
  const { balances } = useMarket();

  const totalUsd = balances.reduce((sum, b) => sum + b.usdValue, 0);

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-border/80 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs text-emerald-300">
            <Wallet className="size-4" />
            <span>P2P Escrow Wallet</span>
            {user?.is_verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px]">
                <ShieldCheck className="size-3" />
                KYC Verified
              </span>
            )}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight tabular-nums">
            ${totalUsd.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </h1>
          <p className="text-xs text-slate-300">
            Estimated portfolio balance across available and escrow-locked assets.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            onClick={() => toast.info("Deposit address copied for your verified P2P account.")}
            className="h-10 rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <ArrowDownLeft className="size-3.5" />
            <span>Deposit</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => toast.info("Select an asset below or trade directly on the P2P Market.")}
            className="h-10 rounded-xl border-white/20 bg-white/10 px-4 text-xs text-white hover:bg-white/15"
          >
            <ArrowUpRight className="size-3.5" />
            <span>Withdraw</span>
          </Button>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-xl border border-white/20 px-4 text-xs font-medium text-white hover:bg-white/10"
          >
            Trade on Market
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {balances.map((item) => (
          <div
            key={item.asset}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-card p-5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold">{item.asset}</h2>
                <p className="text-xs text-muted-foreground">{item.name}</p>
              </div>
              <span className="text-sm font-semibold tabular-nums">
                ${item.usdValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-border/60 pt-3 text-xs">
              <div>
                <p className="text-muted-foreground">Available</p>
                <p className="mt-0.5 font-semibold tabular-nums">
                  {item.available} {item.asset}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1 text-muted-foreground">
                  <Lock className="size-3" />
                  In Escrow
                </p>
                <p className="mt-0.5 font-semibold tabular-nums">
                  {item.inEscrow} {item.asset}
                </p>
              </div>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
