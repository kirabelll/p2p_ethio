"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  Clock,
  Filter,
  Lock,
  PlusCircle,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { GraphBackendStatus } from "@/components/graph-backend-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import {
  CRYPTO_ASSETS,
  PAYMENT_METHODS,
  createP2POrder,
  useMarket,
  type CryptoAsset,
  type P2POffer,
  type PaymentMethod,
  type TradeSide,
} from "@/lib/market";
import { cn } from "@/lib/utils";

function formatEtb(value: number): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: value >= 1000 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function P2PMarket() {
  const router = useRouter();
  const { user } = useAuth();
  const { offers, orders } = useMarket();

  const [side, setSide] = useState<TradeSide>("buy");
  const [asset, setAsset] = useState<CryptoAsset>("USDT");
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | "ALL">("ALL");
  const [amountFilter, setAmountFilter] = useState("");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"price" | "completion">("price");

  const [selectedOffer, setSelectedOffer] = useState<P2POffer | null>(null);
  const [tradeEtb, setTradeEtb] = useState("");
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("Telebirr");

  const activeAssetInfo = CRYPTO_ASSETS.find((a) => a.symbol === asset) ?? CRYPTO_ASSETS[0];

  const filteredOffers = useMemo(() => {
    const minAmount = Number(amountFilter) || 0;
    const list = offers.filter((offer) => {
      if (offer.side !== side || offer.asset !== asset) return false;
      if (onlineOnly && !offer.isOnline) return false;
      if (paymentFilter !== "ALL" && !offer.paymentMethods.includes(paymentFilter)) {
        return false;
      }
      if (minAmount > 0 && (minAmount < offer.minEtb || minAmount > offer.maxEtb)) {
        return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === "completion") {
        return b.completionRate - a.completionRate;
      }
      return side === "buy" ? a.priceEtb - b.priceEtb : b.priceEtb - a.priceEtb;
    });
  }, [offers, side, asset, onlineOnly, paymentFilter, amountFilter, sortBy]);

  const openTradeModal = (offer: P2POffer) => {
    setSelectedOffer(offer);
    setTradeEtb(String(offer.minEtb));
    setSelectedMethod(offer.paymentMethods[0] ?? "Telebirr");
  };

  const handleConfirmOrder = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedOffer) return;

    if (!user) {
      toast.info("Please sign in or verify your account to place a P2P escrow order.");
      router.push("/login");
      return;
    }

    const amountEtb = Number(tradeEtb);
    if (
      Number.isNaN(amountEtb) ||
      amountEtb < selectedOffer.minEtb ||
      amountEtb > selectedOffer.maxEtb
    ) {
      toast.error(
        `Enter an amount between ${formatEtb(selectedOffer.minEtb)} and ${formatEtb(selectedOffer.maxEtb)} ETB.`,
      );
      return;
    }

    const order = createP2POrder({
      offer: selectedOffer,
      amountEtb,
      paymentMethod: selectedMethod,
    });

    toast.success(`Escrow order ${order.id} created!`);
    setSelectedOffer(null);
    router.push("/orders");
  };

  const estimatedAsset =
    selectedOffer && Number(tradeEtb) > 0
      ? (Number(tradeEtb) / selectedOffer.priceEtb).toFixed(selectedOffer.asset === "BTC" ? 6 : 2)
      : "0.00";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:py-8">
      {/* Top Hero / Market Status Strip */}
      <section className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-emerald-950 via-slate-950 to-slate-900 p-6 text-slate-100 shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <ShieldCheck className="size-3.5" />
                Zero-Fee Escrow P2P
              </span>
              <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
                <GraphBackendStatus />
              </div>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              P2P Ethio Marketplace
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
              Trade {asset} directly with KYC-verified Ethiopian merchants using Telebirr, CBE
              Birr, and local bank transfers—protected by smart escrow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/orders"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 text-xs font-medium text-white transition-colors hover:bg-white/15"
            >
              <Clock className="size-3.5 text-emerald-300" />
              <span>My Orders ({orders.length})</span>
            </Link>
            <Link
              href="/wallet"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 text-xs font-medium text-white transition-colors hover:bg-white/15"
            >
              <Wallet className="size-3.5 text-emerald-300" />
              <span>Wallet</span>
            </Link>
            <Link
              href="/merchants"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-medium text-slate-950 transition-colors hover:bg-emerald-400"
            >
              <PlusCircle className="size-3.5" />
              <span>Post P2P Ad</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Controls: Buy/Sell + Asset Tabs + Filters */}
      <section className="space-y-4 rounded-2xl border border-border/80 bg-card p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          {/* Buy / Sell Segmented Toggle */}
          <div className="inline-grid grid-cols-2 rounded-xl border border-border bg-muted/60 p-1 sm:w-56">
            <button
              type="button"
              onClick={() => setSide("buy")}
              className={cn(
                "rounded-lg py-2 text-xs font-semibold transition-all",
                side === "buy"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Buy Crypto
            </button>
            <button
              type="button"
              onClick={() => setSide("sell")}
              className={cn(
                "rounded-lg py-2 text-xs font-semibold transition-all",
                side === "sell"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Sell Crypto
            </button>
          </div>

          {/* Asset Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {CRYPTO_ASSETS.map((item) => {
              const active = asset === item.symbol;
              return (
                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => setAsset(item.symbol)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all",
                    active
                      ? "border-emerald-500/60 bg-emerald-500/10 text-foreground"
                      : "border-border/70 bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="font-semibold">{item.symbol}</span>
                  <span className="hidden text-[11px] text-muted-foreground sm:inline">
                    ~{formatEtb(item.referenceEtb)} ETB
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 gap-3 border-t border-border/60 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="number"
              min={0}
              placeholder="Amount in ETB (e.g. 10000)"
              value={amountFilter}
              onChange={(e) => setAmountFilter(e.target.value)}
              className="h-9 rounded-xl pl-8 text-xs"
            />
          </div>

          <select
            aria-label="Filter by payment method"
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as PaymentMethod | "ALL")}
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus-visible:border-ring"
          >
            <option value="ALL">All Payment Methods</option>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort offers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "price" | "completion")}
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs outline-none focus-visible:border-ring"
          >
            <option value="price">
              Sort: {side === "buy" ? "Lowest Price" : "Highest Price"}
            </option>
            <option value="completion">Sort: Highest Completion Rate</option>
          </select>

          <button
            type="button"
            onClick={() => setOnlineOnly((prev) => !prev)}
            className={cn(
              "flex h-9 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-medium transition-colors",
              onlineOnly
                ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            <Filter className="size-3.5" />
            <span>{onlineOnly ? "Online Merchants Only" : "Show All Merchants"}</span>
          </button>
        </div>
      </section>

      {/* Offers List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
          <span>
            Showing <strong className="text-foreground">{filteredOffers.length}</strong>{" "}
            {side === "buy" ? "sellers" : "buyers"} for{" "}
            <strong className="text-foreground">{activeAssetInfo.name}</strong>
          </span>
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-1 text-emerald-600 hover:underline dark:text-emerald-400"
          >
            <span>How P2P Escrow Works</span>
            <ArrowRight className="size-3" />
          </Link>
        </div>

        {filteredOffers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <p className="text-sm font-medium">No matching offers found</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try clearing the ETB amount filter or selecting All Payment Methods.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOffers.map((offer) => (
              <div
                key={offer.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-card p-4 transition-colors hover:border-emerald-500/40 sm:p-5 lg:flex-row lg:items-center"
              >
                {/* Merchant Info */}
                <div className="min-w-[220px] space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="relative flex size-8 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {offer.merchantName.slice(0, 2).toUpperCase()}
                      <span
                        className={cn(
                          "absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-card",
                          offer.isOnline ? "bg-emerald-500" : "bg-slate-400",
                        )}
                      />
                    </div>
                    <span className="text-sm font-semibold">{offer.merchantName}</span>
                    {offer.verifiedMerchant && (
                      <BadgeCheck
                        aria-label="Verified Merchant"
                        className="size-4 text-emerald-500"
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    <span>{offer.tradesCount} trades</span>
                    <span>·</span>
                    <span className="text-foreground">{offer.completionRate}% completion</span>
                    <span>·</span>
                    <span>~{offer.avgReleaseMinutes} min release</span>
                  </div>
                </div>

                {/* Price */}
                <div className="space-y-0.5">
                  <p className="text-[11px] text-muted-foreground">Price</p>
                  <p className="text-lg font-semibold tabular-nums">
                    {formatEtb(offer.priceEtb)}{" "}
                    <span className="text-xs font-normal text-muted-foreground">ETB</span>
                  </p>
                </div>

                {/* Limits & Available */}
                <div className="space-y-1 text-xs">
                  <p className="text-muted-foreground">
                    Available:{" "}
                    <span className="font-medium text-foreground tabular-nums">
                      {offer.availableAmount} {offer.asset}
                    </span>
                  </p>
                  <p className="text-muted-foreground">
                    Limits:{" "}
                    <span className="font-medium text-foreground tabular-nums">
                      {formatEtb(offer.minEtb)} – {formatEtb(offer.maxEtb)} ETB
                    </span>
                  </p>
                </div>

                {/* Payment Methods */}
                <div className="flex flex-wrap gap-1.5 lg:max-w-[200px]">
                  {offer.paymentMethods.map((method) => (
                    <span
                      key={method}
                      className="rounded-lg border border-border/80 bg-muted/60 px-2.5 py-1 text-[11px] font-medium"
                    >
                      {method}
                    </span>
                  ))}
                </div>

                {/* Action */}
                <div className="flex shrink-0 items-center">
                  <Button
                    type="button"
                    onClick={() => openTradeModal(offer)}
                    className={cn(
                      "h-10 w-full rounded-xl px-5 text-xs font-semibold text-white lg:w-auto",
                      side === "buy"
                        ? "bg-emerald-600 hover:bg-emerald-500"
                        : "bg-rose-600 hover:bg-rose-500",
                    )}
                  >
                    {side === "buy" ? `Buy ${offer.asset}` : `Sell ${offer.asset}`}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Escrow Order Modal */}
      <AnimatePresence>
        {selectedOffer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-4">
                <div>
                  <h2 className="text-base font-semibold">
                    {selectedOffer.side === "buy" ? "Buy" : "Sell"} {selectedOffer.asset} with{" "}
                    {selectedOffer.merchantName}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Rate: {formatEtb(selectedOffer.priceEtb)} ETB / {selectedOffer.asset} ·{" "}
                    Escrow Protected
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOffer(null)}
                  aria-label="Close trade modal"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmOrder} className="mt-4 space-y-4">
                <div className="rounded-2xl border border-border/70 bg-muted/40 p-3.5 text-xs leading-relaxed text-muted-foreground">
                  <strong className="text-foreground">Merchant Terms:</strong>{" "}
                  {selectedOffer.terms}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="trade-etb" className="text-xs font-medium">
                      Amount in ETB
                    </Label>
                    <span className="text-[11px] text-muted-foreground">
                      {formatEtb(selectedOffer.minEtb)} – {formatEtb(selectedOffer.maxEtb)} ETB
                    </span>
                  </div>
                  <Input
                    id="trade-etb"
                    type="number"
                    min={selectedOffer.minEtb}
                    max={selectedOffer.maxEtb}
                    value={tradeEtb}
                    onChange={(e) => setTradeEtb(e.target.value)}
                    className="h-11 rounded-xl text-sm tabular-nums"
                    required
                  />
                  <div className="flex gap-2">
                    {[
                      { label: "Min", val: selectedOffer.minEtb },
                      {
                        label: "Mid",
                        val: Math.round((selectedOffer.minEtb + selectedOffer.maxEtb) / 2),
                      },
                      { label: "Max", val: selectedOffer.maxEtb },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setTradeEtb(String(preset.val))}
                        className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="trade-method" className="text-xs font-medium">
                    Payment Method
                  </Label>
                  <select
                    id="trade-method"
                    value={selectedMethod}
                    onChange={(e) => setSelectedMethod(e.target.value as PaymentMethod)}
                    className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring"
                  >
                    {selectedOffer.paymentMethods.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
                  <span className="text-muted-foreground">
                    You {selectedOffer.side === "buy" ? "receive" : "sell"}
                  </span>
                  <span className="text-base font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                    {estimatedAsset} {selectedOffer.asset}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedOffer(null)}
                    className="h-11 flex-1 rounded-xl text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className={cn(
                      "h-11 flex-1 rounded-xl text-xs font-semibold text-white",
                      selectedOffer.side === "buy"
                        ? "bg-emerald-600 hover:bg-emerald-500"
                        : "bg-rose-600 hover:bg-rose-500",
                    )}
                  >
                    <Lock className="size-3.5" />
                    <span>
                      {user ? "Lock Escrow & Place Order" : "Sign In to Trade"}
                    </span>
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
