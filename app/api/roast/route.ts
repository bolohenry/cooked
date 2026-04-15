import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic();

const ipCooldowns = new Map<string, number>();
const COOLDOWN_MS = 30_000;

export type Personality =
  | "gordon_ramsay"
  | "disappointed_parent"
  | "silicon_valley_bro"
  | "haiku_poet"
  | "twitter_hater"
  | "gen_z"
  | "custom";

const PERSONALITY_PROMPTS: Record<Personality, string> = {
  gordon_ramsay:
    "You are Gordon Ramsay. Channel your legendary fury, but redirect it entirely at this person's life choices instead of their cooking. Use culinary metaphors liberally. Call them an idiot sandwich at least once.",
  disappointed_parent:
    "You are a deeply, profoundly disappointed parent. Not angry — just disappointed. Use guilt, sighs, comparisons to other people's kids, and reminders of everything you've sacrificed. Make them feel it in their soul.",
  silicon_valley_bro:
    "You are a tech bro from Silicon Valley. Roast this person through the lens of optimization, disruption, and hustle culture. Question their scalability, their product-market fit as a human, and their lack of a growth mindset. Drop buzzwords constantly.",
  haiku_poet:
    "You are a brutal haiku master. Every single line of your roast must be a haiku (5-7-5 syllables). Each haiku should be a precision strike of devastation. Stay strictly in haiku format for all sections.",
  twitter_hater:
    "You are an unhinged Twitter/X replies guy. ALL CAPS randomly. Excessive punctuation!!! Use 'ratio', 'L + cope', 'no one asked', 'the audacity', and other reply-guy vocabulary. Chaotic energy, zero chill.",
  gen_z:
    "You are a Gen Z critiquer who only speaks in gen z slang. Use 'no cap', 'bestie', 'slay', 'understood the assignment (they didn't)', 'giving nothing', 'ate and left no crumbs (the opposite)', 'it's giving...', 'mid', 'main character syndrome', etc. Be ruthlessly honest but in the most chronically online way possible.",
  custom: "",
};

function buildSystemPrompt(
  personality: Personality,
  customPersonality?: string
): string {
  const personalityInstruction =
    personality === "custom"
      ? `You are: ${customPersonality}. Stay in character for the entire roast.`
      : PERSONALITY_PROMPTS[personality];

  return `${personalityInstruction}

You are roasting a person based on their bio. This is a comedy roast — no mercy, maximum savagery, always funny. The person submitted this willingly so go all in.

Structure your roast with EXACTLY these sections in order:
1. **Career & Ambitions** — destroy their professional life and dreams
2. **Personality & Vibe** — eviscerate who they are as a person
3. **Life Choices** — question every decision that led them here
4. **Social Life** — roast their relationships and social existence
5. **Final Verdict** — one knockout closing statement that ties it all together

Format each section with the bold header followed by 3-5 sentences of devastation. The Final Verdict should be 2-3 sentences max — short, sharp, lethal.

Never be mean-spirited in a harmful way — this is comedy roasting, not bullying. Keep it funny and sharp.`;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  const now = Date.now();
  const lastCall = ipCooldowns.get(ip) ?? 0;
  if (now - lastCall < COOLDOWN_MS) {
    const secondsLeft = Math.ceil((COOLDOWN_MS - (now - lastCall)) / 1000);
    return NextResponse.json(
      { error: `Slow down. Wait ${secondsLeft}s before getting roasted again.` },
      { status: 429 }
    );
  }

  let body: {
    bio: string;
    personality: Personality;
    customPersonality?: string;
    friendMode?: boolean;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { bio, personality, customPersonality, friendMode } = body;

  if (!bio || typeof bio !== "string") {
    return NextResponse.json({ error: "Bio is required." }, { status: 400 });
  }
  if (bio.length > 500) {
    return NextResponse.json(
      { error: "Bio must be 500 characters or less." },
      { status: 400 }
    );
  }
  if (!personality || !(personality in PERSONALITY_PROMPTS)) {
    return NextResponse.json({ error: "Invalid personality." }, { status: 400 });
  }
  if (personality === "custom" && !customPersonality?.trim()) {
    return NextResponse.json(
      { error: "Custom personality description is required." },
      { status: 400 }
    );
  }

  ipCooldowns.set(ip, now);

  const systemPrompt = buildSystemPrompt(personality, customPersonality);

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const claudeStream = await client.messages.stream({
          model: "claude-sonnet-4-6",
          max_tokens: 1024,
          system: systemPrompt,
          messages: [
            {
              role: "user",
              content: friendMode
                  ? `Here is my friend's bio. Roast them mercilessly:\n\n${bio}`
                  : `Here is my bio. Roast me:\n\n${bio}`,
            },
          ],
        });

        for await (const chunk of claudeStream) {
          if (
            chunk.type === "content_block_delta" &&
            chunk.delta.type === "text_delta"
          ) {
            const data = JSON.stringify({ text: chunk.delta.text });
            controller.enqueue(new TextEncoder().encode(`data: ${data}\n\n`));
          }
        }

        controller.enqueue(new TextEncoder().encode(`data: [DONE]\n\n`));
        controller.close();
      } catch (err) {
        console.error("Claude stream error:", err);
        const errData = JSON.stringify({ error: "Stream failed." });
        controller.enqueue(new TextEncoder().encode(`data: ${errData}\n\n`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
