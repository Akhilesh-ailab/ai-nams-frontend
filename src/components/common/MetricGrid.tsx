import { Card, CardContent } from "@/components/ui/card";

export interface MetricItem {
  label: string;
  value: string | number;
  subtitle?: string;
}

export interface MetricGridProps {
  title: string;
  subtitle?: string;
  items: MetricItem[];
}

export default function MetricGrid({ title, subtitle, items }: MetricGridProps) {
  return (
    <Card className="interactive-card overflow-hidden rounded-xl border border-border/60 bg-card">
      <CardContent className="space-y-4 p-6">
        <div>
          <h3 className="text-base font-extrabold">{title}</h3>
          {subtitle && (
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.label}
              className="interactive-card rounded-xl border border-border/60 bg-muted/40 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <p className="text-xs text-muted-foreground">{item.label}</p>
              <p className="mt-1 text-lg font-black">{item.value}</p>
              {item.subtitle && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.subtitle}
                </p>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}