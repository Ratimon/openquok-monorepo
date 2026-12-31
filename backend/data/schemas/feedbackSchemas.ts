import { z } from "zod";

const FEEDBACK_CLIENT_CONTEXT_MAX_JSON_BYTES = 4096;

export const feedbackClientContextSchema = z
    .object({
        occurred_at: z.string().min(1).max(64),
        status: z.number().int().min(100).max(599),
        method: z.string().min(1).max(16),
        url: z.string().url().max(2048),
        request_id: z.string().min(1).max(128).optional(),
        message: z.string().min(1).max(2000),
    })
    .strict();

export type FeedbackClientContextType = z.infer<typeof feedbackClientContextSchema>;

export const feedbackSchema = z
    .object({
        feedback_type: z.enum(["propose", "report", "feedback"]),
        url: z.string().url("Invalid URL").min(3),
        description: z.string().min(10, "Description must be at least 10 characters"),
        email: z
            .string()
            .optional()
            .refine((v) => v === undefined || v === "" || (v.length >= 2 && v.includes("@")), {
                message: "Email must be valid if provided",
            }),
        client_context: feedbackClientContextSchema.optional(),
    })
    .superRefine((data, ctx) => {
        if (!data.client_context) return;
        const size = JSON.stringify(data.client_context).length;
        if (size > FEEDBACK_CLIENT_CONTEXT_MAX_JSON_BYTES) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "client_context is too large",
                path: ["client_context"],
            });
        }
    });

export type FeedbackSchemaType = z.infer<typeof feedbackSchema>;
