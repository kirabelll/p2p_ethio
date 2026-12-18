"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { logout, useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { ModeToggle } from "./mode-toggle";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isHydrated } = useAuth();

  const handleLogout = () => {
    logout();
    toast.success("Signed out");
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-12 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950">
              <ShieldCheck className="size-4" />
            </span>
            <span className="text-sm">P2P Ethio</span>
          </Link>

          <nav className="hidden items-center gap-4 text-xs font-medium md:flex">
            {[
              { href: "/" as const, label: "P2P Market" },
              { href: "/orders" as const, label: "Orders" },
              { href: "/wallet" as const, label: "Wallet" },
              { href: "/merchants" as const, label: "Post Ad" },
              { href: "/how-it-works" as const, label: "How It Works" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "transition-colors hover:text-foreground",
                  pathname === item.href ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {isHydrated && user ? (
            <>
              <div className="hidden items-center gap-1.5 rounded-full border border-border/80 bg-muted/50 px-3 py-1 text-xs text-foreground sm:flex">
                <User className="size-3.5 text-emerald-500" />
                <span className="max-w-[180px] truncate">{user.email}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="rounded-lg text-xs"
              >
                <LogOut className="size-3.5" />
                <span>Sign Out</span>
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-muted",
                  pathname === "/login" ? "text-foreground" : "text-muted-foreground",
                )}
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
              >
                Get Started
              </Link>
            </>
          )}
          <ModeToggle />
        </div>
      </div>
    </header>
  );
}
