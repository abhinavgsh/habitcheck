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

    // 1. Resolve App ID (direct ID/URL or search Play Store in India)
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

    // 2. Fetch App Metadata + Stratified Reviews (3-star, 1-star, 5-star) in parallel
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

    // 3. Run Consumer VC Diligence Analysis via Gemini 2.5 Flash
    const systemPrompt = `You are a sharp Consumer Venture Capital investor in Bengaluru evaluating Indian consumer apps.
Your job is to diagnose "Real Habit vs. Fake Retention" from raw Google Play Store reviews.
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
}`;

    const userPrompt = `App Name: ${appMeta.title}
Developer: ${appMeta.developer}
Category: ${appMeta.genre}
Installs: ${appMeta.installs}
Rating: ${appMeta.scoreText} (${appMeta.ratings} ratings)

Analyze the following stratified reviews and generate the Consumer Diligence Tear-Sheet JSON:

${combinedReviews}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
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

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return NextResponse.json({ error: `LLM Error: ${errText}` }, { status: 500 });
    }

    const geminiData = await geminiRes.json();
    const rawJson = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawJson) {
      return NextResponse.json({ error: "Model returned an empty response." }, { status: 500 });
    }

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
