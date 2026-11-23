import { z } from "zod";

export const patientSchema = z.object({
  registeredOn: z.string().min(1, "Registration date is required."),

  uhid: z
    .string()
    .trim()
    .min(1, "UHID is required.")
    .max(50, "UHID must not exceed 50 characters."),

  patientNameOrCode: z
    .string()
    .trim()
    .min(1, "Patient name or code is required.")
    .max(150, "Name or code must not exceed 150 characters."),

  age: z
    .string()
    .min(1, "Age is required.")
    .transform(Number)
    .pipe(
      z
        .number()
        .int("Age must be a whole number.")
        .min(0, "Age cannot be negative.")
        .max(120, "Please enter a valid age."),
    ),

  weight: z
    .string()
    .min(1, "Weight is required.")
    .transform(Number)
    .pipe(
      z
        .number("Please enter a valid weight.")
        .positive("Weight must be greater than 0.")
        .max(500, "Please enter a valid weight."),
    ),

  gender: z
    .string()
    .min(1, "Please select a gender.")
    .pipe(z.enum(["Male", "Female", "Other"])),

  wardUnit: z.string().trim().min(1, "Ward or unit is required."),

  diagnosis: z.string().trim().min(1, "Diagnosis is required."),
});

export type PatientFormInput = z.input<typeof patientSchema>;
export type PatientFormValues = z.output<typeof patientSchema>;