import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import {
  Activity,
  AlertTriangle,
  Ambulance,
  Camera,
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

export const Route = createFileRoute("/junction/$id")({
  component: JunctionDetail,
  head: () => ({
    meta: [
      { title: "SmartJunction AI — Junction Detail" },
      {
        name: "description",
        content: "Detailed real-time view of a single traffic junction with live camera and AI analytics.",
      },
    ],
  }),
});

function JunctionDetail() {
  const { id } = Route.useParams();
  const [mounted, setMounted] = useState(false);
  const [junctions, setJunctions] = useState<Junction[]>(() => genJunctions());
  const [incidents, setIncidents] = useState<Incident[]>(() => genIncidents());
  const [emergency, setEmergency] = useState<EmergencyVehicle[]>([]);
  const [flow] = useState(() => flowSeries());
  const [now, setNow] = useState<Date | null>(null);

  const junction = junctions.find((j) => j.id === id);
  const activeEmergency = emergency.find((e) => !e.cleared && e.approach);

  useEffect(() => {
    setMounted(true);
    setNow(new Date());
    setEmergency(genEmergency());
    const id = setInterval(() => {
      setJunctions(genJunctions());
      setNow(new Date());
      if (Math.random() > 0.7) setIncidents(genIncidents());
      if (Math.random() > 0.6) setEmergency(genEmergency());
    }, 2000); // Faster updates for real-time feel
    return () => clearInterval(id);
  }, []);

  const active = useMemo(() => {
    if (!junction) return null;
    if (activeEmergency) {
      return {
        ...junction,
        status: "critical" as const,
        approaches: junction.approaches.map((a) => ({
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
      };
    }
    return junction;
  }, [junction, activeEmergency]);

  const totals = useMemo(() => {
    if (!junction) return { vehicles: 0, avgWait: 0, congested: 0 };
    const vehicles = junction.approaches.reduce(
      (s, j) => s + j.vehicles,
      0
    );
    const avgWait =
      junction.approaches.reduce(
        (s, j) => s + j.waitTime,
        0
      ) / junction.approaches.length;
    return { vehicles, avgWait: Math.round(avgWait), congested: junction.status !== "optimal" ? 1 : 0 };
  }, [junction]);

  const pieColors = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];

  const activeVehicles = useMemo(
    () =>
      active?.approaches.flatMap((a) =>
        a.vehiclesList.map((v) => ({ ...v, approach: a.dir }))
      ) ?? [],
    [active]
  );

  const vehicleTypeIcons: Record<string, JSX.Element> = {
    car: <span className="text-slate-700">🚗</span>,
    bike: <span className="text-slate-700">🏍️</span>,
    truck: <span className="text-slate-700">🚚</span>,
    bus: <span className="text-slate-700">🚌</span>,
  };

  const vehicleCounts = useMemo(
    () =>
      activeVehicles.reduce(
        (counts, vehicle) => ({
          ...counts,
          [vehicle.type]: (counts[vehicle.type] ?? 0) + 1,
        }),
        { car: 0, bike: 0, truck: 0, bus: 0 } as Record<string, number>
      ),
    [activeVehicles]
  );

  if (!junction || !active) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Junction Not Found</h1>
          <p className="text-muted-foreground">The junction {id} does not exist.</p>
        </div>
      </div>
    );
  }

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
                SmartJunction <span className="text-primary">AI</span> · {active.name}
              </h1>
              <p className="text-[11px] text-muted-foreground font-mono">
                Real-Time Junction Control · v2.4 · Edge AI
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-accent animate-pulse-soft" /> LIVE
            </span>
            <span className="text-muted-foreground">
              {mounted && now ? now.toLocaleTimeString() : "--:--:--"}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-6 py-6 space-y-6">
        {/* Top stats */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="Vehicles tracked" value={totals.vehicles} icon={<Activity className="h-5 w-5" />} trend="+12% vs avg" />
          <StatCard title="Avg wait time" value={totals.avgWait} unit="s" tone={totals.avgWait > 50 ? "warn" : "good"} icon={<Timer className="h-5 w-5" />} trend="-22% after AI tuning" />
          <StatCard title="Status" value={active.status} tone={active.status === "optimal" ? "good" : active.status === "congested" ? "warn" : "bad"} icon={<Gauge className="h-5 w-5" />} />
          <StatCard title="Active incidents" value={incidents.filter((i) => i.severity === "high").length} tone="bad" icon={<AlertTriangle className="h-5 w-5" />} trend={`${incidents.length} total today`} />
          <StatCard title="Emergency priority" value={emergency.length} unit="active" tone={emergency.length ? "bad" : "good"} icon={<Siren className="h-5 w-5" />} />
          <StatCard title="AQI · PM2.5" value={86} unit="µg" tone="warn" icon={<Wind className="h-5 w-5" />} trend="Moderate" />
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

        {/* Main content grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Junction visual */}
          <div className="lg:col-span-6 panel p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-semibold flex items-center gap-2">
                  <Camera className="h-4 w-4 text-primary" /> {active.name} Live View
                </h3>
                <p className="text-[11px] text-muted-foreground font-mono">
                  YOLOv8 · Real-time vehicle detection · 30 fps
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-4">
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

          {/* Live Camera */}
          <div className="lg:col-span-6 panel p-4">
            <LiveCamera />
          </div>
        </section>

        {/* Live vehicle feed */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-12 panel p-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
              <div>
                <h3 className="font-semibold">Live Vehicle Feed</h3>
                <p className="text-[11px] text-muted-foreground font-mono">Bikes, cars, trucks, buses and registered plate numbers</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                {Object.entries(vehicleCounts).map(([type, count]) => (
                  <div key={type} className="rounded-xl border border-border bg-background/60 p-3 text-center">
                    <div className="text-sm font-semibold">{count}</div>
                    <div className="text-muted-foreground">{type}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase text-muted-foreground">
                    <th className="px-3 py-2 border-b border-border">Type</th>
                    <th className="px-3 py-2 border-b border-border">Plate Number</th>
                    <th className="px-3 py-2 border-b border-border">Speed</th>
                    <th className="px-3 py-2 border-b border-border">Approach</th>
                    <th className="px-3 py-2 border-b border-border">Signal</th>
                  </tr>
                </thead>
                <tbody>
                  {activeVehicles.slice(0, 12).map((vehicle) => (
                    <tr key={vehicle.id} className="border-b border-border hover:bg-background/60">
                      <td className="px-3 py-3 align-top">
                        <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">
                          {vehicleTypeIcons[vehicle.type]}
                          {vehicle.type}
                        </span>
                      </td>
                      <td className="px-3 py-3 align-top font-mono">{vehicle.plate}</td>
                      <td className="px-3 py-3 align-top">{vehicle.speed} km/h</td>
                      <td className="px-3 py-3 align-top">{vehicle.approach}</td>
                      <td className="px-3 py-3 align-top">
                        <span className={cn(
                          "inline-flex rounded-full px-2 py-1 text-[10px] uppercase tracking-[0.16em]",
                          active.approaches.find((a) => a.dir === vehicle.approach)?.signal === "green"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-red-100 text-red-700"
                        )}>
                          {active.approaches.find((a) => a.dir === vehicle.approach)?.signal}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* AI Analytics */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 panel p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="font-semibold">Traffic Flow · Real-Time Analysis</h3>
                <p className="text-[11px] text-muted-foreground font-mono">LSTM model · Live predictions</p>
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
            <p className="text-[11px] text-muted-foreground font-mono mb-2">Real-time YOLO + OCR</p>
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

        {/* Incidents & Modules */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 panel p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[var(--signal-yellow)]" /> Live Incidents & Violations
              </h3>
              <span className="text-[11px] font-mono text-muted-foreground">real-time feed</span>
            </div>
            <div className="space-y-2 max-h-80 overflow-auto pr-1">
              {incidents.slice(0, 10).map((i) => (
                <div
                  key={i.id}
                  className={cn("rounded border bg-background/40 p-2.5 text-xs", {
                    "text-muted-foreground border-border": i.severity === "low",
                    "text-[var(--signal-yellow)] border-[var(--signal-yellow)]/40": i.severity === "medium",
                    "text-destructive border-destructive/50": i.severity === "high",
                  })}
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

          <div className="lg:col-span-5 panel p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Radio className="h-4 w-4 text-primary" /> Connected Sensors
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { k: "AI Cameras", v: "4 active", ok: true },
                { k: "IoT Sensors", v: "12 online", ok: true },
                { k: "Traffic Lights", v: "4 synced", ok: true },
                { k: "Weather Station", v: "Healthy", ok: true },
                { k: "Air Quality", v: "86 µg/m³", ok: false },
                { k: "Plate OCR", v: "98.2% acc", ok: true },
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
          </div>
        </section>

        <footer className="text-center text-[11px] text-muted-foreground font-mono py-4">
          SmartJunction AI · Junction {id} · Real-Time Control · Demo data updates every 2s
        </footer>
      </main>
    </div>
  );
}