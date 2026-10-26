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