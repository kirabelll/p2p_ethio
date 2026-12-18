"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, PlusCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import {
  CRYPTO_ASSETS,
  PAYMENT_METHODS,
  publishOffer,
  type CryptoAsset,
  type PaymentMethod,
  type TradeSide,
} from "@/lib/market";
import { cn } from "@/lib/utils";

export default function MerchantsPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [side, setSide] = useState<TradeSide>("buy");
  const [asset, setAsset] = useState<CryptoAsset>("USDT");
  const [merchantName, setMerchantName] = useState("EthioPeerDesk");
  const [priceEtb, setPriceEtb] = useState("128.40");
  const [availableAmount, setAvailableAmount] = useState("2500");
  const [minEtb, setMinEtb] = useState("1000");
  const [maxEtb, setMaxEtb] = useState("200000");
  const [selectedMethods, setSelectedMethods] = useState<PaymentMethod[]>([
    "Telebirr",
    "CBE Birr",
  ]);
  const [terms, setTerms] = useState(
    "Fast settlement for KYC-verified counterparties. No third-party transfers.",
  );

  const toggleMethod = (method: PaymentMethod) => {
    setSelectedMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method],
    );
  };

  const handlePublish = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      toast.info("Please sign in with a KYC-verified account to post a P2P ad.");
      router.push("/login");
      return;
    }
    if (selectedMethods.length === 0) {
      toast.error("Select at least one accepted payment method.");
      return;
    }

    publishOffer({
      merchantName: merchantName.trim() || user.full_name || "VerifiedMerchant",
      side,
      asset,
      priceEtb: Number(priceEtb),
      availableAmount: Number(availableAmount),
      minEtb: Number(minEtb),
      maxEtb: Number(maxEtb),
      paymentMethods: selectedMethods,
      terms: terms.trim(),
    });

    toast.success("Your P2P offer is now live on the marketplace!");
    router.push("/");
  };

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <BadgeCheck className="size-3.5" />
          <span>Verified Merchant Desk</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">Post a P2P Market Ad</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          Set your own ETB exchange rate, order limits, and supported Ethiopian payment rails.
        </p>
      </div>

      <form
        onSubmit={handlePublish}
        className="space-y-5 rounded-3xl border border-border/80 bg-card p-6 shadow-sm sm:p-8"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-xs font-medium">Offer Type</Label>
            <div className="grid grid-cols-2 rounded-xl border border-border bg-muted/60 p-1">
              {(["buy", "sell"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSide(t)}
                  className={cn(
                    "rounded-lg py-2 text-xs font-semibold capitalize transition-colors",
                    side === t ? "bg-background shadow-sm" : "text-muted-foreground",
                  )}
                >
                  I want to {t === "buy" ? "Sell (User Buys)" : "Buy (User Sells)"}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ad-asset" className="text-xs font-medium">
              Asset
            </Label>
            <select
              id="ad-asset"
              value={asset}
              onChange={(e) => setAsset(e.target.value as CryptoAsset)}
              className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none"
            >
              {CRYPTO_ASSETS.map((a) => (
                <option key={a.symbol} value={a.symbol}>
                  {a.symbol} — {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ad-merchant" className="text-xs font-medium">
              Merchant Display Name
            </Label>
            <Input
              id="ad-merchant"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              className="h-10 rounded-xl text-sm"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ad-price" className="text-xs font-medium">
              Fixed Price (ETB per {asset})
            </Label>
            <Input
              id="ad-price"
              type="number"
              step="0.01"
              min="1"
              value={priceEtb}
              onChange={(e) => setPriceEtb(e.target.value)}
              className="h-10 rounded-xl text-sm"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ad-avail" className="text-xs font-medium">
              Available Volume ({asset})
            </Label>
            <Input
              id="ad-avail"
              type="number"
              step="0.0001"
              min="0.0001"
              value={availableAmount}
              onChange={(e) => setAvailableAmount(e.target.value)}
              className="h-10 rounded-xl text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="ad-min" className="text-xs font-medium">
                Min Limit (ETB)
              </Label>
              <Input
                id="ad-min"
                type="number"
                min="100"
                value={minEtb}
                onChange={(e) => setMinEtb(e.target.value)}
                className="h-10 rounded-xl text-sm"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ad-max" className="text-xs font-medium">
                Max Limit (ETB)
              </Label>
              <Input
                id="ad-max"
                type="number"
                min="100"
                value={maxEtb}
                onChange={(e) => setMaxEtb(e.target.value)}
                className="h-10 rounded-xl text-sm"
                required
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-xs font-medium">Accepted Payment Methods</Label>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((method) => {
              const active = selectedMethods.includes(method);
              return (
                <button
                  key={method}
                  type="button"
                  onClick={() => toggleMethod(method)}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {method}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ad-terms" className="text-xs font-medium">
            Trade Terms &amp; Instructions
          </Label>
          <textarea
            id="ad-terms"
            rows={3}
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
            className="w-full rounded-xl border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 text-emerald-500" />
            <span>Ads are backed by P2P Ethio Escrow</span>
          </p>
          <Button
            type="submit"
            className="h-10 rounded-xl bg-emerald-600 px-6 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <PlusCircle className="size-3.5" />
            <span>Publish Offer to Market</span>
          </Button>
        </div>
      </form>
    </main>
  );
}
