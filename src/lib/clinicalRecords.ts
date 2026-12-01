import type {
  PatientRecord,
  PatientStatus,
  PatientStatusChange,
} from "@/types/patient";
import type {
  CancellationReason,
  PrescriptionCancellation,
  PrescriptionRecord,
} from "@/types/prescription";
import type { DispensingRecord } from "@/types/dispensing";

import { INITIAL_PATIENTS } from "@/constants/patientsMockData";
import { INITIAL_PRESCRIPTIONS } from "@/constants/prescriptionsMockData";
import { INITIAL_DISPENSING } from "@/constants/dispensingMockData";

const STORAGE_KEYS = {
  patients: "ai-nams-demo-patients",
  prescriptions: "ai-nams-demo-prescriptions",
  dispensing: "ai-nams-demo-dispensing",
} as const;

function loadRecords<T>(key: string, initialRecords: T[]): T[] {
  try {
    const stored = localStorage.getItem(key);

    if (stored !== null) {
      const parsed: unknown = JSON.parse(stored);

      if (Array.isArray(parsed)) {
        return parsed as T[];
      }
    }
  } catch (error) {
    console.error(`Failed to load records from ${key}:`, error);
  }

  return [...initialRecords];
}

function saveRecords<T>(key: string, records: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(records));
  } catch (error) {
    console.error(`Failed to save records to ${key}:`, error);
    throw new Error("Unable to save records in this browser.");
  }
}

/**
 * Demo-only persistent data store.
 *
 * Records survive page navigation and browser refreshes.
 * This is not a replacement for FastAPI/PostgreSQL.
 */

let patients = loadRecords(
  STORAGE_KEYS.patients,
  INITIAL_PATIENTS,
);

let prescriptions = loadRecords(
  STORAGE_KEYS.prescriptions,
  INITIAL_PRESCRIPTIONS,
);

let dispensingRecords = loadRecords(
  STORAGE_KEYS.dispensing,
  INITIAL_DISPENSING,
);

// -------------------- STATUS HELPERS --------------------

// A missing status means "Active", so records saved before this
// feature existed keep working.
export function isPatientActive(patient: PatientRecord): boolean {
  return (patient.status ?? "Active") === "Active";
}

export function isPrescriptionActive(
  prescription: PrescriptionRecord,
): boolean {
  return (prescription.status ?? "Active") === "Active";
}

export type UnadministeredDetails = Pick<
  PrescriptionCancellation,
  "unadministeredQuantity" | "unadministeredOutcome" | "witnessName"
>;

const STATUS_TO_REASON: Record<
  Exclude<PatientStatus, "Active">,
  CancellationReason
> = {
  Deceased: "Patient deceased",
  Discharged: "Patient discharged",
  Transferred: "Patient transferred",
  LAMA: "Other",
};

// -------------------- PATIENTS --------------------

export function getPatients(): PatientRecord[] {
  return [...patients];
}

export function getActivePatients(): PatientRecord[] {
  return patients.filter(isPatientActive);
}

export function findPatientByUhid(
  uhid: string,
): PatientRecord | undefined {
  const normalizedUhid = uhid.trim().toLowerCase();

  return patients.find(
    (patient) => patient.uhid.trim().toLowerCase() === normalizedUhid,
  );
}

export function addPatient(record: PatientRecord): void {
  const normalizedUhid = record.uhid.trim().toLowerCase();

  if (!normalizedUhid) {
    throw new Error("UHID is required.");
  }

  if (findPatientByUhid(normalizedUhid)) {
    throw new Error("A patient with this UHID already exists.");
  }

  const nextRecords = [record, ...patients];

  // Save first so an unsuccessful storage write does not update memory.
  saveRecords(STORAGE_KEYS.patients, nextRecords);
  patients = nextRecords;
}

/**
 * Changes a patient's status (Deceased, Discharged, Transferred, LAMA)
 * and cancels ALL of that patient's active prescriptions in one step.
 *
 * `unadministered` can hold, per prescription ID, any drug that was
 * already issued but not administered (returned or wasted).
 *
 * Returns the number of prescriptions that were cancelled.
 */
export function changePatientStatus(
  uhid: string,
  change: PatientStatusChange,
  unadministered: Record<string, UnadministeredDetails> = {},
): number {
  const patient = findPatientByUhid(uhid);

  if (!patient) {
    throw new Error("Patient not found.");
  }

  if (!isPatientActive(patient)) {
    throw new Error(`This patient is already marked ${patient.status}.`);
  }

  const reason = STATUS_TO_REASON[change.status];
  const patientUhid = patient.uhid.trim().toLowerCase();
  let cancelledCount = 0;

  const nextPrescriptions = prescriptions.map(
    (prescription): PrescriptionRecord => {
      if (
        prescription.uhid.trim().toLowerCase() !== patientUhid ||
        !isPrescriptionActive(prescription)
      ) {
        return prescription;
      }

      cancelledCount += 1;

      return {
        ...prescription,
        status: "Cancelled",
        cancellation: {
          reason,
          eventAt: change.eventAt,
          cancelledAt: change.recordedAt,
          cancelledBy: change.recordedBy,
          remarks: change.remarks,
          ...unadministered[prescription.id],
        },
      };
    },
  );

  const nextPatients = patients.map(
    (item): PatientRecord =>
      item.id === patient.id
        ? { ...item, status: change.status, statusChange: change }
        : item,
  );

  const previousPrescriptions = prescriptions;

  saveRecords(STORAGE_KEYS.prescriptions, nextPrescriptions);

  try {
    saveRecords(STORAGE_KEYS.patients, nextPatients);
  } catch (error) {
    // Keep the two lists consistent if the second save fails.
    try {
      saveRecords(STORAGE_KEYS.prescriptions, previousPrescriptions);
    } catch {
      // Nothing more can be done in the browser store.
    }
    throw error;
  }

  prescriptions = nextPrescriptions;
  patients = nextPatients;

  return cancelledCount;
}

// -------------------- PRESCRIPTIONS --------------------

export function getPrescriptions(): PrescriptionRecord[] {
  return [...prescriptions];
}

// Active prescriptions whose patient is also still active.
// This is what the Dispensing form should offer.
export function getActivePrescriptions(): PrescriptionRecord[] {
  return prescriptions.filter((prescription) => {
    if (!isPrescriptionActive(prescription)) return false;

    const patient = findPatientByUhid(prescription.uhid);
    return patient ? isPatientActive(patient) : false;
  });
}

export function findPrescriptionById(
  id: string,
): PrescriptionRecord | undefined {
  return prescriptions.find((record) => record.id === id);
}

export function addPrescription(record: PrescriptionRecord): void {
  const patient = findPatientByUhid(record.uhid);

  if (!patient) {
    throw new Error("Select an existing registered patient.");
  }

  if (!isPatientActive(patient)) {
    throw new Error(
      `Cannot prescribe: this patient is marked ${patient.status}.`,
    );
  }

  const nextRecord: PrescriptionRecord = {
    ...record,
    uhid: patient.uhid,
    patientNameOrCode: patient.patientNameOrCode,
    status: "Active",
  };

  const nextRecords = [nextRecord, ...prescriptions];

  saveRecords(STORAGE_KEYS.prescriptions, nextRecords);
  prescriptions = nextRecords;
}

export function cancelPrescription(
  id: string,
  cancellation: PrescriptionCancellation,
): void {
  const target = findPrescriptionById(id);

  if (!target) {
    throw new Error("Prescription not found.");
  }

  if (!isPrescriptionActive(target)) {
    throw new Error("This prescription is already cancelled.");
  }

  if (
    cancellation.unadministeredQuantity !== undefined &&
    (!cancellation.unadministeredOutcome || !cancellation.witnessName)
  ) {
    throw new Error(
      "Unadministered drug needs an outcome and a witness name.",
    );
  }

  const nextRecords = prescriptions.map(
    (record): PrescriptionRecord =>
      record.id === id
        ? { ...record, status: "Cancelled", cancellation }
        : record,
  );

  saveRecords(STORAGE_KEYS.prescriptions, nextRecords);
  prescriptions = nextRecords;
}

// -------------------- DISPENSING --------------------

export function getDispensingRecords(): DispensingRecord[] {
  return [...dispensingRecords];
}

export function addDispensingRecord(record: DispensingRecord): void {
  if (record.quantityIssued <= 0) {
    throw new Error("Quantity issued must be greater than zero.");
  }

  if (record.departmentStockBefore < record.quantityIssued) {
    throw new Error("Insufficient department stock.");
  }

  // Final safety check: no dispensing against a cancelled prescription
  // or for a patient who is no longer active.
  if (record.prescriptionId) {
    const prescription = findPrescriptionById(record.prescriptionId);

    if (!prescription) {
      throw new Error("Prescription not found.");
    }

    if (!isPrescriptionActive(prescription)) {
      throw new Error(
        "This prescription has been cancelled. Drugs cannot be dispensed against it.",
      );
    }
  }

  const patient = findPatientByUhid(record.uhid);

  if (patient && !isPatientActive(patient)) {
    throw new Error(
      `Cannot dispense: this patient is marked ${patient.status}.`,
    );
  }

  const nextRecords = [record, ...dispensingRecords];

  saveRecords(STORAGE_KEYS.dispensing, nextRecords);
  dispensingRecords = nextRecords;
}