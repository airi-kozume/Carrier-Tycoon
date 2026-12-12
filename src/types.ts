export interface Layer {
  tech: string;
  band: string;
  mhz: number;
}
export interface Market {
  name: string;
  type: "Urban" | "Suburban" | "Rural";
  pop: number;
  subs: number;
  sites: number;
  level: number;
  bands: Record<string, number>;
  layers: Layer[];
  profit: number;
  satisfaction: number;
  demand: number;
}
export interface Rival {
  name: string;
  strategy: string;
  cash: number;
  price: number;
  roaming: boolean;
  markets: Record<
    string,
    {
      subs: number;
      coverage: number;
      tech: string;
      bands: Record<string, number>;
    }
  >;
}
export interface Effect {
  label: string;
  until: number;
  kind:
    "demand" | "satisfaction" | "fraud" | "capacity" | "expenses" | "growth";
  value: number;
}
export interface Report {
  revenue: number;
  expenses: number;
  profit: number;
  adds: number;
  lost: number;
  fraud: number;
  network: number;
  devices: number;
  interest: number;
  overhead: number;
  wholesale: number;
  subs: number;
  cash: number;
  satisfaction: number;
}
export interface State {
  streaks?: Record<string, number>;
  version: number;
  seed: number;
  month: number;
  name: string;
  cash: number;
  debt: number;
  difficulty: "Easy" | "Normal" | "Hard";
  pirate: boolean;
  tutorial: number;
  markets: Market[];
  rivals: Rival[];
  researched: string[];
  project: null | { id: string; left: number };
  dataPlan?: "Metered" | "Shared" | "Unlimited";
  customPhones?: string[];
  price: number;
  marketing: number;
  roaming: string;
  security: number;
  subsidy: number;
  prepaid: boolean;
  phones: string[];
  exclusive: Record<string, { owner: string; until: number }>;
  effects: Effect[];
  pending: string;
  pendingSince?: number;
  eventSubject?: string;
  lastEvent?: string;
  achievements: string[];
  end: string;
  news: { month: number; title: string; body: string; icon: string }[];
  history: Report[];
}
