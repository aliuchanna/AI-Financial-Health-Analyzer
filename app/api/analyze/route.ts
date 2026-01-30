import OpenAI from "openai";

export const runtime = "nodejs";

type Payload = {
  income: number;
  expenses: Record<string, number>;
  debts: { name: string; balance: number; apr: number; minPayment: number }[];
  metrics: {
    totalExpenses: number;
    totalDebtPayments: number;
    dti: number;
    cashflow: number;
    savingsRate: number;
    weightedApr: number;
    score: number;
  };
};

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return new Response(
      "Missing OPENAI_API_KEY. Put it in .env.local and restart the server.",
      { status: 500 }
    );
  }

  const body = (await req.json()) as Payload;

  const system = `You are a careful personal-finance coach.
Be practical and non-judgmental.
Do not give legal or tax advice.
Use the user's numbers.
Return ONLY valid JSON with keys:
summary (string), topRisks (string[]), nextActions (string[]).`;

  const completion = await client.chat.completions.create({
    model: "gpt-4.1-mini",
    temperature: 0.4,
    messages: [
      { role: "system", content: system },
      { role: "user", content: JSON.stringify(body) },
    ],
    response_format: { type: "json_object" },
  });

  const content = completion.choices[0]?.message?.content ?? "{}";

  return new Response(content, {
    headers: { "Content-Type": "application/json" },
  });
}
