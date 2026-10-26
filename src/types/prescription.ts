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
}

export type PrescriptionFormValues = Omit<
  PrescriptionRecord,
  "id" | "patientNameOrCode"
>;