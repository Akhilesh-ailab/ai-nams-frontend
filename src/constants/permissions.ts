import type { UserRole } from "@/types/auth";

export type AppModule =
  | "dashboard"
  | "drugMaster"
  | "bulkReceipt"
  | "centralInventory"
  | "issueToDepartment"
  | "departmentalStock"
  | "patientRecords"
  | "prescriptions"
  | "patientDispensing"
  | "aiAlerts"
  | "aiForecasting"
  | "compliance"
  | "reports"
  | "userManagement";

export type AccessLevel =
  | "none"
  | "view"
  | "manage"      // Create & update within responsibility
  | "supervise"   // Review, verify, & reconcile
  | "full";       // Complete module access

export const PERMISSION_MATRIX: Record<AppModule, Record<UserRole, AccessLevel>> = {
  dashboard: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "manage", // Nursing Overview Dashboard
    narcotics_pharmacist: "manage",                 // Pharmacy Dashboard
    end_user_doctor_consultant: "manage",           // Clinical Dashboard
    end_user_nursing_officials: "manage",           // Nursing Dashboard
  },
  drugMaster: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "view",
    narcotics_pharmacist: "manage",
    end_user_doctor_consultant: "none",
    end_user_nursing_officials: "none",
  },
  bulkReceipt: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "view",
    narcotics_pharmacist: "manage",
    end_user_doctor_consultant: "none",
    end_user_nursing_officials: "none",
  },
  centralInventory: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "view",
    narcotics_pharmacist: "manage",
    end_user_doctor_consultant: "none",
    end_user_nursing_officials: "none",
  },
  issueToDepartment: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "view",
    narcotics_pharmacist: "manage",
    end_user_doctor_consultant: "none",
    end_user_nursing_officials: "none",
  },
  departmentalStock: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "supervise",
    narcotics_pharmacist: "view",
    end_user_doctor_consultant: "view",
    end_user_nursing_officials: "manage", // Update departmental stock transactions
  },
  patientRecords: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "view",
    narcotics_pharmacist: "view",
    end_user_doctor_consultant: "manage",
    end_user_nursing_officials: "view",
  },
  prescriptions: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "view",
    narcotics_pharmacist: "view",
    end_user_doctor_consultant: "manage",
    end_user_nursing_officials: "view",
  },
  patientDispensing: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "supervise",
    narcotics_pharmacist: "view",
    end_user_doctor_consultant: "view",
    end_user_nursing_officials: "manage", // Create / Update dispensing records
  },
  aiAlerts: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "supervise", // Review
    narcotics_pharmacist: "supervise",                 // Review
    end_user_doctor_consultant: "view",                // Clinical alerts
    end_user_nursing_officials: "view",                // View only
  },
  aiForecasting: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "view",
    narcotics_pharmacist: "manage",
    end_user_doctor_consultant: "none",
    end_user_nursing_officials: "none",
  },
  compliance: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "manage", // Nursing checks
    narcotics_pharmacist: "manage",                 // Pharmacy checks
    end_user_doctor_consultant: "none",
    end_user_nursing_officials: "manage",           // Assigned checks
  },
  reports: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "view", // Nursing reports
    narcotics_pharmacist: "view",                 // Pharmacy reports
    end_user_doctor_consultant: "view",           // Clinical reports
    end_user_nursing_officials: "view",           // Dispensing reports
  },
  userManagement: {
    essential_narcotics_officer: "full",
    essential_nursing_narcotics_official: "none",
    narcotics_pharmacist: "none",
    end_user_doctor_consultant: "none",
    end_user_nursing_officials: "none",
  },
};

export const ALL_ROLES: UserRole[] = [
  "essential_narcotics_officer",
  "essential_nursing_narcotics_official",
  "narcotics_pharmacist",
  "end_user_doctor_consultant",
  "end_user_nursing_officials",
];

export function getRolesForModule(module: AppModule): UserRole[] {
  return ALL_ROLES.filter((role) => PERMISSION_MATRIX[module][role] !== "none");
}

export function getAccessLevel(role: UserRole | undefined, module: AppModule): AccessLevel {
  if (!role) return "none";
  return PERMISSION_MATRIX[module][role] ?? "none";
}

export const CENTRAL_PHARMACY_ROLES = getRolesForModule("drugMaster");
export const DEPARTMENT_STOCK_ROLES = getRolesForModule("departmentalStock");
export const CLINICAL_ROLES = getRolesForModule("patientRecords");
export const ALERT_ROLES = getRolesForModule("aiAlerts");
export const FORECAST_ROLES = getRolesForModule("aiForecasting");
export const COMPLIANCE_ROLES = getRolesForModule("compliance");
export const REPORT_ROLES = getRolesForModule("reports");
export const USER_MANAGEMENT_ROLES = getRolesForModule("userManagement");