/**
 * reCAPTCHA v3 bypass — pure HTTP approach (inspired by PyPasser).
 *
 * How it works:
 *  1. GET  /recaptcha/api2/anchor?{params}  → extract the one-time "recaptcha-token"
 *  2. POST /recaptcha/api2/reload?k={key}   → submit token, extract the final response
 *
 * Requires the *anchor URL* which you can find in your browser's Network tab when
 * the target page loads. Filter for "anchor" — you'll see something like:
 *   https://www.google.com/recaptcha/api2/anchor?ar=1&k=6LfCVLAUAAAA...&co=aHR...
 */

import { logger } from "./logger";

const BASE = "https://www.google.com/recaptcha";
const HEADERS = {
  "Content-Type": "application/x-www-form-urlencoded",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
};

// POST body template copied from PyPasser constants.py
const POST_DATA_TEMPLATE =
  "v={v}&reason=q&c={token}&k={k}&co={co}&hl=en&size=invisible&chr=%5B89%2C64%2C27%5D&vh=13599012192&bg=!q62grYxHRvVxjUIjSFNd";

/** Parse anchor URL into { endpoint, params, siteKey, co, v } */
function parseAnchorUrl(anchorUrl: string) {
  const url = new URL(anchorUrl);

  // endpoint is either /api2 or /enterprise
  const pathParts = url.pathname.split("/");
  const endpointIndex = pathParts.findIndex(
    (p) => p === "api2" || p === "enterprise"
  );
  const endpoint =
    endpointIndex !== -1
      ? pathParts.slice(0, endpointIndex + 1).join("/")
      : "/api2";

  const params = url.searchParams;
  const siteKey = params.get("k") ?? "";
  const co = params.get("co") ?? "";
  const v = params.get("v") ?? "";

  return {
    endpoint: `${BASE}${endpoint}`,
    rawParams: url.search.slice(1), // everything after '?'
    siteKey,
    co,
    v,
  };
}

/** Step 1 — GET anchor URL to get the one-time recaptcha-token */
async function getRecaptchaToken(
  endpoint: string,
  rawParams: string
): Promise<string> {
  const url = `${endpoint}/anchor?${rawParams}`;
  const res = await fetch(url, { headers: HEADERS });

  if (!res.ok) {
    throw new Error(`Anchor request failed: ${res.status} ${res.statusText}`);
  }

  const html = await res.text();
  const match = html.match(/["']recaptcha-token["'] value=["'](.*?)["']/);
  if (!match) {
    throw new Error("recaptcha-token not found in anchor response");
  }
  return match[1];
}

/** Step 2 — POST to /reload to get the final reCAPTCHA response token */
async function getRecaptchaResponse(
  endpoint: string,
  siteKey: string,
  v: string,
  token: string,
  co: string
): Promise<string> {
  const url = `${endpoint}/reload?k=${encodeURIComponent(siteKey)}`;

  const body = POST_DATA_TEMPLATE.replace("{v}", encodeURIComponent(v))
    .replace("{token}", encodeURIComponent(token))
    .replace("{k}", encodeURIComponent(siteKey))
    .replace("{co}", encodeURIComponent(co));

  const res = await fetch(url, {
    method: "POST",
    headers: HEADERS,
    body,
  });

  if (!res.ok) {
    throw new Error(`Reload request failed: ${res.status} ${res.statusText}`);
  }

  const text = await res.text();
  const match = text.match(/"rresp","(.*?)"/);
  if (!match) {
    throw new Error(
      "reCAPTCHA response token not found in reload response. The site may require a higher trust score."
    );
  }
  return match[1];
}

export interface RecaptchaV3Result {
  token: string;
  siteKey: string;
  solveTimeMs: number;
}

/**
 * Solve a reCAPTCHA v3 challenge given the anchor URL.
 *
 * @param anchorUrl - The URL from the browser Network tab that contains "anchor"
 *   e.g. https://www.google.com/recaptcha/api2/anchor?ar=1&k=6Lcr...&co=aHR...
 */
export async function solveRecaptchaV3(
  anchorUrl: string
): Promise<RecaptchaV3Result> {
  const start = Date.now();
  logger.info({ anchorUrl: anchorUrl.slice(0, 80) }, "Solving reCAPTCHA v3");

  const parsed = parseAnchorUrl(anchorUrl);
  const { endpoint, rawParams, siteKey, co, v } = parsed;

  const recaptchaToken = await getRecaptchaToken(endpoint, rawParams);
  const responseToken = await getRecaptchaResponse(
    endpoint,
    siteKey,
    v,
    recaptchaToken,
    co
  );

  const solveTimeMs = Date.now() - start;
  logger.info({ siteKey, solveTimeMs }, "reCAPTCHA v3 solved");

  return { token: responseToken, siteKey, solveTimeMs };
}
