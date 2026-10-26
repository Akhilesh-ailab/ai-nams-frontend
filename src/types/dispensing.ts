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

  // Fields used by existing dispensing mock data and reports
  patientAttenderSignature?: string;
  administeringNurseSignature?: string;
}