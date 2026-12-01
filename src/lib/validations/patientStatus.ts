import { z } from "zod";

export const PATIENT_STATUS_OPTIONS = [
  "Deceased",
  "Discharged",
  "Transferred",
  "LAMA",
] as const;

export const patientStatusSchema = z.object({
  status: z
    .string()
    .min(1, "Select a status.")
    .refine(
      (value) => (PATIENT_STATUS_OPTIONS as readonly string[]).includes(value),
      "Select a valid status.",
    ),

  eventAt: z
    .string()
    .min(1, "Date and time of the event is required.")
    .refine(
      (value) => new Date(value).getTime() <= Date.now(),
      "Event date and time cannot be in the future.",
    ),

  recordedBy: z
    .string()
    .trim()
    .min(1, "Name of the person recording this is required."),

  remarks: z
    .string()
    .trim()
    .min(5, "Please enter remarks (at least 5 characters).")
    .max(500, "Remarks cannot exceed 500 characters."),
});

export type PatientStatusFormInput = z.input<typeof patientStatusSchema>;
export type PatientStatusFormValues = z.output<typeof patientStatusSchema>;