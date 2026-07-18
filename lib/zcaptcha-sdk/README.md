# capsolve

AI-powered CAPTCHA solver SDK. Automatically resolves image text, math, reCAPTCHA, and hCaptcha challenges using free vision AI models.

## Install

```bash
npm install capsolve
```

## Quick Start

```ts
import { Capsolve } from 'capsolve';

const captcha = new Capsolve({
  baseUrl: 'https://your-capsolve-deployment.replit.app/api'
});

// Solve from URL (synchronous)
const result = await captcha.solve({
  imageUrl: 'https://example.com/captcha.png',
  type: 'auto'  // or: image_text | math | recaptcha | hcaptcha | audio
});

console.log(result.solution);    // "K3X9P"
console.log(result.confidence);  // 0.85
console.log(result.solveTimeMs); // 1423
```

## API Reference

### `new Capsolve(config)`

| Option | Type | Description |
|--------|------|-------------|
| `baseUrl` | `string` | URL to your deployed Capsolve instance |
| `timeout` | `number` | Fetch timeout in ms (default: 30000) |

### `.solve(options)` → `SolveResult`

Solves a CAPTCHA synchronously. Waits for the AI response.

| Option | Type | Description |
|--------|------|-------------|
| `imageUrl` | `string?` | Public URL of the CAPTCHA image |
| `imageBase64` | `string?` | Base64-encoded image |
| `type` | `CaptchaType?` | `auto` \| `image_text` \| `math` \| `recaptcha` \| `hcaptcha` \| `audio` |
| `hint` | `string?` | Optional hint, e.g. `"select all traffic lights"` |

### `.createTask(options)` → `{ taskId, status }`

Creates an async task. Returns immediately.

### `.getTask(taskId)` → `CaptchaTask`

Polls task status. `status` is `pending | solved | failed`.

### `.solveAsync(options)` → `CaptchaTask`

Creates a task and polls until complete.

### `.getHistory({ limit?, status? })` → `CaptchaTask[]`

Gets recent solving history.

### `.getStats()` → `CaptchaStats`

Gets aggregate stats (total, success rate, avg time).

## Supported CAPTCHA Types

| Type | Description |
|------|-------------|
| `auto` | AI detects the type automatically |
| `image_text` | Distorted text in image (classic CAPTCHA) |
| `math` | Math expression in image (e.g. `3 + 7 = ?`) |
| `recaptcha` | Google reCAPTCHA v2 image challenges |
| `hcaptcha` | hCaptcha image challenges |
| `audio` | Audio CAPTCHA transcription |

## Error Handling

```ts
import { Capsolve, CapsolveError } from 'capsolve';

try {
  const result = await captcha.solve({ imageUrl: '...' });
} catch (err) {
  if (err instanceof CapsolveError) {
    console.error(err.message, err.status);
  }
}
```

## REST API

```bash
curl -X POST https://your-deployment.replit.app/api/captcha/solve \
  -H "Content-Type: application/json" \
  -d '{
    "imageUrl": "https://example.com/captcha.png",
    "type": "auto"
  }'
```

Response:
```json
{
  "taskId": "uuid",
  "solution": "K3X9P",
  "confidence": 0.85,
  "solveTimeMs": 1423,
  "type": "auto",
  "status": "solved"
}
```
