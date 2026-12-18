import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border/70 bg-card/50">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-emerald-500" />
          <span className="font-medium text-foreground">P2P Ethio</span>
          <span>· Escrow-Protected Peer-to-Peer Exchange</span>
        </div>

        <nav className="flex flex-wrap items-center gap-4">
          <Link href="/" className="hover:text-foreground">
            Market
          </Link>
          <Link href="/orders" className="hover:text-foreground">
            Orders
          </Link>
          <Link href="/wallet" className="hover:text-foreground">
            Wallet
          </Link>
          <Link href="/merchants" className="hover:text-foreground">
            Post Ad
          </Link>
          <Link href="/how-it-works" className="hover:text-foreground">
            How It Works
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            Terms &amp; Escrow
          </Link>
          <Link href="/support" className="hover:text-foreground">
            Support
          </Link>
        </nav>
      </div>
    </footer>
  );
}
