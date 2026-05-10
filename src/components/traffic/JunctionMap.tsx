import { useEffect, useMemo, useState } from "react";
import type { Junction, SignalState } from "@/lib/traffic-data";
import { Car, MapPin, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  junction: Junction;
}

const signalColor: Record<SignalState, string> = {
  red: "bg-[var(--signal-red)] shadow-[0_0_18px_var(--signal-red)]",
  yellow: "bg-[var(--signal-yellow)] shadow-[0_0_18px_var(--signal-yellow)]",
  green: "bg-[var(--signal-green)] shadow-[0_0_18px_var(--signal-green)]",
};

const dirRotation: Record<string, number> = { N: 0, E: 90, S: 180, W: 270 };
const dirLabel: Record<string, string> = { N: "North Ave", E: "East Blvd", S: "South St", W: "West Rd" };

export function JunctionMap({ junction }: Props) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1200);
    return () => clearInterval(id);
  }, []);

  const greenDir = useMemo(
    () => junction.approaches.find((a) => a.signal === "green")?.dir ?? "N",
    [junction]
  );

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-slate-700 bg-[#e3e7ea] shadow-[0_0_80px_rgba(15,23,42,0.05)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.35),_transparent_20%),radial-gradient(circle_at_bottom_right,_rgba(59,130,246,0.08),_transparent_20%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.03)_1px,transparent_1px)] bg-[length:32px_32px] opacity-30" />

      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[18%] rounded-3xl bg-[#f8fafc] border border-slate-200/70 shadow-[0_8px_24px_rgba(15,23,42,0.08)]" />
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[18%] rounded-3xl bg-[#f8fafc] border border-slate-200/70 shadow-[0_8px_24px_rgba(15,23,42,0.08)]" />

      <div className="absolute inset-x-0 top-1/2 h-px bg-slate-300/30" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-slate-300/30" />

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-22 h-22 rounded-full bg-white border border-slate-300/80 shadow-[0_0_0_1px_rgba(15,23,42,0.02)] flex items-center justify-center text-[10px] uppercase tracking-[0.18em] text-slate-700">
        AI CORE
      </div>

      {junction.approaches.map((a) => {
        const rot = dirRotation[a.dir];
        const carCount = Math.min(8, Math.max(3, Math.ceil(a.vehicles / 5)));
        return (
          <div
            key={a.dir}
            className="absolute left-1/2 top-1/2 origin-top"
            style={{
              transform: `translateX(-50%) rotate(${rot}deg) translateY(-50%)`,
              width: "18%",
              height: "54%",
            }}
          >
            <div className="absolute inset-x-0 top-0 h-full px-1">
              <div className="absolute top-2 left-1/2 -translate-x-1/2 h-full w-10 border-l border-slate-400/30" />
              <div className="absolute top-2 left-1/2 -translate-x-1/2 h-full w-1 rounded-full bg-slate-200/80" />
              <div className="absolute top-12 left-1/2 -translate-x-1/2 h-full w-1 rounded-full bg-slate-200/80" />
            </div>
            <div className="absolute inset-x-0 top-8 h-[calc(100%-3rem)] rounded-3xl bg-[#f8fafc] border border-slate-300/60 shadow-[inset_0_0_20px_rgba(15,23,42,0.04)]" />
            <div className="relative h-full w-full">
              {Array.from({ length: carCount }).map((_, index) => {
                const base = (tick * 8 + index * 14) % 100;
                const position = base < 10 ? base + 10 : base;
                return (
                  <div
                    key={index}
                    className="absolute left-1/2 -translate-x-1/2"
                    style={{ top: `${position}%`, transition: "top 0.9s ease" }}
                  >
                    <Car
                      className={cn(
                        "h-4 w-4",
                        a.signal === "green" ? "text-emerald-600" : "text-slate-500"
                      )}
                      style={{ transform: `rotate(${-rot}deg)` }}
                    />
                  </div>
                );
              })}

              <div className="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-slate-500" style={{ transform: `translateX(-50%) rotate(${-rot}deg)` }}>
                <ArrowUp className="h-3 w-3" />
                {dirLabel[a.dir]}
              </div>

              <div className="absolute right-2 top-1/2 -translate-y-1/2 h-16 w-1 rounded-full bg-slate-300/50 overflow-hidden">
                <div
                  className={cn(
                    "absolute bottom-0 w-full",
                    a.density > 75 ? "bg-red-600" : a.density > 50 ? "bg-amber-400" : "bg-emerald-500"
                  )}
                  style={{ height: `${a.density}%` }}
                />
              </div>

              <div className="absolute left-1/2 top-0 -translate-x-1/2 h-3 w-3 rounded-full border border-slate-400/60 bg-white shadow-[0_0_10px_rgba(15,23,42,0.08)]" />
            </div>
          </div>
        );
      })}

      {junction.approaches.map((a) => {
        const rot = dirRotation[a.dir];
        return (
          <div
            key={a.dir + "-label"}
            className="absolute left-1/2 top-1/2 origin-top text-[11px] font-semibold text-slate-700"
            style={{
              transform: `translateX(-50%) rotate(${rot}deg) translateY(-61%)`,
              width: "170px",
            }}
          >
            <div className="flex items-center justify-center gap-2 rounded-full bg-white/90 border border-slate-200 px-3 py-1 shadow-[0_0_12px_rgba(15,23,42,0.08)]">
              <MapPin className="h-3.5 w-3.5 text-blue-500" />
              <span>{dirLabel[a.dir]}</span>
            </div>
          </div>
        );
      })}

      <div className="absolute top-3 right-3 rounded-2xl border border-slate-200/80 bg-white/95 px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-slate-700 shadow-[0_4px_30px_rgba(15,23,42,0.12)]">
        GREEN: <span className="text-emerald-600">{greenDir}</span>
      </div>
    </div>
  );
}

