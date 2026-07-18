import { logger } from "./logger";

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

// Free vision-capable models on OpenRouter (tried in order)
const VISION_MODELS = [
  "nvidia/nemotron-nano-12b-v2-vl:free",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
];

if (!OPENROUTER_API_KEY) {
  logger.warn("OPENROUTER_API_KEY is not set — captcha solving will fail");
}

interface OpenRouterMessage {
  role: "user" | "assistant" | "system";
  content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
}

interface OpenRouterResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

async function callOpenRouter(
  messages: OpenRouterMessage[],
  modelIndex = 0
): Promise<string> {
  if (!OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY environment variable is not set");
  }

  const model = VISION_MODELS[modelIndex];
  if (!model) {
    throw new Error("All vision models failed");
  }

  const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://zcaptcha.replit.app",
      "X-Title": "zCaptcha Solver",
    },
    body: JSON.stringify({
      model,
      max_tokens: 256,
      messages,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    logger.warn({ model, status: response.status, errText }, "OpenRouter model failed, trying next");
    if (modelIndex + 1 < VISION_MODELS.length) {
      return callOpenRouter(messages, modelIndex + 1);
    }
    throw new Error(`OpenRouter error: ${response.status} ${errText}`);
  }

  const data = (await response.json()) as OpenRouterResponse;
  return data.choices[0]?.message?.content ?? "";
}

function buildCaptchaPrompt(
  type: string,
  hint: string | null | undefined
): string {
  const basePrompt =
    "You are a CAPTCHA solver. Your ONLY job is to read the CAPTCHA and return the answer text — nothing else. No explanation, no punctuation, no quotes. Just the raw answer.";

  const typeInstructions: Record<string, string> = {
    image_text:
      "Read the distorted text in this CAPTCHA image. Return ONLY the characters you see (letters and numbers), exactly as shown. No spaces unless the captcha clearly has spaces.",
    math: "Solve the math expression shown in this CAPTCHA image. Return ONLY the numeric answer.",
    recaptcha:
      "Describe what you see that matches the challenge instruction. If it says select all traffic lights, reply with the positions or confirm 'done'.",
    hcaptcha:
      "Identify the correct item from this CAPTCHA challenge. Return only the answer.",
    audio:
      "Transcribe the spoken characters or words in this audio CAPTCHA. Return only the transcription.",
    auto: "Read this CAPTCHA and return ONLY the answer. If it is text, return the text. If it is math, return the number.",
  };

  const instruction = typeInstructions[type] ?? typeInstructions.auto;
  const hintPart = hint ? ` Additional hint: ${hint}` : "";
  return `${basePrompt}\n\n${instruction}${hintPart}`;
}

export interface SolveOptions {
  imageBase64?: string | null;
  imageUrl?: string | null;
  type: string;
  hint?: string | null;
}

export interface SolveResult {
  solution: string;
  confidence: number;
  solveTimeMs: number;
}

export async function solveCaptcha(opts: SolveOptions): Promise<SolveResult> {
  const { imageBase64, imageUrl, type, hint } = opts;
  const start = Date.now();

  if (!imageBase64 && !imageUrl) {
    throw new Error("Either imageBase64 or imageUrl must be provided");
  }

  // Build the image content part
  let imageContent: { type: string; image_url: { url: string } };
  if (imageBase64) {
    // Ensure it has data URI prefix
    const dataUri = imageBase64.startsWith("data:")
      ? imageBase64
      : `data:image/png;base64,${imageBase64}`;
    imageContent = { type: "image_url", image_url: { url: dataUri } };
  } else {
    imageContent = { type: "image_url", image_url: { url: imageUrl! } };
  }

  const messages: OpenRouterMessage[] = [
    {
      role: "user",
      content: [
        { type: "text", text: buildCaptchaPrompt(type, hint) },
        imageContent,
      ],
    },
  ];

  const raw = await callOpenRouter(messages);
  const solution = raw.trim().replace(/^["']|["']$/g, "");
  const solveTimeMs = Date.now() - start;

  // Estimate confidence based on solution length and clarity
  const confidence = solution.length > 0 && solution.length <= 20 ? 0.85 : 0.5;

  return { solution, confidence, solveTimeMs };
}
