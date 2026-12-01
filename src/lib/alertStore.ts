import { useSyncExternalStore } from "react";
import type {
  ActionTaken,
  AiAlertRecord,
  AlertSource,
  ValidationResult,
} from "@/types/aiAlert";
import { INITIAL_AI_ALERTS } from "@/constants/aiAlertsMockData";

const STORAGE_KEY = "ai-nams-demo-alerts";

/**
 * Demo-only shared alert store.
 * Every screen (bell, Risk Radar, sidebar badge, Alerts page, dashboard card)
 * reads from here, so they always agree. Replace the functions in this file
 * with API calls when FastAPI is ready; the screens do not need to change.
 */

function load(): AiAlertRecord[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (stored !== null) {
      const parsed: unknown = JSON.parse(stored);

      if (Array.isArray(parsed)) {
        return parsed as AiAlertRecord[];
      }
    }
  } catch (error) {
    console.error("Failed to load alerts:", error);
  }

  return INITIAL_AI_ALERTS.map(
    (alert): AiAlertRecord => ({
      source: "AI (sample)",
      read: alert.status === "Reviewed",
      ...alert,
    }),
  );
}

let alerts: AiAlertRecord[] = load();
const listeners = new Set<() => void>();

function persist(next: AiAlertRecord[]): void {
  alerts = next;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.error("Failed to save alerts:", error);
  }

  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): AiAlertRecord[] {
  return alerts;
}

// -------------------- READ --------------------

export function getAlerts(): AiAlertRecord[] {
  return alerts;
}

// Re-renders the component whenever alerts change.
export function useAlerts(): AiAlertRecord[] {
  return useSyncExternalStore(subscribe, getSnapshot);
}

// Unread = still pending review and not yet seen in the bell.
export const isUnread = (alert: AiAlertRecord): boolean =>
  alert.status === "Pending Review" && !alert.read;

// -------------------- WRITE --------------------

export type NewAlert = Pick<
  AiAlertRecord,
  "alertType" | "drugName" | "department" | "riskScore" | "reason"
> & { source?: AlertSource };

export function raiseAlert(input: NewAlert): void {
  const alert: AiAlertRecord = {
    id: `AIA-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    generatedAt: new Date().toISOString(),
    status: "Pending Review",
    read: false,
    source: "Rule",
    ...input,
  };

  persist([alert, ...alerts]);
}

export function markAllRead(): void {
  if (!alerts.some((alert) => !alert.read)) return;

  persist(alerts.map((alert) => ({ ...alert, read: true })));
}

export function reviewAlert(
  id: string,
  review: {
    validation: ValidationResult;
    actionTaken: ActionTaken;
    reviewedBy: string;
  },
): void {
  const reviewedAt = new Date().toISOString();

  persist(
    alerts.map(
      (alert): AiAlertRecord =>
        alert.id === id
          ? {
              ...alert,
              status: "Reviewed",
              validation: review.validation,
              actionTaken: review.actionTaken,
              reviewedBy: review.reviewedBy,
              reviewedAt,
              read: true,
            }
          : alert,
    ),
  );
}