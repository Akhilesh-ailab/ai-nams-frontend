import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  TrendingUp,
  PlusCircle,
  Pill,
  Download,
  CheckCircle2,
  Syringe,
  FileText,
  Users,
  Package,
  ClipboardCheck,
} from "lucide-react";
import RiskBreakdownCard from "@/components/common/RiskBreakdownCard";
import StockBreakdownCard from "@/components/common/StockBreakdownCard";
import QuickActionCard from "@/components/common/QuickActionCard";
import ConsumptionChart from "./ConsumptionChart";
import AlertsFeed from "./AlertsFeed";
import InventoryTable from "./InventoryTable";
import AlertsBreakdownCard from "@/components/common/AlertsBreakdownCard";
import ComplianceBreakdownCard from "@/components/common/ComplianceBreakdownCard";

import { ROUTES } from "@/constants/routes";
import { ROLE_OPTIONS } from "@/constants/roles";
import { usePermission } from "@/hooks/usePermission";
import type { RootState } from "@/redux/store";
import type { UserRole } from "@/types/auth";

const DASHBOARD_SUBTITLES: Record<UserRole, string> = {
  essential_narcotics_officer: "Hospital-Wide Narcotics Lifecycle & Compliance Overview",
  essential_nursing_narcotics_official: "Nursing Supervision, Ward Stock & Reconciliation Overview",
  narcotics_pharmacist: "Central Pharmacy Inventory, Receipts & Distribution Overview",
  end_user_doctor_consultant: "Clinical Prescribing, Patient Records & Dispensing Status",
  end_user_nursing_officials: "Patient Administration, Ward Stock & Dispensing Operations",
};

// const stats = [
//   {
//     title: "AI Alerts Today",
//     value: "12",
//     subtitle: "2 critical discrepancies flagged",
//     icon: AlertTriangle,
//     iconBg: "#FEECEB",
//     iconColor: "#F04438",
//     trend: { value: "3.1%", direction: "down" as const },
//   },
//   {
//     title: "Drugs at Risk",
//     value: "5",
//     subtitle: "Near expiry or low stock threshold",
//     icon: TrendingUp,
//     iconBg: "#FFF4E5",
//     iconColor: "#F79009",
//     badge: "High Risk",
//   },
//   {
//     title: "Compliance Score",
//     value: "94%",
//     subtitle: "NDPS Audit Preparedness",
//     icon: ShieldCheck,
//     iconBg: "#ECFEFF",
//     iconColor: "#0D9488",
//     trend: { value: "2.0%", direction: "up" as const },
//   },
// ];


export default function Dashboard() {
  const navigate = useNavigate();
  const user = useSelector((state: RootState) => state.auth.user);
  const role: UserRole = user?.role ?? "essential_narcotics_officer";
  const roleLabel = ROLE_OPTIONS.find((r) => r.value === role)?.label ?? "Officer";

  const { canAccess: canViewCentralInventory } = usePermission("centralInventory");
  const { canManage: canManageReceipts } = usePermission("bulkReceipt");
  const { canManage: canIssueDrugs } = usePermission("issueToDepartment");
  const { canAccess: canViewForecasting } = usePermission("aiForecasting");

  const [timeframe, setTimeframe] = useState("7D");
 
  const [toast, setToast] = useState<string | null>(null);

  const triggerToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight">Dashboard</h1>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
              {roleLabel}
            </span>
          </div>
          <p className="text-xs text-muted-foreground font-medium mt-0.5">
            {DASHBOARD_SUBTITLES[role]}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-card border border-border rounded-xl p-1 flex items-center text-xs">
            {["24H", "7D", "30D", "YTD"].map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                  timeframe === tf
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            onClick={() => triggerToast(`Generating ${roleLabel} Summary Report...`)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-card border border-border hover:bg-muted text-xs font-bold rounded-xl transition-all"
          >
            <Download size={14} className="text-primary" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${canViewCentralInventory ? "lg:grid-cols-4" : "lg:grid-cols-3"} gap-5`}>
        {canViewCentralInventory && <StockBreakdownCard />}
        <AlertsBreakdownCard />
<RiskBreakdownCard />
<ComplianceBreakdownCard />
      </div>

      {/* Role-Specific Quick Actions */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold tracking-wide">Quick Action</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Essential Narcotics Officer & Narcotics Pharmacist */}
          {canManageReceipts && (
            <QuickActionCard
              title="New Receipt"
              subtitle="Log a bulk drug receipt"
              icon={PlusCircle}
              cardClassName="bg-gradient-to-r from-indigo-50/80 to-blue-50/60 border-indigo-100 hover:border-indigo-300"
              iconClassName="text-indigo-600 border-indigo-200"
              arrowClassName="text-indigo-600 border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white"
onClick={() => navigate(ROUTES.PHARMACY_RECEIPT)}            />
          )}

          {canIssueDrugs && (
            <QuickActionCard
              title="Department Issue"
              subtitle="Issue stock to a department"
              icon={Pill}
              cardClassName="bg-gradient-to-r from-emerald-50/80 to-teal-50/60 border-emerald-100 hover:border-emerald-300"
              iconClassName="text-emerald-600 border-emerald-200"
              arrowClassName="text-emerald-600 border-emerald-200 group-hover:bg-emerald-600 group-hover:text-white"
onClick={() => navigate(ROUTES.PHARMACY_ISSUES)}            />
          )}

          {role === "essential_narcotics_officer" && (
  <QuickActionCard
    title="Compliance Check"
    subtitle="Review NDPS reconciliation & audit status"
    icon={ClipboardCheck}
    cardClassName="bg-gradient-to-r from-purple-50/80 to-cyan-50/60 border-purple-100 hover:border-purple-300"
    iconClassName="text-purple-600 border-purple-200"
    arrowClassName="text-purple-600 border-purple-200 group-hover:bg-purple-600 group-hover:text-white"
    onClick={() => navigate(ROUTES.COMPLIANCE)}
  />
)}

          {role === "narcotics_pharmacist" && (
            <QuickActionCard
              title="Drug Master & Batches"
              subtitle="Manage catalog, batches & expiry"
              icon={Package}
              cardClassName="bg-gradient-to-r from-cyan-50/80 to-sky-50/60 border-cyan-100 hover:border-cyan-300"
              iconClassName="text-cyan-600 border-cyan-200"
              arrowClassName="text-cyan-600 border-cyan-200 group-hover:bg-cyan-600 group-hover:text-white"
              onClick={() => navigate(ROUTES.PHARMACY_DRUGS)}
            />
          )}

          {/* Essential Nursing Narcotics Official */}
          {role === "essential_nursing_narcotics_official" && (
            <>
              <QuickActionCard
                title="Verify Dispensing"
                subtitle="Supervise patient-wise dispensing records"
                icon={Syringe}
                cardClassName="bg-gradient-to-r from-emerald-50/80 to-teal-50/60 border-emerald-100 hover:border-emerald-300"
                iconClassName="text-emerald-600 border-emerald-200"
                arrowClassName="text-emerald-600 border-emerald-200 group-hover:bg-emerald-600 group-hover:text-white"
                onClick={() => navigate(ROUTES.CLINICAL_DISPENSING)}
              />
              <QuickActionCard
                title="Department Stock Register"
                subtitle="Monitor ward-level stock balances"
                icon={Package}
                cardClassName="bg-gradient-to-r from-indigo-50/80 to-blue-50/60 border-indigo-100 hover:border-indigo-300"
                iconClassName="text-indigo-600 border-indigo-200"
                arrowClassName="text-indigo-600 border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white"
                onClick={() => navigate(ROUTES.PHARMACY_INVENTORY)}
              />
              <QuickActionCard
                title="Stock Reconciliation"
                subtitle="Audit nursing compliance & discrepancies"
                icon={ClipboardCheck}
                cardClassName="bg-gradient-to-r from-purple-50/80 to-cyan-50/60 border-purple-100 hover:border-purple-300"
                iconClassName="text-purple-600 border-purple-200"
                arrowClassName="text-purple-600 border-purple-200 group-hover:bg-purple-600 group-hover:text-white"
                onClick={() => navigate(ROUTES.COMPLIANCE)}
              />
            </>
          )}

          {/* End-User Doctor / Consultant */}
          {role === "end_user_doctor_consultant" && (
            <>
              <QuickActionCard
                title="Write Prescription"
                subtitle="Prescribe Essential Narcotic Drugs"
                icon={FileText}
                cardClassName="bg-gradient-to-r from-indigo-50/80 to-blue-50/60 border-indigo-100 hover:border-indigo-300"
                iconClassName="text-indigo-600 border-indigo-200"
                arrowClassName="text-indigo-600 border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white"
                onClick={() => navigate(ROUTES.CLINICAL_PRESCRIPTIONS)}
              />
              <QuickActionCard
                title="Patient Records"
                subtitle="Register patients & update diagnosis"
                icon={Users}
                cardClassName="bg-gradient-to-r from-emerald-50/80 to-teal-50/60 border-emerald-100 hover:border-emerald-300"
                iconClassName="text-emerald-600 border-emerald-200"
                arrowClassName="text-emerald-600 border-emerald-200 group-hover:bg-emerald-600 group-hover:text-white"
                onClick={() => navigate(ROUTES.CLINICAL_PATIENTS)}
              />
              <QuickActionCard
                title="Dispensing Status"
                subtitle="View patient administration progress"
                icon={Syringe}
                cardClassName="bg-gradient-to-r from-cyan-50/80 to-sky-50/60 border-cyan-100 hover:border-cyan-300"
                iconClassName="text-cyan-600 border-cyan-200"
                arrowClassName="text-cyan-600 border-cyan-200 group-hover:bg-cyan-600 group-hover:text-white"
                onClick={() => navigate(ROUTES.CLINICAL_DISPENSING)}
              />
            </>
          )}

          {/* End-User Nursing Officials */}
          {role === "end_user_nursing_officials" && (
            <>
              <QuickActionCard
                title="Patient Dispensing"
                subtitle="Record administered narcotics & signatures"
                icon={Syringe}
                cardClassName="bg-gradient-to-r from-emerald-50/80 to-teal-50/60 border-emerald-100 hover:border-emerald-300"
                iconClassName="text-emerald-600 border-emerald-200"
                arrowClassName="text-emerald-600 border-emerald-200 group-hover:bg-emerald-600 group-hover:text-white"
                onClick={() => navigate(ROUTES.CLINICAL_DISPENSING)}
              />
              <QuickActionCard
                title="Update Ward Stock"
                subtitle="Log departmental stock transactions"
                icon={Package}
                cardClassName="bg-gradient-to-r from-indigo-50/80 to-blue-50/60 border-indigo-100 hover:border-indigo-300"
                iconClassName="text-indigo-600 border-indigo-200"
                arrowClassName="text-indigo-600 border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white"
                onClick={() => navigate(ROUTES.PHARMACY_INVENTORY)}
              />
              <QuickActionCard
                title="Active Prescriptions"
                subtitle="View doctor orders for ward patients"
                icon={FileText}
                cardClassName="bg-gradient-to-r from-cyan-50/80 to-sky-50/60 border-cyan-100 hover:border-cyan-300"
                iconClassName="text-cyan-600 border-cyan-200"
                arrowClassName="text-cyan-600 border-cyan-200 group-hover:bg-cyan-600 group-hover:text-white"
                onClick={() => navigate(ROUTES.CLINICAL_PRESCRIPTIONS)}
              />
            </>
          )}
        </div>
      </div>

      {/* Analytics & Alerts */}
      <div className={`grid grid-cols-1 ${canViewForecasting ? "lg:grid-cols-3" : "lg:grid-cols-1"} gap-6`}>
        {canViewForecasting && <ConsumptionChart />}
        <AlertsFeed />
      </div>

{canViewCentralInventory && <InventoryTable />}
      
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs border border-teal-500/40">
          <CheckCircle2 size={18} className="text-success shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}