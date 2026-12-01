export type AlertType =
  | "High Dose"
  | "Excessive Department Utilization"
  | "Prescriber Outlier"
  | "Rapid Stock Depletion"
  | "Night-Time Pattern"
  | "Forecast Deviation"
  | "Count Discrepancy"
  | "Near Expiry"
  | "Dispensing After Cancellation";

export type ValidationResult = "True Positive" | "False Positive";

export type ActionTaken = "No Action" | "Internal Audit" | "Clinical Review" | "Reporting to Authority";

export type AlertStatus = "Pending Review" | "Reviewed";

export type RiskLevel = "High" | "Medium" | "Low";

// "Rule" = raised by a simple rule when something is saved in the app.
// "AI (sample)" = demo data standing in for the ML models.
export type AlertSource = "Rule" | "AI (sample)";

export interface AiAlertRecord {
  id: string;
  generatedAt: string;
  alertType: AlertType;
  drugName: string;
  department: string;
  riskScore: number;
  reason: string;
  status: AlertStatus;
  validation?: ValidationResult;
  actionTaken?: ActionTaken;
  reviewedBy?: string;
  reviewedAt?: string;

  // Shared-store fields (missing values are handled safely)
  read?: boolean;
  source?: AlertSource;
}