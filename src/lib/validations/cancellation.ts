import { z } from "zod";
import { CANCELLATION_REASONS } from "@/types/prescription";

const OUTCOMES = ["Returned to Central Pharmacy", "Wasted / Destroyed"];

export const cancellationSchema = z
  .object({
    reason: z
      .string()
      .min(1, "Select a cancellation reason.")
      .refine(
        (value) => (CANCELLATION_REASONS as readonly string[]).includes(value),
        "Select a valid cancellation reason.",
      ),

    eventAt: z
      .string()
      .min(1, "Date and time of the event is required.")
      .refine(
        (value) => new Date(value).getTime() <= Date.now(),
        "Event date and time cannot be in the future.",
      ),

    cancelledBy: z
      .string()
      .trim()
      .min(1, "Name of the person cancelling is required."),

    remarks: z
      .string()
      .trim()
      .min(5, "Please enter remarks (at least 5 characters).")
      .max(500, "Remarks cannot exceed 500 characters."),

    hasUnadministered: z.boolean(),
    unadministeredQuantity: z.string(),
    unadministeredOutcome: z.string(),
    witnessName: z.string().trim(),
  })
  .superRefine((data, ctx) => {
    if (!data.hasUnadministered) return;

    const quantity = Number(data.unadministeredQuantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
      ctx.addIssue({
        code: "custom",
        path: ["unadministeredQuantity"],
        message: "Enter a whole number of units, at least one.",
      });
    }

    if (!OUTCOMES.includes(data.unadministeredOutcome)) {
      ctx.addIssue({
        code: "custom",
        path: ["unadministeredOutcome"],
        message: "Select what happened to the unadministered drug.",
      });
    }

    if (!data.witnessName) {
      ctx.addIssue({
        code: "custom",
        path: ["witnessName"],
        message: "Witness name is required.",
      });
    }
  });

export type CancellationFormInput = z.input<typeof cancellationSchema>;
export type CancellationFormValues = z.output<typeof cancellationSchema>;