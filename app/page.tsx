"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Debt = {
  name: string;
  balance: string;
  apr: string; // %
  minPayment: string;
};

type AIResult = {
  summary: string;
  topRisks: string[];
  nextActions: string[];
};

function toNum(v: string): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function money(n: number) {
  const sign = n < 0 ? "-" : "";
  const abs = Math.abs(n);
  return `${sign}$${abs.toFixed(2)}`;
}

export default function Home() {
  // Income
  const [monthlyIncome, setMonthlyIncome] = useState("");

  // Expenses
  const [rent, setRent] = useState("");
  const [groceries, setGroceries] = useState("");
  const [transport, setTransport] = useState("");
  const [utilities, setUtilities] = useState("");
  const [other, setOther] = useState("");

  // Debts
  const [debts, setDebts] = useState<Debt[]>([
    { name: "Credit Card", balance: "", apr: "", minPayment: "" },
  ]);

  // AI
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AIResult | null>(null);

  const totals = useMemo(() => {
    const income = toNum(monthlyIncome);

    const totalExpenses =
      toNum(rent) + toNum(groceries) + toNum(transport) + toNum(utilities) + toNum(other);

    const totalDebtPayments = debts.reduce((sum, d) => sum + toNum(d.minPayment), 0);

    const dti = income > 0 ? totalDebtPayments / income : 0;
    const cashflow = income - totalExpenses - totalDebtPayments;
    const savingsRate = income > 0 ? cashflow / income : 0;

    const totalBalance = debts.reduce((s, d) => s + toNum(d.balance), 0);
    const weightedApr =
      totalBalance > 0
        ? debts.reduce((s, d) => s + toNum(d.balance) * toNum(d.apr), 0) / totalBalance
        : 0;

    return {
      income,
      totalExpenses,
      totalDebtPayments,
      dti,
      cashflow,
      savingsRate,
      totalBalance,
      weightedApr,
    };
  }, [monthlyIncome, rent, groceries, transport, utilities, other, debts]);

  const score = useMemo(() => {
    // Explainable score out of 100:
    // Cashflow (0 or 35), Savings rate (0..25), DTI (0..25), APR burden (0..15)
    const cashflowScore = totals.cashflow >= 0 ? 35 : 0;

    const sr = totals.savingsRate; // cap at 20%+
    const savingsScore = clamp((sr / 0.2) * 25, 0, 25);

    // DTI: 0% -> 25, 50%+ -> 0
    const dtiScore = clamp((1 - totals.dti / 0.5) * 25, 0, 25);

    // APR: 0% -> 15, 25%+ -> 0
    const aprScore = clamp((1 - totals.weightedApr / 25) * 15, 0, 15);

    return Math.round(cashflowScore + savingsScore + dtiScore + aprScore);
  }, [totals]);

  const scoreLabel =
    score >= 80 ? "Strong" : score >= 60 ? "Stable" : score >= 40 ? "Caution" : "High Risk";

  const recommendations = useMemo(() => {
    const recs: string[] = [];

    if (totals.income <= 0) {
      recs.push("Enter a monthly income to compute accurate ratios.");
      return recs;
    }

    if (totals.cashflow < 0) {
      recs.push("Negative cashflow — cut top expenses or increase income to stop relying on debt.");
    } else {
      recs.push("Positive cashflow — allocate it intentionally (emergency fund → debt → investing).");
    }

    if (totals.dti >= 0.35) {
      recs.push("High DTI — prioritize high-interest debt to reduce monthly obligations.");
    } else {
      recs.push("Debt payments look manageable relative to income.");
    }

    if (totals.weightedApr >= 15) {
      recs.push("High average APR — consider consolidation or an aggressive payoff plan.");
    }

    if (totals.savingsRate < 0.1 && totals.cashflow > 0) {
      recs.push("Aim for 10–20% savings rate using automatic transfers + trimming non-essentials.");
    }

    if (totals.totalBalance > 0 && totals.cashflow > 0) {
      recs.push("Avalanche method: minimums on all, extra cash to the highest APR first.");
    }

    return recs;
  }, [totals]);

  function addDebt() {
    setDebts((prev) => [
      ...prev,
      { name: `Debt ${prev.length + 1}`, balance: "", apr: "", minPayment: "" },
    ]);
  }

  function removeDebt(index: number) {
    setDebts((prev) => prev.filter((_, i) => i !== index));
  }

  async function runAIAnalysis() {
    setAiError(null);
    setAiResult(null);
    setAiLoading(true);

    try {
      const payload = {
        income: totals.income,
        expenses: {
          rent: toNum(rent),
          groceries: toNum(groceries),
          transport: toNum(transport),
          utilities: toNum(utilities),
          other: toNum(other),
        },
        debts: debts.map((d) => ({
          name: d.name,
          balance: toNum(d.balance),
          apr: toNum(d.apr),
          minPayment: toNum(d.minPayment),
        })),
        metrics: {
          totalExpenses: totals.totalExpenses,
          totalDebtPayments: totals.totalDebtPayments,
          dti: totals.dti,
          cashflow: totals.cashflow,
          savingsRate: totals.savingsRate,
          weightedApr: totals.weightedApr,
          score,
        },
      };

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        const msg =
          data?.error?.message ||
          data?.message ||
          "AI request failed (check API key, credits, or rate limits).";
        throw new Error(msg);
      }

      setAiResult(data as AIResult);
    } catch (e: any) {
      setAiError(e?.message ?? "Something went wrong.");
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-5xl px-4 py-10">
        {/* Top Nav */}
        <header className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold">AI Financial Health Analyzer</h1>
            <p className="mt-2 text-slate-300">
              Compute cashflow + ratios, get clear recommendations, and optionally request an AI summary.
            </p>
          </div>

          <nav className="flex gap-3 text-sm">
            <Link className="rounded-lg bg-slate-900 px-3 py-2 ring-1 ring-slate-800 hover:bg-slate-800" href="/about">
              About
            </Link>
            <Link className="rounded-lg bg-slate-900 px-3 py-2 ring-1 ring-slate-800 hover:bg-slate-800" href="/contact">
              Contact
            </Link>
          </nav>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Inputs */}
          <section className="rounded-2xl bg-slate-900/50 p-6 shadow ring-1 ring-slate-800">
            <h2 className="text-xl font-semibold">Inputs</h2>

            <div className="mt-4 grid gap-4">
              <div>
                <label className="text-sm text-slate-300">Monthly Income</label>
                <input
                  className="mt-1 w-full rounded-lg bg-slate-950 px-3 py-2 outline-none ring-1 ring-slate-800 focus:ring-slate-600"
                  type="number"
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(e.target.value)}
                  placeholder="e.g., 4200"
                />
              </div>

              <div className="grid gap-3 rounded-xl bg-slate-950/50 p-4 ring-1 ring-slate-800">
                <h3 className="font-medium">Monthly Expenses</h3>
                <ExpenseRow label="Rent / Mortgage" value={rent} onChange={setRent} />
                <ExpenseRow label="Groceries" value={groceries} onChange={setGroceries} />
                <ExpenseRow label="Transport" value={transport} onChange={setTransport} />
                <ExpenseRow label="Utilities" value={utilities} onChange={setUtilities} />
                <ExpenseRow label="Other" value={other} onChange={setOther} />
              </div>

              <div className="rounded-xl bg-slate-950/50 p-4 ring-1 ring-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">Debts</h3>
                  <button
                    type="button"
                    onClick={addDebt}
                    className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700"
                  >
                    + Add debt
                  </button>
                </div>

                <div className="mt-3 grid gap-3">
                  {debts.map((d, i) => (
                    <div key={i} className="rounded-xl bg-slate-950 p-3 ring-1 ring-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <input
                          className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm outline-none ring-1 ring-slate-800 focus:ring-slate-600"
                          value={d.name}
                          onChange={(e) => {
                            const v = e.target.value;
                            setDebts((prev) => prev.map((x, idx) => (idx === i ? { ...x, name: v } : x)));
                          }}
                          placeholder="Debt name"
                        />
                        {debts.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeDebt(i)}
                            className="rounded-lg bg-red-600/20 px-3 py-2 text-sm text-red-200 ring-1 ring-red-600/30 hover:bg-red-600/30"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <SmallNumInput
                          label="Balance"
                          value={d.balance}
                          onChange={(v) => setDebts((prev) => prev.map((x, idx) => (idx === i ? { ...x, balance: v } : x)))}
                          placeholder="e.g., 5000"
                        />
                        <SmallNumInput
                          label="APR (%)"
                          value={d.apr}
                          onChange={(v) => setDebts((prev) => prev.map((x, idx) => (idx === i ? { ...x, apr: v } : x)))}
                          placeholder="e.g., 19.99"
                        />
                        <SmallNumInput
                          label="Min Pay"
                          value={d.minPayment}
                          onChange={(v) => setDebts((prev) => prev.map((x, idx) => (idx === i ? { ...x, minPayment: v } : x)))}
                          placeholder="e.g., 150"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Results */}
          <section className="rounded-2xl bg-slate-900/50 p-6 shadow ring-1 ring-slate-800">
            <h2 className="text-xl font-semibold">Results</h2>

            <div className="mt-4 grid gap-4">
              <div className="rounded-xl bg-slate-950/50 p-4 ring-1 ring-slate-800">
                <div className="flex items-center justify-between">
                  <p className="text-slate-300">Financial Health Score</p>
                  <span className="rounded-full bg-slate-800 px-3 py-1 text-sm">{scoreLabel}</span>
                </div>
                <p className="mt-2 text-4xl font-bold">{score}/100</p>
                <p className="mt-2 text-sm text-slate-300">
                  Based on cashflow, savings rate, debt-to-income, and interest burden.
                </p>
              </div>

              <MetricCard label="Total Monthly Expenses" value={money(totals.totalExpenses)} />
              <MetricCard label="Total Monthly Debt Payments" value={money(totals.totalDebtPayments)} />
              <MetricCard
                label="Monthly Cashflow"
                value={money(totals.cashflow)}
                highlight={totals.cashflow < 0 ? "bad" : "good"}
              />
              <MetricCard label="Debt-to-Income (DTI)" value={`${(totals.dti * 100).toFixed(1)}%`} />
              <MetricCard label="Savings Rate" value={`${(totals.savingsRate * 100).toFixed(1)}%`} />
              <MetricCard label="Avg Interest (Weighted APR)" value={`${totals.weightedApr.toFixed(2)}%`} />

              <div className="rounded-xl bg-slate-950/50 p-4 ring-1 ring-slate-800">
                <h3 className="font-medium">Recommendations</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300">
                  {recommendations.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-slate-950/50 p-4 ring-1 ring-slate-800">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-medium">AI Summary (optional)</h3>
                  <button
                    type="button"
                    onClick={runAIAnalysis}
                    disabled={aiLoading}
                    className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium hover:bg-indigo-500 disabled:opacity-50"
                  >
                    {aiLoading ? "Analyzing..." : "Analyze with AI"}
                  </button>
                </div>

                {aiError && <p className="mt-2 text-sm text-red-300">{aiError}</p>}

                {!aiError && !aiResult && (
                  <p className="mt-2 text-sm text-slate-300">
                    Click “Analyze with AI” to get a short coaching-style summary.
                  </p>
                )}

                {aiResult && (
                  <div className="mt-3 space-y-3 text-sm text-slate-300">
                    <p>{aiResult.summary}</p>

                    <div>
                      <p className="font-medium text-slate-200">Top risks</p>
                      <ul className="list-disc pl-5">
                        {aiResult.topRisks.map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="font-medium text-slate-200">Next actions</p>
                      <ul className="list-disc pl-5">
                        {aiResult.nextActions.map((x, i) => (
                          <li key={i}>{x}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        <footer className="mt-10 text-xs text-slate-500">
          Built by Ali • CS + Finance • Next.js + Tailwind • AI via server API route
        </footer>
      </div>
    </main>
  );
}

function ExpenseRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 items-center gap-3">
      <p className="text-sm text-slate-300">{label}</p>
      <input
        className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm outline-none ring-1 ring-slate-800 focus:ring-slate-600"
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0"
      />
    </div>
  );
}

function SmallNumInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <input
        className="mt-1 w-full rounded-lg bg-slate-900 px-3 py-2 text-sm outline-none ring-1 ring-slate-800 focus:ring-slate-600"
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "0"}
      />
    </div>
  );
}

function MetricCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: "good" | "bad";
}) {
  const color =
    highlight === "good" ? "text-emerald-200" : highlight === "bad" ? "text-red-200" : "text-slate-100";

  return (
    <div className="rounded-xl bg-slate-950/50 p-4 ring-1 ring-slate-800">
      <p className="text-sm text-slate-300">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}