import { NextRequest, NextResponse } from "next/server";
import { RoastRequest, RoastResponse } from "@/types";

export async function POST(req: NextRequest) {
  const body: RoastRequest = await req.json();

  if (!body.resumeText?.trim()) {
    return NextResponse.json({ error: "Resume text is required" }, { status: 400 });
  }

  // TODO: integrate AI model for roasting
  const response: RoastResponse = {
    roast: "Your resume is so generic it could belong to anyone. And that's not a compliment.",
    score: 3,
  };

  return NextResponse.json(response);
}
