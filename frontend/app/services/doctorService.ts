import api from "./api";

/** Confirmed patient from GET /doctors/me/patients */
export interface DoctorPatientConfirmed {
  type: "patient";
  id: string;
  name: string;
  email: string;
  nif: string;
  status: "Confirmed";
  lastSessionAt?: string | null;
  lastFeedbackAt?: string | null;
  sessionCount?: number;
  lastAvgROM?: number | null;
  lastAvgVelocity?: number | null;
}

/** Pending invite from GET /doctors/me/patients */
export interface DoctorPatientPending {
  type: "pending";
  id: string;
  email: string;
  inviteeName: string;
  name: string;
  status: "Pending";
  timeCreated: string;
}

export type DoctorPatientItem = DoctorPatientConfirmed | DoctorPatientPending;

export interface DoctorsMePatientsResponse {
  items: DoctorPatientItem[];
  confirmed: DoctorPatientConfirmed[];
  pending: DoctorPatientPending[];
}

/** Dashboard KPI shapes (computed from API data where backend does not expose a dedicated endpoint) */
export interface DashboardKPIs {
  totalPatients: number;
  activePatients: number;
  completedPatients: number;
  pendingInvites: number;
  sessionsThisWeek: number;
  avgProgress?: number;
}

export interface LatestFeedbackItem {
  id: string;
  patientName: string;
  patientId : string
  pain: number;
  fatigue: number;
  difficulty: number;
  comments?: string;
  timestamp: string;
}

export interface MetricsSummaryItem {
  patientName: string;
  joint: string;
  side: string | null;
  date: string | null;
  avgROM: number | null;
  avgVelocity: number | null;
}

export interface RecentActivityItem {
  id: string;
  type: "session" | "feedback";
  patientName: string;
  label: string;
  date: string | null;
}

export interface TrendsData {
  avgPain: number | null;
  avgFatigue: number | null;
  avgDifficulty: number | null;
}

const pick = (r: any, ...keys: string[]): unknown => {
  for (const k of keys) {
    if (r?.[k] !== undefined && r[k] !== null) return r[k];
  }
  return undefined;
};

const toNum = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? n : null;
};

const toStr = (v: unknown): string | null =>
  v === undefined || v === null || v === "" ? null : String(v);

/** Média de uma série (formato antigo: series[{ name, data }]) cujo nome contém `needle`. */
const seriesAvg = (raw: any, needle: string): number | null => {
  const series = Array.isArray(raw?.series) ? raw.series : [];
  const found = series.find((s: any) =>
    String(s?.name ?? "").toLowerCase().includes(needle)
  );
  const data: number[] = Array.isArray(found?.data)
    ? found.data.filter((n: unknown) => typeof n === "number")
    : [];
  return data.length ? data.reduce((a, b) => a + b, 0) / data.length : null;
};

export async function getDoctorsMePatients(params?: {
  search?: string;
  nif?: string;
  sort?: string;
}): Promise<DoctorsMePatientsResponse> {
  try {
    const response = await api.get<DoctorsMePatientsResponse>("/doctors/me/patients", {
      params,
    });
    return response.data;
  } catch (error: any) {
    throw error;
  }
}

/** Compute KPIs from patients response (no extra API call). */
export function computeDashboardKpis(patientsRes: DoctorsMePatientsResponse): DashboardKPIs {
  const confirmed = patientsRes.confirmed ?? patientsRes.items.filter((x): x is DoctorPatientConfirmed => x.type === "patient");
  const pending = patientsRes.pending ?? patientsRes.items.filter((x): x is DoctorPatientPending => x.type === "pending");
  const completedPatients = confirmed.filter((p) => (p.sessionCount ?? 0) > 0).length;
  return {
    totalPatients: confirmed.length,
    activePatients: confirmed.length,
    completedPatients,
    pendingInvites: pending.length,
    sessionsThisWeek: 0,
  };
}

/** Legacy: fetch patients then compute KPIs. Prefer computeDashboardKpis(patientsRes) when you already have patients. */
export async function getDoctorsMeDashboard(): Promise<DashboardKPIs> {
  const patientsRes = await getDoctorsMePatients();
  return computeDashboardKpis(patientsRes);
}

/** Fetch latest feedback for patients. Pass patientsRes to avoid redundant getDoctorsMePatients call. */
export async function getDoctorsMeLatestFeedback(
  limit: number = 5,
  patientsRes?: DoctorsMePatientsResponse
): Promise<LatestFeedbackItem[]> {
  const resolved = patientsRes ?? await getDoctorsMePatients();
  const confirmed = resolved.confirmed ?? resolved.items.filter((x): x is DoctorPatientConfirmed => x.type === "patient");
  const slice = confirmed.slice(0, Math.max(0, limit));

  const results = await Promise.all(
    slice.map(async (p) => {
      try {
        const patientRes = await api.get<{ feedback?: Array<any> }>(`/patients/${p.id}`);
        const feedbackArr = Array.isArray(patientRes.data.feedback) ? patientRes.data.feedback : [];
        if (!feedbackArr.length) return null;

        const latest = feedbackArr
          .slice()
          .sort((a, b) => String(b.timestamp ?? "").localeCompare(String(a.timestamp ?? "")))[0];

        if (!latest) return null;

            const timestamp = String(latest.timestamp ?? new Date().toISOString());
        return {
          id: String(latest.id ?? `${p.id}-${timestamp}`),
          patientId: p.id,
          patientName: p.name,
          pain: Number(latest.pain ?? 0),
          fatigue: Number(latest.fatigue ?? 0),
          difficulty: Number(latest.difficulty ?? 0),
          comments: typeof latest.comments === "string" ? latest.comments : undefined,
          timestamp,
        } satisfies LatestFeedbackItem;
      } catch {
        return null;
      }
    })
  );

  return results.filter(
    (x): x is NonNullable<typeof x> => x !== null
  );
}

export async function getDoctorsMeMetricsSummary(): Promise<MetricsSummaryItem[]> {
  const response = await api.get<unknown>("/doctors/me/metrics-summary");
  const raw: any[] = Array.isArray(response.data) ? response.data : [];

  return raw.map((r) => ({
    patientName: toStr(pick(r, "patientName", "patient_name", "PatientName")) ?? "",
    joint: toStr(pick(r, "joint", "Joint")) ?? "",
    side: toStr(pick(r, "side", "Side")),
    date: toStr(pick(r, "date", "timestamp", "createdAt", "created_at", "Date")),
    avgROM: toNum(pick(r, "avgROM", "AvgROM", "avg_rom")),
    avgVelocity: toNum(pick(r, "avgVelocity", "AvgVelocity", "avg_velocity")),
  }));
}

export async function getDoctorsMeRecentActivity(): Promise<RecentActivityItem[]> {
  const response = await api.get<unknown>("/doctors/me/recent-activity");
  const raw: any[] = Array.isArray(response.data) ? response.data : [];

  return raw.map((r, i) => {
    const date = toStr(pick(r, "date", "timestamp", "createdAt", "created_at"));
    return {
      id: toStr(pick(r, "id", "Id")) ?? `${i}-${date ?? ""}`,
      type:
        String(pick(r, "type", "Type") ?? "").toLowerCase() === "session"
          ? "session"
          : "feedback",
      patientName: toStr(pick(r, "patientName", "patient_name", "PatientName")) ?? "",
      label: toStr(pick(r, "label", "message", "description", "title")) ?? "",
      date,
    };
  });
}

export async function getDoctorsMeTrends(): Promise<TrendsData | null> {
  try {
    const response = await api.get<unknown>("/doctors/me/trends");
    const raw: any = response.data;
    if (!raw || typeof raw !== "object") return null;

    return {
      avgPain: toNum(pick(raw, "avgPain", "avg_pain", "AvgPain")) ?? seriesAvg(raw, "pain"),
      avgFatigue:
        toNum(pick(raw, "avgFatigue", "avg_fatigue", "AvgFatigue")) ?? seriesAvg(raw, "fatigue"),
      avgDifficulty:
        toNum(pick(raw, "avgDifficulty", "avg_difficulty", "AvgDifficulty")) ??
        seriesAvg(raw, "difficulty"),
    };
  } catch {
    return null;
  }
}
