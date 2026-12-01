import { AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import StatDropdownCard from "@/components/common/StatDropdownCard";
import { useAlerts } from "@/lib/alertStore";
import { ROUTES } from "@/constants/routes";

const DAY_MS = 24 * 60 * 60 * 1000;
const CRITICAL_RISK = 0.8; // risk score at or above this counts as critical

export default function AlertsBreakdownCard() {
  const navigate = useNavigate();
 const alerts = useAlerts();
  const now = Date.now();
  const todayAlerts =alerts.filter(
    (alert) => now - new Date(alert.generatedAt).getTime() <= DAY_MS,
  );

  const criticalCount = todayAlerts.filter(
    (alert) => alert.riskScore >= CRITICAL_RISK,
  ).length;

  const pendingCount = alerts.filter(
    (alert) => alert.status === "Pending Review",
  ).length;

  const countsByType = todayAlerts.reduce<Record<string, number>>(
    (acc, alert) => {
      acc[alert.alertType] = (acc[alert.alertType] ?? 0) + 1;
      return acc;
    },
    {},
  );

  const breakdown = Object.entries(countsByType).sort((a, b) => b[1] - a[1]);

  return (
    <StatDropdownCard
      title="AI Alerts Today"
      value={String(todayAlerts.length)}
      subtitle={`${criticalCount} critical discrepancies flagged`}
      icon={AlertTriangle}
      iconBg="#FEECEB"
      iconColor="#F04438"
      trend={{ value: "3.1%", direction: "down" }}
      dropdownTitle="Alerts by Type · Last 24 h"
    >
      {breakdown.length === 0 ? (
        <p className="px-1 py-2 text-xs text-muted-foreground">
          No alerts in the last 24 hours.
        </p>
      ) : (
        <div className="space-y-2.5">
          {breakdown.map(([type, count]) => (
            <div key={type} className="px-1">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold">{type}</span>
                <span className="text-muted-foreground">{count}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-destructive rounded-full"
                  style={{ width: `${(count / todayAlerts.length) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-border/60 px-1 pt-3 text-xs">
        <span className="text-muted-foreground">
          Pending review:{" "}
          <span className="font-semibold text-foreground">{pendingCount}</span>
        </span>
        <button
          type="button"
          onClick={() => navigate(ROUTES.AI_ALERTS)}
          className="font-semibold text-primary hover:underline"
        >
          View all alerts →
        </button>
      </div>
    </StatDropdownCard>
  );
}