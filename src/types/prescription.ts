export type PrescriptionStatus = "Active" | "Cancelled";

export const CANCELLATION_REASONS = [
  "Patient deceased",
  "Treatment stopped by doctor",
  "Patient discharged",
  "Patient transferred",
  "Entered in error",
  "Other",
] as const;

export type CancellationReason = (typeof CANCELLATION_REASONS)[number];

export type UnadministeredOutcome =
  | "Returned to Central Pharmacy"
  | "Wasted / Destroyed";

export interface PrescriptionCancellation {
  reason: CancellationReason;
  eventAt: string; // ISO date-time of the event (e.g. time of death)
  cancelledAt: string; // ISO date-time the cancellation was recorded
  cancelledBy: string;
  remarks: string;

  // Drug already issued to the ward but not administered
  unadministeredQuantity?: number;
  unadministeredOutcome?: UnadministeredOutcome;
  witnessName?: string;
}

export interface PrescriptionRecord {
  id: string;
  uhid: string;
  patientNameOrCode: string;
  date: string;
  prescribingDoctor: string;
  endName: string;
  dose: string;
  frequency: string;
  durationDays: number;
  quantityPrescribed: number;

  // Missing status is treated as "Active", so old saved records still work
  status?: PrescriptionStatus;
  cancellation?: PrescriptionCancellation;
}

export type PrescriptionFormValues = Omit<
  PrescriptionRecord,
  "id" | "patientNameOrCode" | "status" | "cancellation"
>;