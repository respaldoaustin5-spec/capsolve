/**
 * Capsolve SDK
 * AI-powered CAPTCHA resolution for developers
 *
 * @example
 * ```ts
 * import { Capsolve } from 'capsolve';
 *
 * const captcha = new Capsolve({ baseUrl: 'https://your-deployment.replit.app/api' });
 *
 * // Solve from URL
 * const result = await captcha.solve({ imageUrl: 'https://example.com/captcha.png' });
 * console.log(result.solution); // "K3X9P"
 *
 * // Solve from base64
 * const result2 = await captcha.solve({ imageBase64: '<base64-string>', type: 'math' });
 * console.log(result2.solution); // "42"
 * ```
 */

export type CaptchaType = "auto" | "image_text" | "math" | "audio" | "recaptcha" | "hcaptcha";
export type TaskStatus = "pending" | "solved" | "failed";

export interface SolveOptions {
  /** Publicly accessible URL of the CAPTCHA image */
  imageUrl?: string;
  /** Base64-encoded image (with or without data URI prefix) */
  imageBase64?: string;
  /** Type of CAPTCHA — defaults to "auto" (AI will detect) */
  type?: CaptchaType;
  /** Optional hint for the solver, e.g. "select all traffic lights" */
  hint?: string;
}

export interface SolveResult {
  taskId: string;
  solution: string;
  confidence: number;
  solveTimeMs: number;
  type: string;
  status: "solved" | "failed";
}

export interface CaptchaTask {
  id: string;
  type: string;
  status: TaskStatus;
  solution: string | null;
  confidence: number | null;
  solveTimeMs: number | null;
  imageUrl: string | null;
  hint: string | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CaptchaStats {
  total: number;
  solved: number;
  failed: number;
  pending: number;
  successRate: number;
  avgSolveTimeMs: number | null;
  todayTotal: number;
  todaySolved: number;
}

export interface CapsolveConfig {
  /** Base URL of your Capsolve deployment, e.g. https://my-app.replit.app/api */
  baseUrl: string;
  /** Optional fetch timeout in milliseconds (default: 30000) */
  timeout?: number;
}

export class CapsolveError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly body?: unknown
  ) {
    super(message);
    this.name = "CapsolveError";
  }
}

// Keep old names as aliases for backward compatibility
export { CapsolveConfig as ZCaptchaConfig, CapsolveError as ZCaptchaError };

export class Capsolve {
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(config: CapsolveConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
    this.timeout = config.timeout ?? 30000;
  }

  private async request<T>(path: string, options?: RequestInit): Promise<T> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), this.timeout);

    try {
      const res = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...options?.headers,
        },
      });

      const body = await res.json();

      if (!res.ok) {
        throw new CapsolveError(
          (body as { error?: string }).error ?? `HTTP ${res.status}`,
          res.status,
          body
        );
      }

      return body as T;
    } finally {
      clearTimeout(id);
    }
  }


  /**
   * Solve a CAPTCHA synchronously.
   * The request waits until the AI has processed the image and returns the solution.
   */
  async solve(options: SolveOptions): Promise<SolveResult> {
    if (!options.imageUrl && !options.imageBase64) {
      throw new CapsolveError("Either imageUrl or imageBase64 must be provided");
    }

    return this.request<SolveResult>("/captcha/solve", {
      method: "POST",
      body: JSON.stringify({
        imageUrl: options.imageUrl ?? null,
        imageBase64: options.imageBase64 ?? null,
        type: options.type ?? "auto",
        hint: options.hint ?? null,
      }),
    });
  }

  /**
   * Create an async CAPTCHA solving task.
   * Returns immediately with a taskId; poll getTask() for the result.
   */
  async createTask(options: SolveOptions): Promise<{ taskId: string; status: "pending" }> {
    if (!options.imageUrl && !options.imageBase64) {
      throw new CapsolveError("Either imageUrl or imageBase64 must be provided");
    }

    return this.request<{ taskId: string; status: "pending" }>("/captcha/task", {
      method: "POST",
      body: JSON.stringify({
        imageUrl: options.imageUrl ?? null,
        imageBase64: options.imageBase64 ?? null,
        type: options.type ?? "auto",
        hint: options.hint ?? null,
      }),
    });
  }

  /**
   * Poll an async task for its current status and result.
   */
  async getTask(taskId: string): Promise<CaptchaTask> {
    return this.request<CaptchaTask>(`/captcha/tasks/${taskId}`);
  }

  /**
   * Create a task and poll until it resolves (solved or failed).
   * Useful when you want async submission but still need the final result.
   */
  async solveAsync(
    options: SolveOptions,
    pollIntervalMs = 1000,
    maxWaitMs = 60000
  ): Promise<CaptchaTask> {
    const { taskId } = await this.createTask(options);
    const deadline = Date.now() + maxWaitMs;

    while (Date.now() < deadline) {
      const task = await this.getTask(taskId);
      if (task.status === "solved" || task.status === "failed") {
        return task;
      }
      await new Promise((r) => setTimeout(r, pollIntervalMs));
    }

    throw new CapsolveError(`Task ${taskId} did not complete within ${maxWaitMs}ms`);
  }

  /**
   * Get recent solving history.
   */
  async getHistory(options?: {
    limit?: number;
    status?: TaskStatus;
  }): Promise<CaptchaTask[]> {
    const params = new URLSearchParams();
    if (options?.limit) params.set("limit", String(options.limit));
    if (options?.status) params.set("status", options.status);
    const qs = params.toString();
    return this.request<CaptchaTask[]>(`/captcha/history${qs ? `?${qs}` : ""}`);
  }

  /**
   * Get overall solving statistics.
   */
  async getStats(): Promise<CaptchaStats> {
    return this.request<CaptchaStats>("/captcha/stats");
  }

  /**
   * Delete a task from history.
   */
  async deleteTask(taskId: string): Promise<void> {
    await this.request(`/captcha/tasks/${taskId}/delete`, { method: "POST" });
  }
}

// Alias for backward compatibility
export { Capsolve as ZCaptcha };
export default Capsolve;
