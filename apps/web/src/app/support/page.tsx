"use client";

import { useState } from "react";
import { LifeBuoy, Send, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const getServerUrl = () =>
  (process.env.NEXT_PUBLIC_SERVER_URL ?? "http://localhost:8000").replace(/\/$/, "");

export default function SupportPage() {
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch(`${getServerUrl()}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, subject, content }),
      });
      if (!response.ok) {
        throw new Error("Please check your email, subject, and message.");
      }
      toast.success("Support ticket submitted! Our escrow desk will respond shortly.");
      setSubject("");
      setContent("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit support request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <LifeBuoy className="size-4" />
          24/7 Escrow &amp; Dispute Desk
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">Help &amp; Dispute Center</h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          Report a disputed P2P order, appeal a KYC check, or contact our support team.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <section className="space-y-3 rounded-2xl border border-border/80 bg-card p-5 md:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <ShieldAlert className="size-4 text-amber-500" />
            <span>Safety Reminders</span>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-muted-foreground">
            <li>• Never release escrow based on screenshots alone—check your bank/Telebirr app.</li>
            <li>• Only accept payments from an account matching the buyer&apos;s verified KYC name.</li>
            <li>• Keep all trade communication inside P2P Ethio order chat.</li>
          </ul>
        </section>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-border/80 bg-card p-6 md:col-span-7"
        >
          <div className="space-y-2">
            <Label htmlFor="support-email" className="text-xs font-medium">
              Your Email
            </Label>
            <Input
              id="support-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-10 rounded-xl text-sm"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="support-subject" className="text-xs font-medium">
              Subject / Order ID
            </Label>
            <Input
              id="support-subject"
              placeholder="e.g. Dispute for ORD-89412"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-10 rounded-xl text-sm"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="support-message" className="text-xs font-medium">
              Message
            </Label>
            <textarea
              id="support-message"
              rows={4}
              placeholder="Describe your issue and include any transaction reference..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-xl border border-input bg-background p-3 text-sm outline-none focus-visible:border-ring"
              required
            />
          </div>
          <Button
            type="submit"
            disabled={submitting}
            className="h-10 rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <Send className="size-3.5" />
            <span>{submitting ? "Sending..." : "Send Support Request"}</span>
          </Button>
        </form>
      </div>
    </main>
  );
}
