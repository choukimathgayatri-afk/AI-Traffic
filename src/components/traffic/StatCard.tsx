import { cn } from "@/lib/utils";

interface Props {
  title: string;
  value: string | number;
  unit?: string;
  trend?: string;
  tone?: "default" | "good" | "warn" | "bad";
  icon?: React.ReactNode;
}

const toneClass: Record<NonNullable<Props["tone"]>, string> = {
  default: "text-primary",
  good: "text-accent",
  warn: "text-[var(--signal-yellow)]",
  bad: "text-destructive",
};

export function StatCard({ title, value, unit, trend, tone = "default", icon }: Props) {
  return (
    <div className="panel p-4 relative overflow-hidden">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{title}</p>
          <p className={cn("text-3xl font-semibold text-mono mt-1", toneClass[tone])}>
            {value}
            {unit && <span className="text-base text-muted-foreground ml-1">{unit}</span>}
          </p>
          {trend && <p className="text-[11px] text-muted-foreground mt-1">{trend}</p>}
        </div>
        {icon && <div className={cn("opacity-70", toneClass[tone])}>{icon}</div>}
      </div>
    </div>
  );
}

