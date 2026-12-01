import { z } from "zod";

export const dispensingSchema = z
  .object({
    date: z.string().min(1, "Dispensing date is required."),

    prescriptionId: z
      .string()
      .min(1, "Please select a prescription."),

    quantityIssued: z
      .string()
      .min(1, "Quantity issued is required.")
      .transform(Number)
      .pipe(
        z
          .number()
          .int("Quantity issued must be a whole number.")
          .min(1, "Quantity issued must be at least one."),
      ),

    departmentStockBefore: z
      .string()
      .min(1, "Stock before issue is required.")
      .transform(Number)
      .pipe(
        z
          .number()
          .int("Stock must be a whole number.")
          .min(0, "Stock cannot be negative."),
      ),

    administeredBy: z
      .string()
      .trim()
      .min(1, "Authorized staff name is required."),

    // CRF Section 4, item 13: Patient / Attender signature
    patientAttenderRole: z.enum(["Patient", "Attender"]),
    patientAttenderName: z
      .string()
      .trim()
      .min(1, "Name of the person receiving the drug is required."),
    patientAttenderConfirmed: z
      .boolean()
      .refine((value) => value === true, {
        message: "Patient / attender must confirm receipt of the drug.",
      }),

    // CRF Section 4, item 14: Administering Nurse signature
    nurseName: z
      .string()
      .trim()
      .min(1, "Administering nurse name is required."),
    nurseConfirmed: z
      .boolean()
      .refine((value) => value === true, {
        message: "Administering nurse must confirm administration.",
      }),

    remarks: z
      .string()
      .max(500, "Remarks cannot exceed 500 characters."),
  })
  .refine(
    (data) => data.quantityIssued <= data.departmentStockBefore,
    {
      message: "Quantity issued cannot exceed available stock.",
      path: ["quantityIssued"],
    },
  );

export type DispensingFormInput = z.input<typeof dispensingSchema>;
export type DispensingFormValues = z.output<typeof dispensingSchema>;