export type Gender = "Male" | "Female" | "Other";

export type PatientStatus =
  | "Active"
  | "Deceased"
  | "Discharged"
  | "Transferred"
  | "LAMA";

export interface PatientStatusChange {
  status: Exclude<PatientStatus, "Active">;
  eventAt: string; // ISO date-time (e.g. time of death or discharge)
  recordedAt: string; // ISO date-time the change was recorded
  recordedBy: string;
  remarks: string;
}

export interface PatientRecord {
  id: string;
  uhid: string;
  patientNameOrCode: string;
  age: number;
  weight: number;
  gender: Gender;
  wardUnit: string;
  diagnosis: string;
  registeredOn: string;

  // Missing status is treated as "Active", so old saved records still work
  status?: PatientStatus;
  statusChange?: PatientStatusChange;
}

export type PatientFormValues = Omit<
  PatientRecord,
  "id" | "status" | "statusChange"
>;