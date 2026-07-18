import { Router, type IRouter } from "express";
import { eq, desc, count, avg, sql } from "drizzle-orm";
import { db, captchaTasksTable } from "@workspace/db";
import {
  SolveCaptchaBody,
  CreateCaptchaTaskBody,
  GetCaptchaTaskParams,
  ListCaptchaHistoryQueryParams,
  DeleteCaptchaTaskParams,
} from "@workspace/api-zod";
import { solveCaptcha } from "../../lib/openrouter";
import { solveRecaptchaV3 } from "../../lib/recaptcha-v3";
import { randomUUID } from "crypto";

const router: IRouter = Router();

// POST /captcha/solve — synchronous solving
router.post("/captcha/solve", async (req, res): Promise<void> => {
  const parsed = SolveCaptchaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { imageBase64, imageUrl, type, hint } = parsed.data;

  if (!imageBase64 && !imageUrl) {
    res.status(400).json({ error: "Either imageBase64 or imageUrl must be provided" });
    return;
  }

  const taskId = randomUUID();
  const now = new Date();

  // Insert pending task
  await db.insert(captchaTasksTable).values({
    id: taskId,
    type: type ?? "auto",
    status: "pending",
    imageUrl: imageUrl ?? null,
    hint: hint ?? null,
    createdAt: now,
    updatedAt: now,
  });

  try {
    const result = await solveCaptcha({ imageBase64, imageUrl, type: type ?? "auto", hint });

    await db
      .update(captchaTasksTable)
      .set({
        status: "solved",
        solution: result.solution,
        confidence: result.confidence,
        solveTimeMs: result.solveTimeMs,
        updatedAt: new Date(),
      })
      .where(eq(captchaTasksTable.id, taskId));

    res.json({
      taskId,
      solution: result.solution,
      confidence: result.confidence,
      solveTimeMs: result.solveTimeMs,
      type: type ?? "auto",
      status: "solved",
    });
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "Unknown error";

    await db
      .update(captchaTasksTable)
      .set({
        status: "failed",
        error: errorMsg,
        updatedAt: new Date(),
      })
      .where(eq(captchaTasksTable.id, taskId));

    req.log.error({ err }, "Failed to solve captcha");
    res.status(500).json({ error: errorMsg });
  }
});

// POST /captcha/task — async task creation
router.post("/captcha/task", async (req, res): Promise<void> => {
  const parsed = CreateCaptchaTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { imageBase64, imageUrl, type, hint } = parsed.data;

  if (!imageBase64 && !imageUrl) {
    res.status(400).json({ error: "Either imageBase64 or imageUrl must be provided" });
    return;
  }

  const taskId = randomUUID();
  const now = new Date();

  await db.insert(captchaTasksTable).values({
    id: taskId,
    type: type ?? "auto",
    status: "pending",
    imageUrl: imageUrl ?? null,
    hint: hint ?? null,
    createdAt: now,
    updatedAt: now,
  });

  // Solve in background
  solveCaptcha({ imageBase64, imageUrl, type: type ?? "auto", hint })
    .then(async (result) => {
      await db
        .update(captchaTasksTable)
        .set({
          status: "solved",
          solution: result.solution,
          confidence: result.confidence,
          solveTimeMs: result.solveTimeMs,
          updatedAt: new Date(),
        })
        .where(eq(captchaTasksTable.id, taskId));
    })
    .catch(async (err) => {
      const errorMsg = err instanceof Error ? err.message : "Unknown error";
      await db
        .update(captchaTasksTable)
        .set({
          status: "failed",
          error: errorMsg,
          updatedAt: new Date(),
        })
        .where(eq(captchaTasksTable.id, taskId));
    });

  res.status(202).json({ taskId, status: "pending" });
});

// GET /captcha/tasks/:taskId
router.get("/captcha/tasks/:taskId", async (req, res): Promise<void> => {
  const params = GetCaptchaTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [task] = await db
    .select()
    .from(captchaTasksTable)
    .where(eq(captchaTasksTable.id, params.data.taskId));

  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json(task);
});

// GET /captcha/history
router.get("/captcha/history", async (req, res): Promise<void> => {
  const qp = ListCaptchaHistoryQueryParams.safeParse(req.query);
  if (!qp.success) {
    res.status(400).json({ error: qp.error.message });
    return;
  }

  const { limit = 20, status } = qp.data;

  const tasks = await db
    .select()
    .from(captchaTasksTable)
    .where(status ? eq(captchaTasksTable.status, status) : undefined)
    .orderBy(desc(captchaTasksTable.createdAt))
    .limit(limit ?? 20);
  res.json(tasks);
});

// GET /captcha/stats
router.get("/captcha/stats", async (_req, res): Promise<void> => {
  const [totals] = await db
    .select({
      total: count(),
      solved: sql<number>`count(*) filter (where status = 'solved')`.mapWith(Number),
      failed: sql<number>`count(*) filter (where status = 'failed')`.mapWith(Number),
      pending: sql<number>`count(*) filter (where status = 'pending')`.mapWith(Number),
      avgSolveTimeMs: avg(captchaTasksTable.solveTimeMs).mapWith(Number),
    })
    .from(captchaTasksTable);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [todayTotals] = await db
    .select({
      todayTotal: count(),
      todaySolved: sql<number>`count(*) filter (where status = 'solved')`.mapWith(Number),
    })
    .from(captchaTasksTable)
    .where(sql`created_at >= ${today}`);

  const total = totals?.total ?? 0;
  const solved = totals?.solved ?? 0;

  res.json({
    total,
    solved,
    failed: totals?.failed ?? 0,
    pending: totals?.pending ?? 0,
    successRate: total > 0 ? solved / total : 0,
    avgSolveTimeMs: totals?.avgSolveTimeMs ? Math.round(totals.avgSolveTimeMs) : null,
    todayTotal: todayTotals?.todayTotal ?? 0,
    todaySolved: todayTotals?.todaySolved ?? 0,
  });
});

// POST /captcha/tasks/:taskId/delete
router.post("/captcha/tasks/:taskId/delete", async (req, res): Promise<void> => {
  const params = DeleteCaptchaTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(captchaTasksTable)
    .where(eq(captchaTasksTable.id, params.data.taskId))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.sendStatus(204);
});

// POST /captcha/solve/v3 — reCAPTCHA v3 bypass via HTTP (no browser needed)
router.post("/captcha/solve/v3", async (req, res): Promise<void> => {
  const { anchorUrl } = req.body ?? {};

  if (!anchorUrl || typeof anchorUrl !== "string") {
    res.status(400).json({
      error: "anchorUrl is required. Find it in the browser Network tab filtering for 'anchor' on any page with reCAPTCHA v3.",
    });
    return;
  }

  if (!anchorUrl.includes("google.com/recaptcha") && !anchorUrl.includes("recaptcha.net/recaptcha")) {
    res.status(400).json({ error: "anchorUrl must be a valid Google reCAPTCHA anchor URL" });
    return;
  }

  try {
    const result = await solveRecaptchaV3(anchorUrl);

    const [inserted] = await db
      .insert(captchaTasksTable)
      .values({
        id: randomUUID(),
        type: "recaptcha",
        status: "solved",
        imageUrl: anchorUrl,
        solution: result.token,
        confidence: 0.9,
        solveTimeMs: result.solveTimeMs,
      })
      .returning();

    res.json({
      taskId: inserted.id,
      token: result.token,
      siteKey: result.siteKey,
      solveTimeMs: result.solveTimeMs,
      status: "solved",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({ error: msg });
  }
});

export default router;
