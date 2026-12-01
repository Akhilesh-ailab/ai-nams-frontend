import { TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import StatDropdownCard from "@/components/common/StatDropdownCard";
import { INITIAL_INVENTORY } from "@/constants/dashboardMockData";
import { ROUTES } from "@/constants/routes";

export default function RiskBreakdownCard() {
  const navigate = useNavigate();

  const atRisk = INITIAL_INVENTORY.map((item) => {
    const reasons: string[] = [];

    if (item.status === "Low Stock") reasons.push("Low stock");
    if (item.risk === "High") reasons.push("High AI risk");

    return { item, reasons };
  }).filter((entry) => entry.reasons.length > 0);

  return (
    <StatDropdownCard
      title="Drugs at Risk"
      value={String(atRisk.length)}
      subtitle="Low stock or high AI risk"
      icon={TrendingUp}
      iconBg="#FFF4E5"
      iconColor="#F79009"
      badge={atRisk.length > 0 ? "High Risk" : undefined}
      dropdownTitle="At-Risk Drugs"
      align="center"
    >
      {atRisk.length === 0 ? (
        <p className="px-1 py-2 text-xs text-muted-foreground">
          No drugs are currently at risk.
        </p>
      ) : (
        <div className="space-y-2.5">
          {atRisk.map(({ item, reasons }) => (
            <div key={item.id} className="px-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">{item.name}</span>
                <span className="text-muted-foreground">
                  {item.stock} {item.unit}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {item.location} · {reasons.join(", ")}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 border-t border-border/60 px-1 pt-3 text-xs">
        <button
          type="button"
          onClick={() => navigate(ROUTES.PHARMACY_INVENTORY)}
          className="font-semibold text-primary hover:underline"
        >
          Open inventory →
        </button>
      </div>
    </StatDropdownCard>
  );
}