export interface DispensingRecord {
  id: string;
  date: string;
  uhid: string;
  patientNameOrCode: string;
  wardUnit: string;

  diagnosis: string;
  prescribingDoctor: string;
  endName: string;
  dose: string;
  frequency: string;

  quantityIssued: number;
  departmentStockBefore: number;
  departmentStockAfter: number;

  // Fields used by the newer dispensing form
  prescriptionId?: string;
  administeredBy?: string;
  remarks?: string;

  // CRF Section 4, items 13-14 (shown in records and reports)
  patientAttenderSignature?: string;
  administeringNurseSignature?: string;

  // Signature details captured by the form
  patientAttenderRole?: "Patient" | "Attender";
  patientAttenderSignedAt?: string; // ISO date-time, set automatically on save
  administeringNurseSignedAt?: string; // ISO date-time, set automatically on save
}