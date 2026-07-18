import { pgTable, text, real, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const captchaTasksTable = pgTable("captcha_tasks", {
  id: text("id").primaryKey(),
  type: text("type").notNull().default("auto"),
  status: text("status").notNull().default("pending"),
  imageUrl: text("image_url"),
  hint: text("hint"),
  solution: text("solution"),
  confidence: real("confidence"),
  solveTimeMs: integer("solve_time_ms"),
  error: text("error"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertCaptchaTaskSchema = createInsertSchema(captchaTasksTable).omit({
  createdAt: true,
  updatedAt: true,
});

export type InsertCaptchaTask = z.infer<typeof insertCaptchaTaskSchema>;
export type CaptchaTask = typeof captchaTasksTable.$inferSelect;
