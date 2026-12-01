import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSelector } from "react-redux";
import { Clock, CheckCircle2, XCircle, Target } from "lucide-react";

import PageHeader from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import FormDialog from "@/components/common/FormDialog";
import FormField from "@/components/forms/FormField";

import {
  ACTION_OPTIONS,
  ALERT_FILTERS,
  VALIDATION_OPTIONS,
} from "@/constants/aiOptions";
import { SELECT_CLASS } from "@/constants/formStyles";

import {
  alertReviewSchema,
  type AlertReviewFormValues,
} from "@/lib/validations/alertReview";

import {
  formatDateTime,
  formatResponseTime,
  getRiskLevel,
} from "@/lib/alertUtils";

import { reviewAlert, useAlerts } from "@/lib/alertStore";

import { usePermission } from "@/hooks/usePermission";
import type { RootState } from "@/redux/store";
import type {
  AiAlertRecord,
  ActionTaken,
  ValidationResult,
} from "@/types/aiAlert";

const riskClass = {
  High: "bg-destructive/10 text-destructive",
  Medium: "bg-warning/10 text-warning",
  Low: "bg-muted text-muted-foreground",
} as const;

const validationClass = {
  "True Positive": "bg-destructive/10 text-destructive",
  "False Positive": "bg-muted text-muted-foreground",
} as const;

const emptyReview: AlertReviewFormValues = {
  validation: "",
  actionTaken: "",
};

export default function Alerts() {
  const user = useSelector((state: RootState) => state.auth.user);
  const { canSupervise: canReview } = usePermission("aiAlerts");

  // Shared alert store: the same list the bell, dashboard and sidebar use.
  const alerts = useAlerts();
  const [filter, setFilter] =
    useState<(typeof ALERT_FILTERS)[number]>("All");
  const [selected, setSelected] = useState<AiAlertRecord | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AlertReviewFormValues>({
    resolver: zodResolver(alertReviewSchema),
    defaultValues: emptyReview,
  });

  const closeDialog = () => {
    reset();
    setSelected(null);
  };

  const onSubmit = async (data: AlertReviewFormValues) => {
    if (!selected || !canReview) return;

    await new Promise((resolve) => setTimeout(resolve, 500)); // TODO: replace with real API call

    reviewAlert(selected.id, {
      validation: data.validation as ValidationResult,
      actionTaken: data.actionTaken as ActionTaken,
      reviewedBy: user?.fullName ?? "Unknown",
    });

    closeDialog();
  };

  const pending = alerts.filter(
    (alert) => alert.status === "Pending Review",
  ).length;

  const truePositives = alerts.filter(
    (alert) => alert.validation === "True Positive",
  ).length;

  const falsePositives = alerts.filter(
    (alert) => alert.validation === "False Positive",
  ).length;

  const reviewed = truePositives + falsePositives;

  const accuracy =
    reviewed > 0
      ? Math.round((truePositives / reviewed) * 100)
      : null;

  const stats = [
    {
      title: "Pending Review",
      value: String(pending),
      subtitle: "Awaiting supervisory review",
      icon: Clock,
      iconBg: "#FFF4E5",
      iconColor: "#F79009",
    },
    {
      title: "True Positive",
      value: String(truePositives),
      subtitle: "Confirmed as real issues",
      icon: CheckCircle2,
      iconBg: "#FEECEB",
      iconColor: "#F04438",
    },
    {
      title: "False Positive",
      value: String(falsePositives),
      subtitle: "Dismissed as false alarms",
      icon: XCircle,
      iconBg: "#F1F5F9",
      iconColor: "#64748B",
    },
    {
      title: "Alert Accuracy",
      value: accuracy === null ? "—" : `${accuracy}%`,
      subtitle: "True positives among reviewed alerts",
      icon: Target,
      iconBg: "#ECFEFF",
      iconColor: "#0D9488",
    },
  ];

  const rows =
    filter === "All"
      ? alerts
      : alerts.filter((alert) => alert.status === filter);

  const columns: Column<AiAlertRecord>[] = [
    {
      key: "generatedAt",
      label: "Generated",
      render: (row) => formatDateTime(row.generatedAt),
    },
    {
      key: "alertType",
      label: "Alert Type",
      render: (row) => (
        <div className="space-y-1">
          <span className="font-bold">{row.alertType}</span>
          <p className="text-[10px] text-muted-foreground">
            {row.source ?? "AI (sample)"}
          </p>
        </div>
      ),
    },
    { key: "drugName", label: "Drug" },
    { key: "department", label: "Department" },
    {
      key: "riskScore",
      label: "AI Risk",
      render: (row) => {
        const level = getRiskLevel(row.riskScore);

        return (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${riskClass[level]}`}
          >
            {Math.round(row.riskScore * 100)}% · {level}
          </span>
        );
      },
    },
    {
      key: "reason",
      label: "Why the AI flagged this",
      render: (row) => (
        <span className="block max-w-[18rem] whitespace-normal text-xs text-muted-foreground">
          {row.reason}
        </span>
      ),
    },
    {
      key: "validation",
      label: "Validation Result",
      render: (row) =>
        row.validation ? (
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${validationClass[row.validation]}`}
          >
            {row.validation}
          </span>
        ) : (
          <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-bold text-warning">
            Pending Review
          </span>
        ),
    },
    {
      key: "actionTaken",
      label: "Action Taken",
      render: (row) => row.actionTaken ?? "—",
    },
    {
      key: "reviewedAt",
      label: "Response Time",
      render: (row) =>
        formatResponseTime(row.generatedAt, row.reviewedAt),
    },
    {
      key: "id",
      label: "Action",
      align: "right",
      render: (row) =>
        row.status === "Pending Review" && canReview ? (
          <button
            onClick={() => setSelected(row)}
            className="rounded-lg bg-secondary px-3 py-1 text-[11px] font-bold text-primary transition-colors hover:bg-secondary/70"
          >
            Review
          </button>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title="AI Alerts"
        subtitle="Discrepancy and clinical alerts raised by the AI engine for supervisory validation"
      />

      <div className="mb-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="interactive-card flex items-center gap-4 rounded-xl border border-border/60 bg-card p-4"
          >
            <div
              className="shrink-0 rounded-lg p-3"
              style={{
                backgroundColor: stat.iconBg,
                color: stat.iconColor,
              }}
            >
              <stat.icon className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">
                {stat.title}
              </p>
              <p className="text-2xl font-bold tabular-nums">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {stat.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {ALERT_FILTERS.map((item) => (
          <button
            key={item}
            onClick={() => setFilter(item)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
              filter === item
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {item}
          </button>
        ))}

        {!canReview && (
          <span className="text-xs text-muted-foreground">
            Only Essential Narcotics Officers, Essential Nursing Officials, and Narcotics Pharmacists can validate alerts. You are viewing in read-only mode.
          </span>
        )}
      </div>

      <div className="interactive-card overflow-hidden rounded-xl border border-border/60 bg-card">
        <DataTable
          columns={columns}
          rows={rows}
          getRowId={(row) => row.id}
          emptyMessage="No alerts in this view"
        />
      </div>

      {canReview && (
        <FormDialog
          open={selected !== null}
          title="Review AI Alert"
          onClose={closeDialog}
          onSubmit={handleSubmit(onSubmit)}
          submitLabel={isSubmitting ? "Saving..." : "Save Review"}
          loading={isSubmitting}
        >
          <div className="space-y-4">
            {selected && (
              <div className="space-y-1 rounded-xl border border-border/60 bg-muted/50 p-3 text-sm">
                <p>
                  <span className="font-bold">{selected.alertType}</span>
                  {" · "}
                  {selected.drugName}
                  {" · "}
                  {selected.department}
                </p>

                <p className="text-xs text-muted-foreground">
                  {selected.reason}
                </p>

                <p className="text-xs">
                  AI Risk:{" "}
                  <strong>
                    {Math.round(selected.riskScore * 100)}%
                  </strong>
                </p>
              </div>
            )}

            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-4"
            >
              <FormField
                label="Validation Result"
                error={errors.validation?.message}
              >
                <select
                  className={SELECT_CLASS}
                  {...register("validation")}
                >
                  <option value="" disabled>
                    Select result
                  </option>

                  {VALIDATION_OPTIONS.map((validation) => (
                    <option key={validation} value={validation}>
                      {validation}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                label="Action Taken"
                error={errors.actionTaken?.message}
              >
                <select
                  className={SELECT_CLASS}
                  {...register("actionTaken")}
                >
                  <option value="" disabled>
                    Select action
                  </option>

                  {ACTION_OPTIONS.map((action) => (
                    <option key={action} value={action}>
                      {action}
                    </option>
                  ))}
                </select>
              </FormField>
            </form>
          </div>
        </FormDialog>
      )}
    </>
  );
}