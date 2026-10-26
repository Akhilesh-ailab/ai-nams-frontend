
import type { PatientRecord } from "@/types/patient";
import type { PrescriptionRecord } from "@/types/prescription";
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

// -------------------- PATIENTS --------------------

export function getPatients(): PatientRecord[] {
  return [...patients];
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

// -------------------- PRESCRIPTIONS --------------------

export function getPrescriptions(): PrescriptionRecord[] {
  return [...prescriptions];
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

  const nextRecord: PrescriptionRecord = {
    ...record,
    uhid: patient.uhid,
    patientNameOrCode: patient.patientNameOrCode,
  };

  const nextRecords = [nextRecord, ...prescriptions];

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

  const nextRecords = [record, ...dispensingRecords];

  saveRecords(STORAGE_KEYS.dispensing, nextRecords);
  dispensingRecords = nextRecords;
}
