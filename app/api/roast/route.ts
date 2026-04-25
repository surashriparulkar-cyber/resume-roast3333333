import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { RoastResponse } from "@/types";
import { createSupabaseClient } from "@/lib/supabase";

const SYSTEM_PROMPT = `You are a brutal but constructive resume critic. Analyze the resume and return ONLY a valid JSON object with this exact structure — no markdown, no extra text:

{
  "roast": "A savage but funny opening roast (1-2 sentences, make them laugh)",
  "score": {
    "overall": <integer 1-10, average of the five breakdown scores>,
    "breakdown": {
      "clarity": <integer 1-10>,
      "impact": <integer 1-10>,
      "formatting": <integer 1-10>,
      "keywords": <integer 1-10>,
      "ats": <integer 1-10>
    }
  },
  "improvements": [
    {
      "number": 1,
      "title": "<short title for the fix>",
      "before": "<quote the problematic text from the resume>",
      "after": "<your improved version>"
    }
  ],
  "vibe": "<one funny paragraph about what this resume says about them as a person>"
}

Rules:
- All score values must be integers between 1 and 10
- The improvements array must contain exactly 5 items, numbered 1 through 5
- Be savage but fair — every roast needs a redemption arc
- Return only the JSON object, nothing else`;

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Server is missing OpenAI API key configuration." },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  if (!file) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  const client = new OpenAI({ apiKey });

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    let completion: Awaited<ReturnType<typeof client.chat.completions.create>>;
    let resumePreview = `[Image: ${file.name}]`;

    if (file.type === "application/pdf") {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const pdfParse = require("pdf-parse") as (buf: Buffer) => Promise<{ text: string }>;
      const parsed = await pdfParse(buffer);
      const resumeText = parsed.text.trim();

      if (!resumeText) {
        return NextResponse.json(
          { error: "Could not extract text from the PDF. Try uploading an image instead." },
          { status: 422 }
        );
      }

      resumePreview = resumeText.slice(0, 1000);

      completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `Resume to roast:\n\n${resumeText}` },
        ],
        max_tokens: 2048,
      });
    } else {
      const base64 = buffer.toString("base64");
      completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: `data:${file.type};base64,${base64}` },
              },
              { type: "text", text: "This is a resume. Roast it." },
            ],
          },
        ],
        max_tokens: 2048,
      });
    }

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        { error: "No response received from OpenAI." },
        { status: 502 }
      );
    }

    const analysis: RoastResponse = JSON.parse(content);

    if (!analysis.score?.overall) {
      const b = analysis.score.breakdown;
      analysis.score.overall = Math.round(
        (b.clarity + b.impact + b.formatting + b.keywords + b.ats) / 5
      );
    }

    // Save to Supabase (non-blocking — roast is returned regardless)
    const supabase = createSupabaseClient();
    if (supabase) {
      supabase
        .from("roasts")
        .insert({ resume_text: resumePreview, roast_response: analysis })
        .then(() => {});
    }

    return NextResponse.json(analysis);
  } catch (error) {
    if (error instanceof OpenAI.APIError) {
      if (error.status === 401) {
        return NextResponse.json(
          { error: "Invalid OpenAI API key. Check server configuration." },
          { status: 401 }
        );
      }
      if (error.status === 429) {
        return NextResponse.json(
          { error: "OpenAI rate limit reached. Please wait a moment and try again." },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: `OpenAI error: ${error.message}` },
        { status: 502 }
      );
    }

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "Failed to parse the AI response as JSON." },
        { status: 502 }
      );
    }

    console.error("Unexpected error in /api/roast:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
