import { z } from "zod";

export const prescriptionSchema = z.object({
  date: z.string().min(1, "Prescription date is required."),

  uhid: z.string().trim().min(1, "Please select a registered patient."),

  patientNameOrCode: z.string().default(""),

  prescribingDoctor: z
    .string()
    .trim()
    .min(1, "Prescribing doctor's name is required."),

  endName: z.string().trim().min(1, "Please select an END medicine."),

  dose: z.string().trim().min(1, "Dose is required."),

  frequency: z.string().trim().min(1, "Frequency is required."),

  durationDays: z
    .string()
    .min(1, "Duration is required.")
    .transform(Number)
    .pipe(
      z
        .number()
        .int("Duration must be a whole number of days.")
        .min(1, "Duration must be at least one day.")
        .max(365, "Duration cannot exceed 365 days."),
    ),

  quantityPrescribed: z
    .string()
    .min(1, "Quantity is required.")
    .transform(Number)
    .pipe(
      z
        .number()
        .int("Quantity must be a whole number.")
        .min(1, "Prescribed quantity must be at least one."),
    ),
});

export type PrescriptionFormInput = z.input<typeof prescriptionSchema>;
export type PrescriptionFormValues = z.output<typeof prescriptionSchema>;