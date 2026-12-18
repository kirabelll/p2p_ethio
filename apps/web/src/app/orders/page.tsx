"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { updateOrderStatus, useMarket, type OrderStatus } from "@/lib/market";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<OrderStatus, string> = {
  "Awaiting Payment": "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  "Payment Sent": "border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  Released: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  Cancelled: "border-destructive/30 bg-destructive/10 text-destructive",
};

export default function OrdersPage() {
  const { orders } = useMarket();

  const handleStatusChange = (orderId: string, nextStatus: OrderStatus) => {
    updateOrderStatus(orderId, nextStatus);
    toast.success(`Order ${orderId} updated to ${nextStatus}`);
  };

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My P2P Orders &amp; Escrow</h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Track active escrow locks, confirm local ETB payments, and review completed trades.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex h-9 items-center gap-2 rounded-xl border border-border px-3.5 text-xs font-medium hover:bg-muted"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Market</span>
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm font-medium">No P2P orders yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Browse the marketplace to place your first escrow-protected order.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex h-9 items-center rounded-xl bg-emerald-600 px-4 text-xs font-medium text-white hover:bg-emerald-500"
          >
            Explore P2P Market
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-card p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold">{order.id}</span>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                      STATUS_STYLE[order.status],
                    )}
                  >
                    {order.status}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{order.createdAt}</span>
                </div>
                <p className="text-sm font-medium">
                  {order.side === "buy" ? "Buy" : "Sell"} {order.amountAsset} {order.asset} ·{" "}
                  <span className="text-muted-foreground">with {order.merchantName}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Total:{" "}
                  <strong className="text-foreground">
                    {order.amountEtb.toLocaleString()} ETB
                  </strong>{" "}
                  via {order.paymentMethod} (Rate: {order.priceEtb.toLocaleString()} ETB)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {order.status === "Awaiting Payment" && (
                  <>
                    <Button
                      size="sm"
                      onClick={() => handleStatusChange(order.id, "Payment Sent")}
                      className="h-9 rounded-xl bg-emerald-600 px-3.5 text-xs text-white hover:bg-emerald-500"
                    >
                      <Clock className="size-3.5" />
                      <span>Mark Payment Sent</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatusChange(order.id, "Cancelled")}
                      className="h-9 rounded-xl px-3 text-xs"
                    >
                      <XCircle className="size-3.5" />
                      <span>Cancel</span>
                    </Button>
                  </>
                )}

                {order.status === "Payment Sent" && (
                  <Button
                    size="sm"
                    onClick={() => handleStatusChange(order.id, "Released")}
                    className="h-9 rounded-xl bg-emerald-600 px-3.5 text-xs text-white hover:bg-emerald-500"
                  >
                    <ShieldCheck className="size-3.5" />
                    <span>Confirm Escrow Release</span>
                  </Button>
                )}

                {order.status === "Released" && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-4" />
                    <span>Settled in Wallet</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
