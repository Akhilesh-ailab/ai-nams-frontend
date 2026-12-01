import type { ElementType, ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface StatDropdownCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: ElementType;
  iconBg: string;
  iconColor: string;
  trend?: { value: string; direction: "up" | "down" };
  badge?: string;
  dropdownTitle: string;
  align?: "start" | "center" | "end";
  children: ReactNode;
}

export default function StatDropdownCard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconBg,
  iconColor,
  trend,
  badge,
  dropdownTitle,
  align = "start",
  children,
}: StatDropdownCardProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{ backgroundColor: iconBg }}
              >
                <Icon className="h-5 w-5" style={{ color: iconColor }} />
              </div>
              {trend && (
                <span
                  className={cn(
                    "flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold border",
                    trend.direction === "up"
                      ? "bg-success/10 text-success border-success/20"
                      : "bg-destructive/10 text-destructive border-destructive/20",
                  )}
                >
                  {trend.direction === "up" ? (
                    <ArrowUp className="h-3 w-3" />
                  ) : (
                    <ArrowDown className="h-3 w-3" />
                  )}
                  {trend.value}
                </span>
              )}
              {badge && !trend && (
                <span className="text-[11px] font-bold text-warning bg-warning/10 px-2 py-0.5 rounded-full border border-warning/20">
                  {badge}
                </span>
              )}
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">
                  {title}
                </p>
                <p className="text-3xl font-black tracking-tight mt-1">
                  {value}
                </p>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground mb-1" />
            </div>
            <p className="text-[10px] text-muted-foreground mt-2 font-medium">
              {subtitle} · tap for breakdown
            </p>
          </CardContent>
        </Card>
      </DropdownMenuTrigger>

      <DropdownMenuContent align={align} className="w-72 p-3">
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide px-1 pb-2">
          {dropdownTitle}
        </p>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}