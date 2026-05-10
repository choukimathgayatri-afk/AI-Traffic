export type Direction = "N" | "S" | "E" | "W";
export type SignalState = "red" | "yellow" | "green";

export type VehicleType = "car" | "bike" | "truck" | "bus";

export interface Vehicle {
  id: string;
  type: VehicleType;
  plate: string;
  speed: number;
}

export interface ApproachData {
  dir: Direction;
  label: string;
  vehicles: number;
  vehiclesList: Vehicle[];
  density: number; // 0-100
  avgSpeed: number; // km/h
  waitTime: number; // s
  signal: SignalState;
  greenTime: number; // s recommended by AI
}

export interface Junction {
  id: string;
  name: string;
  status: "optimal" | "congested" | "critical";
  approaches: ApproachData[];
}

export interface Incident {
  id: string;
  time: string;
  type: "Accident" | "Wrong-way" | "Helmet violation" | "No seatbelt" | "Over-speed" | "Red-light jump";
  location: string;
  severity: "low" | "medium" | "high";
  plate?: string;
}

export interface EmergencyVehicle {
  id: string;
  type: "Ambulance" | "Fire Truck" | "Police";
  eta: number; // s
  approach: Direction;
  cleared: boolean;
}

const dirs: Direction[] = ["N", "E", "S", "W"];
const dirLabels: Record<Direction, string> = {
  N: "North Ave",
  E: "East Blvd",
  S: "South St",
  W: "West Rd",
};

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function randomPlate() {
  const letters = String.fromCharCode(65 + Math.floor(rand(0, 26))) + String.fromCharCode(65 + Math.floor(rand(0, 26)));
  const digits = Math.floor(rand(1000, 9999)).toString();
  return `KA-${Math.floor(rand(1, 99)).toString().padStart(2, "0")}-${letters}-${digits}`;
}

function randomVehicleType() {
  const types: VehicleType[] = ["car", "bike", "truck", "bus"];
  const weights = [0.55, 0.25, 0.12, 0.08];
  const roll = Math.random();
  let sum = 0;
  for (let i = 0; i < types.length; i += 1) {
    sum += weights[i];
    if (roll < sum) return types[i];
  }
  return "car";
}

function genVehicles(count: number) {
  return Array.from({ length: Math.max(3, Math.min(8, Math.round(count / 8))) }).map((_, idx) => ({
    id: `V-${Date.now()}-${idx}`,
    type: randomVehicleType(),
    plate: randomPlate(),
    speed: Math.round(rand(15, 58)),
  }));
}

export function genJunctions(): Junction[] {
  const names = [
    "MG Road × Ring Rd",
    "Park St × 5th Ave",
    "Tech Park Junction",
    "Central Sq",
    "Airport Link",
    "Riverside Cross",
  ];
  return names.map((name, i) => {
    const approaches = dirs.map<ApproachData>((d) => {
      const density = rand(15, 95);
      const vehicles = Math.round(rand(4, 60));
      return {
        dir: d,
        label: dirLabels[d],
        vehicles,
        vehiclesList: genVehicles(vehicles),
        density,
        avgSpeed: Math.round(rand(8, 55)),
        waitTime: Math.round(rand(5, 90)),
        signal: "red",
        greenTime: Math.max(15, Math.round(density * 0.6)),
      };
    });
    // pick green direction = highest density
    const top = [...approaches].sort((a, b) => b.density - a.density)[0];
    top.signal = "green";
    const avg = approaches.reduce((s, a) => s + a.density, 0) / 4;
    const status: Junction["status"] =
      avg > 75 ? "critical" : avg > 55 ? "congested" : "optimal";
    return { id: `J${i + 1}`, name, status, approaches };
  });
}

export function genIncidents(): Incident[] {
  const types: Incident["type"][] = [
    "Helmet violation",
    "No seatbelt",
    "Over-speed",
    "Red-light jump",
    "Wrong-way",
    "Accident",
  ];
  const locs = ["MG Road", "Park St", "Tech Park", "Central Sq", "Airport Link"];
  return Array.from({ length: 8 }).map((_, i) => {
    const type = types[Math.floor(Math.random() * types.length)];
    const sev: Incident["severity"] =
      type === "Accident" ? "high" : type === "Wrong-way" ? "high" : Math.random() > 0.6 ? "medium" : "low";
    const mins = Math.floor(rand(0, 58));
    return {
      id: `INC-${1000 + i}`,
      time: `${mins} min ago`,
      type,
      location: locs[Math.floor(Math.random() * locs.length)],
      severity: sev,
      plate: `KA-${Math.floor(rand(1, 99))
        .toString()
        .padStart(2, "0")}-${String.fromCharCode(65 + Math.floor(rand(0, 26)))}${String.fromCharCode(65 + Math.floor(rand(0, 26)))}-${Math.floor(rand(1000, 9999))}`,
    };
  });
}

export function genEmergency(): EmergencyVehicle[] {
  if (Math.random() > 0.7) return [];
  return [
    {
      id: "EMG-1",
      type: Math.random() > 0.5 ? "Ambulance" : "Fire Truck",
      eta: Math.round(rand(8, 45)),
      approach: dirs[Math.floor(Math.random() * 4)],
      cleared: false,
    },
  ];
}

export function flowSeries(points = 24) {
  return Array.from({ length: points }).map((_, i) => ({
    t: `${String(i).padStart(2, "0")}:00`,
    flow: Math.round(200 + Math.sin(i / 3) * 120 + rand(-40, 40) + (i > 7 && i < 11 ? 180 : 0) + (i > 16 && i < 20 ? 220 : 0)),
    predicted: Math.round(220 + Math.sin(i / 3) * 110 + (i > 7 && i < 11 ? 180 : 0) + (i > 16 && i < 20 ? 220 : 0)),
  }));
}

export function vehicleMix() {
  return [
    { name: "Cars", value: 58 },
    { name: "Bikes", value: 22 },
    { name: "Trucks", value: 9 },
    { name: "Buses", value: 7 },
    { name: "EVs", value: 4 },
  ];
}

