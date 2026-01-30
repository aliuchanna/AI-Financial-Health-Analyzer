"use client";

import { useState } from "react";
import Link from "next/link";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim();
    const cleanMsg = message.trim();

    if (!cleanEmail || !cleanMsg) {
      setError("Please enter your email and a message.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: cleanEmail,
          message: cleanMsg,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Failed to send message.");
      }

      setSuccess("✅ Message sent! I’ll get back to you soon.");
      setName("");
      setEmail("");
      setMessage("");
    } catch (err: any) {
      setError(err?.message ?? "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-3xl px-4 py-10">
        
        {/* Navigation */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="rounded-lg bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"
          >
            ← Back to Home
          </Link>

          <Link
            href="/about"
            className="rounded-lg bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"
          >
            About
          </Link>
        </div>

        {/* Header */}
        <h1 className="text-3xl font-bold">Contact</h1>
        <p className="mt-2 text-slate-300">
          Send feedback, questions, or feature requests. Your message is saved
          securely and reviewed directly by me.
        </p>

        {/* Form */}
        <form
          onSubmit={onSubmit}
          className="mt-6 rounded-2xl bg-slate-900/50 p-6 ring-1 ring-slate-800"
        >
          <div className="grid gap-4">
            <div>
              <label className="text-sm text-slate-300">Name (optional)</label>
              <input
                className="mt-1 w-full rounded-lg bg-slate-950 px-3 py-2 outline-none ring-1 ring-slate-800 focus:ring-slate-600"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ali"
              />
            </div>

            <div>
              <label className="text-sm text-slate-300">Email *</label>
              <input
                className="mt-1 w-full rounded-lg bg-slate-950 px-3 py-2 outline-none ring-1 ring-slate-800 focus:ring-slate-600"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                type="email"
                required
              />
            </div>

            <div>
              <label className="text-sm text-slate-300">Message *</label>
              <textarea
                className="mt-1 w-full min-h-[140px] rounded-lg bg-slate-950 px-3 py-2 outline-none ring-1 ring-slate-800 focus:ring-slate-600"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="What should I add or improve?"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-4 py-2 font-medium hover:bg-indigo-500 disabled:opacity-50"
            >
              {loading ? "Sending..." : "Send Message"}
            </button>

            {error && <p className="text-sm text-red-300">{error}</p>}
            {success && <p className="text-sm text-emerald-300">{success}</p>}
          </div>
        </form>
      </div>
    </main>
  );
}