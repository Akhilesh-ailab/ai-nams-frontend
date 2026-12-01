import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import MetricGrid from "@/components/common/MetricGrid";
import TableTitle from "@/components/common/TableTitle";
import DataTable, { type Column } from "@/components/common/DataTable";
import YesNoBadge from "@/components/common/YesNoBadge";
import FormField from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { OUTCOME_REPORTS } from "@/constants/outcomeReportMockData";
import { REPORT_CATALOG } from "@/constants/reportCatalog";
import { SELECT_CLASS } from "@/constants/formStyles";
import { downloadCsv } from "@/lib/csvUtils";
import { outcomeReportToRows } from "@/lib/reportUtils";
import { formatMonth } from "@/lib/forecastUtils";
import { usePermission } from "@/hooks/usePermission";
import type { UserRole } from "@/types/auth";
import type { DepartmentOutcome } from "@/types/report";

const REPORT_TITLES: Record<UserRole, { title: string; subtitle: string }> = {
  essential_narcotics_officer: {
    title: "Hospital-Wide Narcotics Reports",
    subtitle: "Complete hospital outcome report and downloadable NDPS audit logs",
  },
  essential_nursing_narcotics_official: {
    title: "Nursing Supervision Reports",
    subtitle: "Departmental stock reconciliation, dispensing verification, and nursing compliance reports",
  },
  narcotics_pharmacist: {
    title: "Central Pharmacy Reports",
    subtitle: "Bulk receipts, central stock balances, department issues, and pharmacy compliance reports",
  },
  end_user_doctor_consultant: {
    title: "Clinical Narcotics Reports",
    subtitle: "Patient-level END therapy outcomes, prescription logs, and dispensing status",
  },
  end_user_nursing_officials: {
    title: "Ward Dispensing Reports",
    subtitle: "Patient administration logs and departmental stock balance summaries",
  },
};

const departmentColumns: Column<DepartmentOutcome>[] = [
  {
    key: "department",
    label: "Department",
    render: (row) => (
      <span className="font-bold">{row.department}</span>
    ),
  },
  {
    key: "monthlyConsumption",
    label: "Monthly Department Consumption (units)",
    render: (row) => (
      <span className="font-black">{row.monthlyConsumption}</span>
    ),
  },
  {
    key: "stockOutOccurred",
    label: "Stock-Out Occurred?",
    render: (row) => (
      <YesNoBadge value={row.stockOutOccurred} goodWhen={false} />
    ),
  },
  {
    key: "overstockingObserved",
    label: "Overstocking Observed?",
    render: (row) => (
      <YesNoBadge value={row.overstockingObserved} goodWhen={false} />
    ),
  },
];

export default function Reports() {
  const { role, isFullAdmin } = usePermission("reports");
  const activeRole: UserRole = role ?? "essential_narcotics_officer";
  const headerCopy = REPORT_TITLES[activeRole];

  const [month, setMonth] = useState(OUTCOME_REPORTS[0].month);

  const report =
    OUTCOME_REPORTS.find((item) => item.month === month) ??
    OUTCOME_REPORTS[0];

  const stamp = new Date().toLocaleDateString("en-CA");

  // Determine visible outcome sections per role
  const showPharmacySection =
    isFullAdmin || activeRole === "narcotics_pharmacist";
  const showDepartmentSection =
    isFullAdmin ||
    activeRole === "essential_nursing_narcotics_official" ||
    activeRole === "narcotics_pharmacist" ||
    activeRole === "end_user_nursing_officials";
  const showPatientSection =
    isFullAdmin ||
    activeRole === "essential_nursing_narcotics_official" ||
    activeRole === "end_user_doctor_consultant" ||
    activeRole === "end_user_nursing_officials";
  const showSystemSection =
    isFullAdmin || activeRole === "narcotics_pharmacist";

  // Filter downloadable CSV reports per role responsibility
  const visibleCatalog = useMemo(() => {
    if (isFullAdmin) return REPORT_CATALOG;

    return REPORT_CATALOG.filter((item) => {
      const key = `${item.id} ${item.name} ${item.description}`.toLowerCase();

      if (activeRole === "narcotics_pharmacist") {
        return (
          key.includes("drug") ||
          key.includes("receipt") ||
          key.includes("procurement") ||
          key.includes("issue") ||
          key.includes("stock") ||
          key.includes("pharmacy") ||
          key.includes("compliance")
        );
      }

      if (activeRole === "essential_nursing_narcotics_official") {
        return (
          key.includes("department") ||
          key.includes("stock") ||
          key.includes("dispens") ||
          key.includes("compliance") ||
          key.includes("alert")
        );
      }

      if (activeRole === "end_user_doctor_consultant") {
        return (
          key.includes("patient") ||
          key.includes("prescription") ||
          key.includes("dispens") ||
          key.includes("clinical")
        );
      }

      if (activeRole === "end_user_nursing_officials") {
        return (
          key.includes("dispens") ||
          key.includes("department") ||
          key.includes("stock")
        );
      }

      return true;
    });
  }, [activeRole, isFullAdmin]);

  return (
    <>
      <PageHeader
        title={headerCopy.title}
        subtitle={headerCopy.subtitle}
        actionLabel={isFullAdmin ? "Download Full Outcome Report" : undefined}
        actionIcon={isFullAdmin ? <Download className="h-4 w-4" /> : undefined}
        onAction={
          isFullAdmin
            ? () =>
                downloadCsv(
                  `outcome-report-${report.month}.csv`,
                  outcomeReportToRows(report),
                )
            : undefined
        }
      />

      <div className="mb-6 max-w-xs">
        <FormField label="Report Month">
          <select
            className={SELECT_CLASS}
            value={month}
            onChange={(event) => setMonth(event.target.value)}
          >
            {OUTCOME_REPORTS.map((item) => (
              <option key={item.month} value={item.month}>
                {formatMonth(item.month)}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="space-y-6">
        {/* Central Pharmacy Level */}
        {showPharmacySection && (
          <MetricGrid
            title="Central Pharmacy Level"
            items={[
              {
                label: "Monthly Bulk Receipt Quantity",
                value: `${report.monthlyBulkReceiptQuantity} units`,
              },
              {
                label: "Monthly Department Issue Total",
                value: `${report.monthlyDepartmentIssueTotal} units`,
              },
              {
                label: "Monthly Stock Discrepancy",
                value: `${report.monthlyStockDiscrepancy} units`,
              },
            ]}
          />
        )}

        {/* Department Level */}
        {showDepartmentSection && (
          <div className="interactive-card overflow-hidden rounded-xl border border-border/60 bg-card">
            <DataTable
              columns={departmentColumns}
              rows={report.departments}
              getRowId={(row) => row.department}
              header={<TableTitle title="Department Level" />}
            />
          </div>
        )}

        {/* Patient Level */}
        {showPatientSection && (
          <MetricGrid
            title="Patient Level"
            items={[
              {
                label: "Total Patients Receiving END",
                value: String(report.totalPatientsReceivingEnd),
              },
              {
                label: "Average Dose per Patient",
                value: `${report.averageDosePerPatientMg} mg`,
              },
              {
                label: "AI-Flagged Prescriptions",
                value: String(report.aiFlaggedPrescriptions),
              },
            ]}
          />
        )}

        {/* System Performance */}
        {showSystemSection && (
          <MetricGrid
            title="System Performance"
            items={[
              {
                label: "Time to Detect Discrepancy",
                value: `${report.timeToDetectDiscrepancyHours} hours`,
              },
              {
                label: "Forecast Error (Actual − Predicted)",
                value: `${report.forecastErrorUnits} units`,
              },
              {
                label: "Alert Response Time",
                value: `${report.alertResponseMinutes} minutes`,
              },
            ]}
          />
        )}

        {/* Downloadable Reports */}
        <div className="space-y-3">
          <div>
            <h2 className="text-base font-extrabold">
              Downloadable Reports
            </h2>
            <p className="text-xs text-muted-foreground">
              Role-scoped CSV exports for audit and clinical review
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleCatalog.map((definition) => (
              <Card
                key={definition.id}
                className="interactive-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold">
                        {definition.name}
                      </h3>

                      <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-primary">
                        {definition.crfSection}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {definition.description}
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-2"
                    onClick={() =>
                      downloadCsv(
                        `${definition.id}-${stamp}.csv`,
                        definition.buildRows(),
                      )
                    }
                  >
                    <Download className="h-4 w-4" />
                    Download CSV
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}