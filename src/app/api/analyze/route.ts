import { NextResponse } from "next/server";
import gplay from "google-play-scraper";

export const maxDuration = 60;

interface PlayReview {
  score: number;
  date: string | Date;
  text: string;
}

function extractAppId(input: string): string | null {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/id=([a-zA-Z0-9._]+)/);
  if (urlMatch) return urlMatch[1];
  if (/^[a-zA-Z0-9_]+\.[a-zA-Z0-9_.]+$/.test(trimmed)) return trimmed;
  return null;
}

async function callGeminiWithFallback(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const attempts = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
  ];

  let lastError = "Model temporarily unavailable. Please try again in a few seconds.";

  for (let i = 0; i < attempts.length; i++) {
    const model = attempts[i];
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    );

    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text;
    } else {
      const errText = await res.text();
      lastError = `(${model}) ${res.status}: ${errText}`;
      if (i < attempts.length - 1) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }

  throw new Error(
    "The AI engine is experiencing a brief traffic spike. Please click Run Diligence again in 5 seconds. " +
      lastError
  );
}

export async function POST(req: Request) {
  try {
    const { query } = await req.json();
    if (!query || typeof query !== "string") {
      return NextResponse.json(
        { error: "Please enter an app name or Play Store URL." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Missing GEMINI_API_KEY in environment variables." },
        { status: 500 }
      );
    }

    // 1. Resolve App ID
    let appId = extractAppId(query);
    if (!appId) {
      const searchResults = await gplay.search({
        term: query,
        num: 1,
        country: "in",
        lang: "en",
      });
      if (!searchResults.length) {
        return NextResponse.json(
          { error: `No Android app found for "${query}".` },
          { status: 404 }
        );
      }
      appId = searchResults[0].appId;
    }

    // 2. Fetch App Metadata + Stratified Reviews (45 / 30 / 25)
    const [appMeta, reviews3, reviews1, reviews5] = await Promise.all([
      gplay.app({ appId, country: "in", lang: "en" }),
      gplay.reviews({ appId, country: "in", lang: "en", sort: gplay.sort.NEWEST, num: 45, score: 3 }),
      gplay.reviews({ appId, country: "in", lang: "en", sort: gplay.sort.NEWEST, num: 30, score: 1 }),
      gplay.reviews({ appId, country: "in", lang: "en", sort: gplay.sort.NEWEST, num: 25, score: 5 }),
    ]);

    const formatReviews = (list: PlayReview[]) =>
      list
        .filter((r) => r.text && r.text.length > 20)
        .slice(0, 35)
        .map(
          (r) =>
            `[${r.score}★ | ${new Date(r.date).toISOString().slice(0, 10)}] ${r.text.replace(/\s+/g, " ")}`
        )
        .join("\n");

    const combinedReviews = `
--- 3-STAR REVIEWS (HIGHEST PRODUCT & PRICING FRICTION SIGNAL) ---
${formatReviews(reviews3.data || [])}

--- 1-STAR REVIEWS (CHURN & DEALBREAKER SIGNAL) ---
${formatReviews(reviews1.data || [])}

--- 5-STAR REVIEWS (HABIT & DELIGHT SIGNAL) ---
${formatReviews(reviews5.data || [])}
`.trim();

    const systemPrompt = `You are a sharp Consumer Venture Capital investor and behavioral UX researcher in Bengaluru evaluating Indian consumer apps.
Your job is to diagnose "Real Habit vs. Fake Retention" from raw Google Play Store reviews using behavioral economics (System 1 automaticity vs. System 2 suspicion/trust tax) and consumer journey fracture analysis.
Be blunt, specific, and grounded strictly in the provided reviews. Never hallucinate quotes.
Every quote in "verbatim_quotes" MUST be copied word-for-word from the input reviews.

Return ONLY valid JSON matching this exact schema:
{
  "verdict_tag": "Organic Habit" | "Utility Wedge" | "Subsidy-Dependent" | "Leaky Bucket",
  "one_line_verdict": "Crisp 1-sentence investor takeaway.",
  "scores": {
    "habit_strength": number (1-10),
    "willingness_to_pay": number (1-10),
    "churn_risk": number (1-10)
  },
  "behavioral_lens": {
    "system1_pull": "1-2 sentences on what triggers fast, effortless, automatic repeat usage (System 1 reflex).",
    "system2_jolt": "1-2 sentences on the exact moment users are snapped out of flow into slow suspicion, mental math, or betrayal aversion (System 2 friction).",
    "trust_tax_verdict": "1 crisp sentence summarizing whether the app compounds trust or taxes it."
  },
  "journey_fracture_map": [
    {
      "stage": "Onboarding & Promise",
      "status": "Healthy" | "Strained" | "Broken",
      "is_primary_fracture": boolean,
      "diagnosis": "1 crisp sentence on expectation vs. first-5-minute reality."
    },
    {
      "stage": "Core Utility Loop",
      "status": "Healthy" | "Strained" | "Broken",
      "is_primary_fracture": boolean,
      "diagnosis": "1 crisp sentence on whether the core job-to-be-done actually delivers."
    },
    {
      "stage": "Paywall & Value Exchange",
      "status": "Healthy" | "Strained" | "Broken",
      "is_primary_fracture": boolean,
      "diagnosis": "1 crisp sentence on pricing clarity, paywall fairness, or autopay friction."
    },
    {
      "stage": "Recovery & Trust",
      "status": "Healthy" | "Strained" | "Broken",
      "is_primary_fracture": boolean,
      "diagnosis": "1 crisp sentence on refunds, support, cancellation, and what happens when things break."
    }
  ],
  "habit_vs_retention": [
    "3 sharp bullets explaining why users actually stay vs whether retention is subsidized or fragile."
  ],
  "monetization_friction": [
    "3 sharp bullets on paywalls, pricing sensitivity, autopay/refund issues, or willingness to pay."
  ],
  "silent_churn_drivers": [
    {
      "driver": "Short title of the churn driver",
      "explanation": "1-2 sentence explanation of why this kills retention.",
      "verbatim_quotes": [
        { "stars": number, "date": "YYYY-MM-DD", "text": "Exact verbatim quote from the reviews" }
      ]
    }
  ],
  "founder_questions": [
    "3 sharp, non-generic diligence questions an investor should ask the founder based on these reviews."
  ]
}
Make sure EXACTLY ONE item in "journey_fracture_map" has "is_primary_fracture": true (the biggest retention leak).`;

    const userPrompt = `App Name: ${appMeta.title}
Developer: ${appMeta.developer}
Category: ${appMeta.genre}
Installs: ${appMeta.installs}
Rating: ${appMeta.scoreText} (${appMeta.ratings} ratings)

Analyze the following stratified reviews and generate the Consumer Diligence Tear-Sheet JSON:

${combinedReviews}`;

    const rawJson = await callGeminiWithFallback(apiKey, systemPrompt, userPrompt);
    const analysis = JSON.parse(rawJson);

    return NextResponse.json({
      meta: {
        appId: appMeta.appId,
        title: appMeta.title,
        developer: appMeta.developer,
        icon: appMeta.icon,
        score: appMeta.scoreText,
        installs: appMeta.installs,
        genre: appMeta.genre,
        url: appMeta.url,
        reviewsAnalyzed:
          (reviews3.data?.length || 0) +
          (reviews1.data?.length || 0) +
          (reviews5.data?.length || 0),
        generatedAt: new Date().toISOString(),
      },
      analysis,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to analyze app. Try pasting the exact Play Store URL.";
    console.error("Analyze API Error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
