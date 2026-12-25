
import { z } from "zod";

// Schema for validating AI Agent task
export const executeTaskSchema = z.object({
  task: z
    .string()
    .trim()
    .min(1, "Task cannot be empty.")
    .max(10000, "Task cannot exceed 10,000 characters."),
});
