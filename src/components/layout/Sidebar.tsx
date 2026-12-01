import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  LayoutDashboard, Pill, Receipt, Package, ArrowLeftRight,
  Users, FileText, Syringe, AlertTriangle, TrendingUp,
  BarChart3, ShieldCheck, FileBarChart, Lock, X,
} from "lucide-react";
import Logo from "@/components/common/Logo";
import { cn } from "@/lib/utils";
import { ROUTES } from "@/constants/routes";
import {
  ALERT_ROLES,
  CENTRAL_PHARMACY_ROLES,
  CLINICAL_ROLES,
  COMPLIANCE_ROLES,
  DEPARTMENT_STOCK_ROLES,
  FORECAST_ROLES,
  getAccessLevel,
  REPORT_ROLES,
  type AppModule,
} from "@/constants/permissions";
import { useAlerts } from "@/lib/alertStore";
import type { RootState } from "@/redux/store";
import type { MenuGroup } from "@/types/navigation";

interface ExtendedMenuGroup extends Omit<MenuGroup, "items"> {
  items: (MenuGroup["items"][number] & { module?: AppModule })[];
}

const menuGroups: ExtendedMenuGroup[] = [
  {
    section: "",
    items: [{ title: "Dashboard", path: ROUTES.DASHBOARD, icon: LayoutDashboard, module: "dashboard" }],
  },
  {
    section: "Pharmacy",
    items: [
      { title: "Drugs", path: ROUTES.PHARMACY_DRUGS, icon: Pill, allowedRoles: CENTRAL_PHARMACY_ROLES, module: "drugMaster" },
      { title: "Receipt", path: ROUTES.PHARMACY_RECEIPT, icon: Receipt, allowedRoles: CENTRAL_PHARMACY_ROLES, module: "bulkReceipt" },
      { title: "Department Stock", path: ROUTES.PHARMACY_INVENTORY, icon: Package, allowedRoles: DEPARTMENT_STOCK_ROLES, module: "departmentalStock" },
      { title: "Issues", path: ROUTES.PHARMACY_ISSUES, icon: ArrowLeftRight, allowedRoles: CENTRAL_PHARMACY_ROLES, module: "issueToDepartment" },
    ],
  },
  {
    section: "Clinical",
    items: [
      { title: "Patients", path: ROUTES.CLINICAL_PATIENTS, icon: Users, allowedRoles: CLINICAL_ROLES, module: "patientRecords" },
      { title: "Prescriptions", path: ROUTES.CLINICAL_PRESCRIPTIONS, icon: FileText, allowedRoles: CLINICAL_ROLES, module: "prescriptions" },
      { title: "Dispensing", path: ROUTES.CLINICAL_DISPENSING, icon: Syringe, allowedRoles: CLINICAL_ROLES, module: "patientDispensing" },
    ],
  },
  {
    section: "AI Analytics",
    items: [
      { title: "Alerts", path: ROUTES.AI_ALERTS, icon: AlertTriangle, allowedRoles: ALERT_ROLES, module: "aiAlerts" },
      { title: "Forecasting", path: ROUTES.AI_FORECASTING, icon: TrendingUp, allowedRoles: FORECAST_ROLES, module: "aiForecasting" },
      { title: "Analytics", path: ROUTES.AI_ANALYTICS, icon: BarChart3, allowedRoles: FORECAST_ROLES, module: "aiForecasting" },
    ],
  },
  {
    section: "",
    items: [
      { title: "Compliance", path: ROUTES.COMPLIANCE, icon: ShieldCheck, allowedRoles: COMPLIANCE_ROLES, module: "compliance" },
      { title: "Reports", path: ROUTES.REPORTS, icon: FileBarChart, allowedRoles: REPORT_ROLES, module: "reports" },
    ],
  },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const user = useSelector((state: RootState) => state.auth.user);
  const role = user?.role;

  // Live count of alerts still waiting for review (shared alert store).
  const pendingAlerts = useAlerts().filter(
    (alert) => alert.status === "Pending Review",
  ).length;

  const visibleGroups = menuGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.allowedRoles || (role && item.allowedRoles.includes(role))),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} />}

      <aside
        className={cn(
          "fixed left-0 top-0 z-40 flex h-screen w-[260px] flex-col justify-between overflow-y-auto border-r border-border bg-card transition-transform duration-200",
          open ? "translate-x-0" : "-translate-x-full",
          "lg:translate-x-0"
        )}
      >
        <div>
          <div className="flex items-center justify-between gap-3 px-5 py-5">
            <Logo size="md" showTagline />
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground lg:hidden">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="border-t border-border" />
          <nav className="py-2">
            {visibleGroups.map((group, i) => (
              <div key={i} className="mb-1">
                {group.section && (
                  <p className="px-5 pb-1 pt-4 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {group.section}
                  </p>
                )}
                {group.items.map((item) => {
                  const access = item.module ? getAccessLevel(role, item.module) : "full";
                  const isViewOnly = access === "view" && item.module !== "reports";

                  const badge =
                    item.path === ROUTES.AI_ALERTS
                      ? pendingAlerts > 0
                        ? String(pendingAlerts)
                        : undefined
                      : item.badge;

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          "mx-3 my-0.5 flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                          isActive ? "border border-primary/15 bg-secondary text-primary" : "text-foreground/70 hover:bg-muted"
                        )
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <item.icon className="h-4 w-4" />
                        {item.title}
                      </span>
                      <span className="flex items-center gap-1.5">
                        {isViewOnly && (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            View
                          </span>
                        )}
                        {badge && (
                          <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold text-destructive">
                            {badge}
                          </span>
                        )}
                      </span>
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="border-t border-border p-4">
          <div className="space-y-2 rounded-2xl border border-teal-900/40 bg-gradient-to-r from-slate-900 to-teal-950 p-3 text-xs text-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-300">
                <Lock size={12} />
                <span>Double-Lock Storage Active</span>
              </div>
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
            </div>
            <p className="text-[10px] text-slate-300">AIIMS Raipur — Central Pharmacy</p>
          </div>
        </div>
      </aside>
    </>
  );
}