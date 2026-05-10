import { Fragment as FragmentRow } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Ambulance,
  Camera,
  Cloud,
  Droplets,
  Gauge,
  MapPin,
  Radio,
  Siren,
  Timer,
  TrafficCone,
  Wind,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StatCard } from "@/components/traffic/StatCard";
import { JunctionMap } from "@/components/traffic/JunctionMap";
import { LiveCamera } from "@/components/traffic/LiveCamera";
import {
  flowSeries,
  genEmergency,
  genIncidents,
  genJunctions,
  vehicleMix,
  type EmergencyVehicle,
  type Incident,
  type Junction,
} from "@/lib/traffic-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  component: Dashboard,
  head: () => ({
    meta: [
      { title: "SmartJunction AI — Live Traffic Control" },
      {
        name: "description",
        content:
          "AI-powered traffic management dashboard with real-time vehicle detection, signal optimization, congestion prediction and emergency priority.",
      },
    ],
  }),
});

const sevTone: Record<Incident["severity"], string> = {
  low: "text-muted-foreground border-border",
  medium: "text-[var(--signal-yellow)] border-[var(--signal-yellow)]/40",
  high: "text-destructive border-destructive/50",
};

function Dashboard() {
  const [mounted, setMounted] = useState(false);
  const [junctions, setJunctions] = useState<Junction[]>(() => genJunctions());
  const [activeId, setActiveId] = useState<string>("J1");
  const [incidents, setIncidents] = useState<Incident[]>(() => genIncidents());
  const [emergency, setEmergency] = useState<EmergencyVehicle[]>([]);
  const [flow] = useState(() => flowSeries());
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setMounted(true);
    setNow(new Date());
    setEmergency(genEmergency());
    const id = setInterval(() => {
      setJunctions(genJunctions());
      setNow(new Date());
      if (Math.random() > 0.7) setIncidents(genIncidents());
      if (Math.random() > 0.6) setEmergency(genEmergency());
    }, 4000);
    return () => clearInterval(id);
  }, []);

  // Emergency override: when an emergency vehicle is approaching the active junction,
  // force its lane GREEN and all others RED (green-corridor priority).
  const activeBase = junctions.find((j) => j.id === activeId) ?? junctions[0];
  const activeEmergency = emergency.find((e) => !e.cleared);
  const active = activeEmergency
    ? {
        ...activeBase,
        status: "critical" as const,
        approaches: activeBase.approaches.map((a) => ({
          ...a,
          signal:
            a.dir === activeEmergency.approach
              ? ("green" as const)
              : ("red" as const),
          greenTime:
            a.dir === activeEmergency.approach
              ? Math.max(a.greenTime, 60)
              : 0,
        })),
      }
    : activeBase;

  const totals = useMemo(() => {
    const vehicles = junctions.reduce(
      (s, j) => s + j.approaches.reduce((a, b) => a + b.vehicles, 0),
      0
    );
    const avgWait =
      junctions.reduce(
        (s, j) =>
          s + j.approaches.reduce((a, b) => a + b.waitTime, 0) / j.approaches.length,
        0
      ) / junctions.length;
    const congested = junctions.filter((j) => j.status !== "optimal").length;
    return { vehicles, avgWait: Math.round(avgWait), congested };
  }, [junctions]);

  const heatmap = useMemo(
    () =>
      junctions.flatMap((j) =>
        j.approaches.map((a) => ({
          junction: j.name.split(" ")[0],
          dir: a.dir,
          density: a.density,
        }))
      ),
    [junctions]
  );

  const pieColors = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];

  return (
    <div className="min-h-screen text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-background/60 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-[1600px] px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-md bg-primary/15 border border-primary/40 flex items-center justify-center glow-primary">
              <TrafficCone className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                SmartJunction <span className="text-primary">AI</span>
              </h1>
              <p className="text-[11px] text-muted-foreground font-mono">
                Urban Traffic Optimization · v2.4 · Edge AI
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-accent animate-pulse-soft" /> LIVE
            </span>
            <span className="text-muted-foreground hidden sm:inline">
              {mounted && now ? now.toLocaleTimeString() : "--:--:--"} · 6 junctions · 24 cameras · 18 IoT sensors
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-6 py-6 space-y-6">
        {/* Top stats */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="Vehicles tracked" value={totals.vehicles} icon={<Activity className="h-5 w-5" />} trend="+12% vs avg" />
          <StatCard title="Avg wait time" value={totals.avgWait} unit="s" tone={totals.avgWait > 50 ? "warn" : "good"} icon={<Timer className="h-5 w-5" />} trend="-22% after AI tuning" />
          <StatCard title="Congested junctions" value={`${totals.congested}/6`} tone={totals.congested > 2 ? "bad" : "warn"} icon={<Gauge className="h-5 w-5" />} />
          <StatCard title="Active incidents" value={incidents.filter((i) => i.severity === "high").length} tone="bad" icon={<AlertTriangle className="h-5 w-5" />} trend={`${incidents.length} total today`} />
          <StatCard title="Emergency priority" value={emergency.length} unit="active" tone={emergency.length ? "bad" : "good"} icon={<Siren className="h-5 w-5" />} />
          <StatCard title="AQI · PM2.5" value={86} unit="µg" tone="warn" icon={<Wind className="h-5 w-5" />} trend="Moderate" />
        </section>

        {/* Junctions strip */}
        <section className="panel p-3">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5" /> Network Junctions
            </h2>
            <span className="text-[11px] font-mono text-muted-foreground">click to focus</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
            {junctions.map((j) => (
              <Link
                key={j.id}
                to="/junction/$id"
                params={{ id: j.id }}
                className={cn(
                  "text-left rounded-md border p-3 transition-all",
                  activeId === j.id
                    ? "border-primary bg-primary/10 glow-primary"
                    : "border-border hover:border-primary/50 bg-card/50"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-muted-foreground">{j.id}</span>
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      j.status === "optimal"
                        ? "bg-accent"
                        : j.status === "congested"
                          ? "bg-[var(--signal-yellow)]"
                          : "bg-destructive animate-pulse-soft"
                    )}
                  />
                </div>
                <p className="text-sm font-medium mt-1 truncate">{j.name}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5 capitalize">{j.status}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Emergency override banner */}
        {activeEmergency && (
          <div className="panel border-destructive/60 glow-danger p-3 flex items-center gap-3">
            <Siren className="h-5 w-5 text-destructive animate-pulse-soft" />
            <div className="flex-1">
              <p className="text-sm font-semibold">
                EMERGENCY OVERRIDE · {activeEmergency.type} approaching from {activeEmergency.approach}
              </p>
              <p className="text-[11px] font-mono text-muted-foreground">
                Green corridor armed · all other approaches forced RED · ETA {activeEmergency.eta}s
              </p>
            </div>
            <span className="text-[10px] font-mono px-2 py-1 rounded border border-destructive/60 text-destructive uppercase">
              Priority Active
            </span>
          </div>
        )}

        {/* Main grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Junction visual */}
          <div className="lg:col-span-5 panel p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-semibold flex items-center gap-2">
                  <Camera className="h-4 w-4 text-primary" /> {active.name}
                </h3>
                <p className="text-[11px] text-muted-foreground font-mono">
                  YOLOv8 · 4-cam fusion · 30 fps
                </p>
              </div>
              <span
                className={cn(
                  "text-[10px] font-mono px-2 py-1 rounded border uppercase",
                  active.status === "optimal"
                    ? "text-accent border-accent/40"
                    : active.status === "congested"
                      ? "text-[var(--signal-yellow)] border-[var(--signal-yellow)]/40"
                      : "text-destructive border-destructive/50"
                )}
              >
                {active.status}
              </span>
            </div>
            <JunctionMap junction={active} />
            <div className="grid grid-cols-4 gap-2 mt-4">
              {active.approaches.map((a) => (
                <div key={a.dir} className="rounded border border-border p-2 bg-background/40">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-muted-foreground">{a.dir}</span>
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        a.signal === "green"
                          ? "bg-[var(--signal-green)]"
                          : a.signal === "yellow"
                            ? "bg-[var(--signal-yellow)]"
                            : "bg-[var(--signal-red)]"
                      )}
                    />
                  </div>
                  <p className="text-mono text-lg leading-tight">{a.vehicles}</p>
                  <p className="text-[10px] text-muted-foreground">{a.avgSpeed} km/h · {a.waitTime}s wait</p>
                  <div className="h-1 mt-1 rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn(
                        "h-full",
                        a.density > 75 ? "bg-destructive" : a.density > 50 ? "bg-[var(--signal-yellow)]" : "bg-accent"
                      )}
                      style={{ width: `${a.density}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Signal optimizer */}
          <div className="lg:col-span-4 panel p-4">
            <h3 className="font-semibold flex items-center gap-2 mb-1">
              <Zap className="h-4 w-4 text-accent" /> AI Signal Optimizer
            </h3>
            <p className="text-[11px] text-muted-foreground font-mono mb-4">
              Reinforcement learning · cycle time {Math.round(active.approaches.reduce((s, a) => s + a.greenTime, 0) + 12)}s
            </p>
            <div className="space-y-3">
              {active.approaches.map((a) => (
                <div key={a.dir}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-mono">
                      {a.dir} · {a.label}
                    </span>
                    <span className="text-mono text-accent">{a.greenTime}s green</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-accent"
                      style={{ width: `${Math.min(100, (a.greenTime / 60) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 pt-4 border-t border-border grid grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] uppercase text-muted-foreground">Predicted relief</p>
                <p className="text-mono text-xl text-accent">-37%</p>
                <p className="text-[10px] text-muted-foreground">in next 8 min</p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-muted-foreground">Confidence</p>
                <p className="text-mono text-xl text-primary">92%</p>
                <p className="text-[10px] text-muted-foreground">model v2.4-rl</p>
              </div>
            </div>
          </div>

          {/* Emergency + Weather + Pollution sidebar */}
          <div className="lg:col-span-3 space-y-4">
            <div className={cn("panel p-4", emergency.length && "glow-danger border-destructive/40")}>
              <h3 className="font-semibold flex items-center gap-2">
                <Ambulance className={cn("h-4 w-4", emergency.length ? "text-destructive animate-pulse-soft" : "text-muted-foreground")} />
                Emergency Priority
              </h3>
              {emergency.length === 0 ? (
                <p className="text-xs text-muted-foreground mt-3">No active emergency vehicles. Corridor ready.</p>
              ) : (
                <div className="mt-3 space-y-2">
                  {emergency.map((e) => (
                    <div key={e.id} className="rounded border border-destructive/40 bg-destructive/5 p-2">
                      <p className="text-sm font-medium">{e.type}</p>
                      <p className="text-[11px] font-mono text-muted-foreground">
                        ETA {e.eta}s · approach {e.approach} · green corridor armed
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="panel p-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Cloud className="h-4 w-4 text-primary" /> Weather Adaptation
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded border border-border p-2">
                  <p className="text-[10px] text-muted-foreground">Condition</p>
                  <p className="font-medium">Light Rain</p>
                </div>
                <div className="rounded border border-border p-2">
                  <p className="text-[10px] text-muted-foreground">Visibility</p>
                  <p className="font-medium">1.8 km</p>
                </div>
                <div className="rounded border border-border p-2 col-span-2">
                  <p className="text-[10px] text-muted-foreground">Adjustment</p>
                  <p className="font-medium text-accent">+15% green time, +2s yellow</p>
                </div>
              </div>
            </div>

            <div className="panel p-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Droplets className="h-4 w-4 text-accent" /> Pollution
              </h3>
              <div className="mt-3 space-y-2 text-xs">
                {[
                  { k: "PM2.5", v: 86, max: 150 },
                  { k: "NO₂", v: 42, max: 100 },
                  { k: "CO", v: 1.2, max: 4, unit: "ppm" },
                ].map((m) => (
                  <div key={m.k}>
                    <div className="flex justify-between">
                      <span className="font-mono">{m.k}</span>
                      <span className="text-mono">{m.v}{m.unit ? ` ${m.unit}` : ""}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn("h-full", m.v / m.max > 0.7 ? "bg-destructive" : m.v / m.max > 0.4 ? "bg-[var(--signal-yellow)]" : "bg-accent")}
                        style={{ width: `${(m.v / m.max) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Live Camera Capture */}
        <section className="panel p-4">
          <LiveCamera />
        </section>

        {/* Charts row */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 panel p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="font-semibold">Traffic Flow · Predicted vs Actual</h3>
                <p className="text-[11px] text-muted-foreground font-mono">LSTM model · 24h horizon</p>
              </div>
              <div className="flex gap-3 text-[11px] font-mono">
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-primary" /> Actual</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-accent" /> Predicted</span>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer>
                <AreaChart data={flow}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-chart-1)" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-chart-2)" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="var(--color-chart-2)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" />
                  <XAxis dataKey="t" stroke="var(--color-muted-foreground)" fontSize={10} />
                  <YAxis stroke="var(--color-muted-foreground)" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area type="monotone" dataKey="predicted" stroke="var(--color-chart-2)" fill="url(#g2)" strokeWidth={2} strokeDasharray="4 4" />
                  <Area type="monotone" dataKey="flow" stroke="var(--color-chart-1)" fill="url(#g1)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 panel p-4">
            <h3 className="font-semibold">Vehicle Classification</h3>
            <p className="text-[11px] text-muted-foreground font-mono mb-2">YOLO + plate OCR · last 1h</p>
            <div className="h-64 flex">
              <div className="flex-1">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={vehicleMix()} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                      {vehicleMix().map((_, i) => (
                        <Cell key={i} fill={pieColors[i % pieColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-32 flex flex-col justify-center gap-1.5 text-xs">
                {vehicleMix().map((v, i) => (
                  <div key={v.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{ background: pieColors[i] }} />
                      {v.name}
                    </span>
                    <span className="text-mono text-muted-foreground">{v.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Heatmap + incidents */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 panel p-4">
            <h3 className="font-semibold">Congestion Heatmap</h3>
            <p className="text-[11px] text-muted-foreground font-mono mb-3">density % across approaches</p>
            <div className="grid grid-cols-[80px_repeat(6,1fr)] gap-1">
              <div />
              {junctions.map((j) => (
                <div key={j.id} className="text-[10px] font-mono text-muted-foreground text-center truncate">
                  {j.id}
                </div>
              ))}
              {(["N", "E", "S", "W"] as const).map((d) => (
                <FragmentRow key={d}>
                  <div className="text-[10px] font-mono text-muted-foreground self-center">
                    {d}
                  </div>
                  {junctions.map((j) => {
                    const cell = heatmap.find(
                      (h) => h.dir === d && h.junction === j.name.split(" ")[0]
                    );
                    const v = cell?.density ?? 0;
                    const bg =
                      v > 75
                        ? "oklch(0.55 0.24 25)"
                        : v > 55
                          ? "oklch(0.65 0.2 60)"
                          : v > 35
                            ? "oklch(0.7 0.18 145)"
                            : "oklch(0.4 0.05 200)";
                    return (
                      <div
                        key={`${d}-${j.id}`}
                        className="h-10 rounded flex items-center justify-center text-[10px] font-mono text-background"
                        style={{ background: bg, opacity: 0.4 + v / 200 }}
                      >
                        {Math.round(v)}
                      </div>
                    );
                  })}
                </FragmentRow>
              ))}
            </div>
            <div className="flex items-center gap-3 mt-4 text-[10px] font-mono text-muted-foreground">
              <span>Low</span>
              <div className="h-2 flex-1 rounded-full bg-gradient-to-r from-[oklch(0.4_0.05_200)] via-[oklch(0.7_0.18_145)] via-[oklch(0.65_0.2_60)] to-[oklch(0.55_0.24_25)]" />
              <span>Critical</span>
            </div>
          </div>

          <div className="lg:col-span-5 panel p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[var(--signal-yellow)]" /> Incidents & Violations
              </h3>
              <span className="text-[11px] font-mono text-muted-foreground">live feed</span>
            </div>
            <div className="space-y-2 max-h-80 overflow-auto pr-1">
              {incidents.map((i) => (
                <div
                  key={i.id}
                  className={cn("rounded border bg-background/40 p-2.5 text-xs", sevTone[i.severity])}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{i.type}</span>
                    <span className="text-[10px] font-mono uppercase">{i.severity}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {i.location} · {i.time} · plate <span className="text-mono text-foreground">{i.plate}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* IoT / Modules strip */}
        <section className="panel p-4">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Radio className="h-4 w-4 text-primary" /> Connected Modules
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
            {[
              { k: "AI Cameras", v: "24 / 24", ok: true },
              { k: "IoT Sensors", v: "18 / 18", ok: true },
              { k: "Drone Patrol", v: "2 active", ok: true },
              { k: "Smart Crossings", v: "12 / 12", ok: true },
              { k: "Smart Parking", v: "342 free", ok: true },
              { k: "Public Transport", v: "Priority on", ok: true },
              { k: "Digital Twin", v: "Synced 2s", ok: true },
              { k: "Mobile App", v: "8.4k users", ok: true },
              { k: "Maps API", v: "Healthy", ok: true },
              { k: "Weather Feed", v: "Healthy", ok: true },
              { k: "Plate OCR", v: "98.2% acc", ok: true },
              { k: "Helmet Detect", v: "94.7% acc", ok: true },
            ].map((m) => (
              <div key={m.k} className="rounded border border-border bg-background/40 p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase text-muted-foreground">{m.k}</span>
                  <span className={cn("h-2 w-2 rounded-full", m.ok ? "bg-accent" : "bg-destructive")} />
                </div>
                <p className="text-mono mt-1">{m.v}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="text-center text-[11px] text-muted-foreground font-mono py-4">
          SmartJunction AI · Computer Vision + RL + IoT · Demo data refreshes every 4s
        </footer>
      </main>
    </div>
  );
}

