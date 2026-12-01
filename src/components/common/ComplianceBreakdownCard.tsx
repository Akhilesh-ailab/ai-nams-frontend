import { ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import StatDropdownCard from "@/components/common/StatDropdownCard";
import { INITIAL_COMPLIANCE_RECORDS } from "@/constants/complianceMockData";
import { ROUTES } from "@/constants/routes";
import type { ComplianceRecord } from "@/types/compliance";

const CHECKS = [
  { key: "dailyClosingBalance", label: "Daily closing balance" },
  { key: "doubleLockStorage", label: "Double lock storage" },
  { key: "dualSignature", label: "Dual signature system" },
  { key: "monthlyReconciliation", label: "Monthly reconciliation" },
  { key: "inspectionReady", label: "Inspection ready" },
] as const;

export default function ComplianceBreakdownCard() {
  const navigate = useNavigate();

  // Use only the most recent check for each area.
  const latestByArea = new Map<string, ComplianceRecord>();
  for (const record of INITIAL_COMPLIANCE_RECORDS) {
    const existing = latestByArea.get(record.area);
    if (!existing || record.date > existing.date) {
      latestByArea.set(record.area, record);
    }
  }
  const latest = [...latestByArea.values()];

  const average = latest.length
    ? Math.round(latest.reduce((sum, r) => sum + r.score, 0) / latest.length)
    : 0;

  const failures = latest.flatMap((record) =>
    CHECKS.filter((check) => !record[check.key]).map((check) => ({
      area: record.area,
      label: check.label,
    })),
  );

  return (
    <StatDropdownCard
      title="Compliance Score"
      value={`${average}%`}
      subtitle="NDPS Audit Preparedness"
      icon={ShieldCheck}
      iconBg="#ECFEFF"
      iconColor="#0D9488"
      trend={{ value: "2.0%", direction: "up" }}
      dropdownTitle="Score by Area · Latest Check"
      align="end"
    >
      <div className="space-y-2.5">
        {latest.map((record) => (
          <div key={record.area} className="px-1">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold">{record.area}</span>
              <span className="text-muted-foreground">{record.score}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className={
                  record.score >= 90
                    ? "h-full bg-primary rounded-full"
                    : "h-full bg-warning rounded-full"
                }
                style={{ width: `${record.score}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 border-t border-border/60 px-1 pt-3 text-xs">
        {failures.length === 0 ? (
          <p className="text-muted-foreground">All checks passed.</p>
        ) : (
          <div className="space-y-1">
            <p className="font-semibold">Needs attention</p>
            {failures.map((failure) => (
              <p
                key={`${failure.area}-${failure.label}`}
                className="text-muted-foreground"
              >
                {failure.area}: {failure.label}
              </p>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => navigate(ROUTES.COMPLIANCE)}
          className="mt-3 font-semibold text-primary hover:underline"
        >
          Open compliance →
        </button>
      </div>
    </StatDropdownCard>
  );
}