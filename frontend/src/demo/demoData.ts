import type { StoreCode } from "@/lib/authUsers";
import { todayLocalDate } from "@/lib/format";
import type {
  AdvisorBrief,
  AdvisorBriefKind,
  AdvisorExplain,
  AdvisorReplan,
  AdvisorResponse,
  AdvisorWhatIf,
  BillLogResponse,
  ChartFigure,
  DailyKpis,
  DailyLiveSnapshot,
  DailyOverallSnapshot,
  Directive,
  DirectivesSummaryResponse,
  FootfallLogResponse,
  GaugeSpec,
  HistoryDateSummary,
  HistoryDetailsResponse,
  HistoryRangeResponse,
  KpiThresholdsResponse,
  LandingHeroResponse,
  NobLogResponse,
  OperationsLogResponse,
  StatusColor,
  StoreTargetsResponse,
} from "@/lib/types";

const DEMO_BASE_KPIS: Record<StoreCode, DailyKpis> = {
  NM: {
    sales_target: 240000,
    net_sales: 214500,
    bill_quantity: 486,
    remaining: 25500,
    remaining_pct: 10.6,
    footfall: 1120,
    nob: 162,
    atv: 1324.1,
    rpv: 191.5,
    basket_size: 3.0,
    conversion_pct: 14.5,
    achievement_pct: 89.4,
  },
  HB: {
    sales_target: 165000,
    net_sales: 138400,
    bill_quantity: 334,
    remaining: 26600,
    remaining_pct: 16.1,
    footfall: 840,
    nob: 118,
    atv: 1172.9,
    rpv: 164.8,
    basket_size: 2.83,
    conversion_pct: 14.0,
    achievement_pct: 83.9,
  },
  CHW: {
    sales_target: 150000,
    net_sales: 154200,
    bill_quantity: 372,
    remaining: 0,
    remaining_pct: 0,
    footfall: 790,
    nob: 124,
    atv: 1243.5,
    rpv: 195.2,
    basket_size: 3.0,
    conversion_pct: 15.7,
    achievement_pct: 102.8,
  },
};

function buildGauge(id: string, kpis: DailyKpis): GaugeSpec {
  switch (id) {
    case "daily_conversion_gauge":
      return { kind: "gauge", title: "Conversion %", value: kpis.conversion_pct ?? 0, min: 0, max: 40, redBelow: 10, greenAt: 15, suffix: "%" };
    case "daily_achievement_gauge":
      return { kind: "gauge", title: "Achievement %", value: kpis.achievement_pct ?? 0, min: 0, max: 130, redBelow: 80, greenAt: 100, suffix: "%" };
    case "daily_remaining_gauge":
      return { kind: "gauge", title: "Remaining %", value: kpis.remaining_pct ?? 0, min: 0, max: 100, redBelow: 50, greenAt: 20, reverse: true, suffix: "%" };
    case "daily_atv_gauge":
      return { kind: "gauge", title: "ATV", value: kpis.atv ?? 0, min: 0, max: 2500, redBelow: 900, greenAt: 1250, prefix: "₹" };
    case "daily_rpv_gauge":
      return { kind: "gauge", title: "RPV", value: kpis.rpv ?? 0, min: 0, max: 400, redBelow: 120, greenAt: 180, prefix: "₹" };
    case "daily_basket_size_gauge":
    default:
      return { kind: "gauge", title: "Basket Size", value: kpis.basket_size ?? 0, min: 0, max: 6, redBelow: 2, greenAt: 3 };
  }
}

function buildStatuses(kpis: DailyKpis): Record<string, StatusColor> {
  const ach = kpis.achievement_pct ?? 0;
  const rem = kpis.remaining_pct ?? 100;
  const conv = kpis.conversion_pct ?? 0;
  return {
    net_sales: ach >= 100 ? "green" : ach >= 80 ? "yellow" : "red",
    achievement_pct: ach >= 100 ? "green" : ach >= 80 ? "yellow" : "red",
    remaining_pct: rem <= 20 ? "green" : rem <= 50 ? "yellow" : "red",
    remaining: rem <= 20 ? "green" : rem <= 50 ? "yellow" : "red",
    conversion_pct: conv >= 15 ? "green" : conv >= 10 ? "yellow" : "red",
    atv: (kpis.atv ?? 0) >= 1250 ? "green" : "yellow",
    rpv: (kpis.rpv ?? 0) >= 180 ? "green" : "yellow",
    basket_size: (kpis.basket_size ?? 0) >= 3 ? "green" : "yellow",
  };
}

export function buildDemoLiveSnapshot(store: StoreCode, date = todayLocalDate()): DailyLiveSnapshot {
  const kpis = { ...DEMO_BASE_KPIS[store] };
  const gauges: Record<string, GaugeSpec> = {};
  for (const gid of [
    "daily_conversion_gauge",
    "daily_achievement_gauge",
    "daily_remaining_gauge",
    "daily_atv_gauge",
    "daily_rpv_gauge",
    "daily_basket_size_gauge",
  ]) {
    gauges[gid] = buildGauge(gid, kpis);
  }
  return {
    store,
    date,
    day_name: "Saturday",
    is_weekend: true,
    day_type: "Weekend",
    holiday_name: null,
    election_name: null,
    kpis,
    statuses: buildStatuses(kpis),
    overridden: [],
    gauges,
    monthly_target_summary: {
      month_target: (kpis.sales_target ?? 150000) * 30,
      prev_year_total: (kpis.sales_target ?? 150000) * 27,
      growth_pct: 11.1,
    },
    weather: {
      condition: "Clear / Pleasant (Sample)",
      temp_max_c: 29,
      temp_min_c: 21,
      precipitation_mm: 0,
    },
    reason: "Demo sample visualization data (no database connected)",
  };
}

export function buildDemoOverallSnapshot(date = todayLocalDate()): DailyOverallSnapshot {
  const nm = buildDemoLiveSnapshot("NM", date);
  const hb = buildDemoLiveSnapshot("HB", date);
  const chw = buildDemoLiveSnapshot("CHW", date);
  const sum = (fn: (s: DailyLiveSnapshot) => number) => fn(nm) + fn(hb) + fn(chw);
  const netSales = sum((s) => s.kpis.net_sales ?? 0);
  const target = sum((s) => s.kpis.sales_target ?? 0);
  const footfall = sum((s) => s.kpis.footfall ?? 0);
  const nob = sum((s) => s.kpis.nob ?? 0);
  const billQty = sum((s) => s.kpis.bill_quantity ?? 0);
  const remaining = Math.max(0, target - netSales);
  const kpis: DailyKpis = {
    sales_target: target,
    net_sales: netSales,
    bill_quantity: billQty,
    remaining,
    remaining_pct: Number(((remaining / target) * 100).toFixed(1)),
    footfall,
    nob,
    atv: Number((netSales / nob).toFixed(1)),
    rpv: Number((netSales / footfall).toFixed(1)),
    basket_size: Number((billQty / nob).toFixed(2)),
    conversion_pct: Number(((nob / footfall) * 100).toFixed(1)),
    achievement_pct: Number(((netSales / target) * 100).toFixed(1)),
  };
  const gauges: Record<string, GaugeSpec> = {};
  for (const gid of [
    "daily_conversion_gauge",
    "daily_achievement_gauge",
    "daily_remaining_gauge",
    "daily_atv_gauge",
    "daily_rpv_gauge",
    "daily_basket_size_gauge",
  ]) {
    gauges[gid] = buildGauge(gid, kpis);
  }
  return {
    store: "ALL",
    date,
    kpis,
    statuses: buildStatuses(kpis),
    gauges,
    per_store: {
      NM: nm.kpis,
      HB: hb.kpis,
      CHW: chw.kpis,
    },
    monthly_target_summary: {
      month_target: target * 30,
      prev_year_total: target * 27,
      growth_pct: 11.1,
    },
  };
}

const SLOTS = ["10-12", "12-14", "14-16", "16-18", "18-20", "20-22"];

export function buildDemoChart(chartId: string, stores: string[]): ChartFigure {
  const storeCode = (stores[0] as StoreCode) || "NM";
  const kpis = DEMO_BASE_KPIS[storeCode] ?? DEMO_BASE_KPIS.NM;
  if (chartId.endsWith("_gauge")) {
    return buildGauge(chartId, kpis);
  }
  if (chartId === "daily_footfall_nob") {
    return {
      data: [
        { type: "bar", name: "Footfall (Demo)", x: SLOTS, y: [140, 210, 175, 240, 235, 120], marker: { color: "#3b82f6" } },
        { type: "bar", name: "NOB (Demo)", x: SLOTS, y: [18, 30, 25, 38, 36, 15], marker: { color: "#10b981" } },
      ],
      layout: { barmode: "group", title: "Footfall vs NOB (Sample Data)" },
    };
  }
  return {
    data: [
      { type: "bar", name: "Net Sales ₹ (Demo)", x: SLOTS, y: [22400, 38600, 31200, 48500, 49800, 24000], marker: { color: "#b52026" } },
      { type: "scatter", mode: "lines+markers", name: "Bills", x: SLOTS, y: [18, 30, 25, 38, 36, 15], yaxis: "y2", line: { color: "#6366f1", width: 2.5 } },
    ],
    layout: {
      title: "Time-Slot Performance (Sample Data)",
      yaxis: { title: "Net Sales (₹)" },
      yaxis2: { title: "Bills", overlaying: "y", side: "right" },
    },
  };
}

export function buildDemoOperationsLog(store: StoreCode, date = todayLocalDate()): OperationsLogResponse {
  const slots = [
    { time: "11:15", time_slot: "10-12", footfall: 140, net_amount: 22400, bill_quantity: 52, nob: 18 },
    { time: "13:30", time_slot: "12-14", footfall: 210, net_amount: 38600, bill_quantity: 88, nob: 30 },
    { time: "15:45", time_slot: "14-16", footfall: 175, net_amount: 31200, bill_quantity: 74, nob: 25 },
    { time: "17:30", time_slot: "16-18", footfall: 240, net_amount: 48500, bill_quantity: 112, nob: 38 },
    { time: "19:20", time_slot: "18-20", footfall: 235, net_amount: 49800, bill_quantity: 108, nob: 36 },
    { time: "20:45", time_slot: "20-22", footfall: 120, net_amount: 24000, bill_quantity: 52, nob: 15 },
  ];
  return {
    store,
    date,
    footfall: slots.map((s, idx) => ({ row: idx + 2, time: s.time, time_slot: s.time_slot, footfall: s.footfall })),
    bills: slots.map((s, idx) => ({ row: idx + 2, bill_time: s.time, time_slot: s.time_slot, net_amount: s.net_amount, bill_quantity: s.bill_quantity })),
    nob: slots.map((s, idx) => ({ row: idx + 2, time: s.time, time_slot: s.time_slot, nob: s.nob })),
  } as OperationsLogResponse;
}

export function buildDemoBillLog(store: StoreCode, date = todayLocalDate()): BillLogResponse {
  const ops = buildDemoOperationsLog(store, date);
  return { store, date, entries: ops.bills } as unknown as BillLogResponse;
}

export function buildDemoFootfallLog(store: StoreCode, date = todayLocalDate()): FootfallLogResponse {
  const ops = buildDemoOperationsLog(store, date);
  return { store, date, entries: ops.footfall } as unknown as FootfallLogResponse;
}

export function buildDemoNobLog(store: StoreCode, date = todayLocalDate()): NobLogResponse {
  const ops = buildDemoOperationsLog(store, date);
  return { store, date, entries: ops.nob } as unknown as NobLogResponse;
}

export function buildDemoAdvisor(store: StoreCode, date = todayLocalDate()): AdvisorResponse {
  const kpis = DEMO_BASE_KPIS[store] ?? DEMO_BASE_KPIS.NM;
  return {
    store,
    date,
    as_of: new Date().toISOString(),
    day_status: "open",
    current_slot: "18-20",
    pacing: {
      available: true,
      source: "similar_days",
      days_used: 14,
      slots: SLOTS,
      cumulative_share: [0.1, 0.28, 0.43, 0.66, 0.89, 1.0],
      expected_share_now: 0.89,
      expected_achievement_pct: 89,
      context: { holiday: false, rainy: false, matched_on: ["weekday"] },
    },
    bill_mix: {
      available: true,
      norm_available: true,
      today_bills: kpis.nob ?? 120,
      norm_bills: 115,
      bands: [
        { band: "under_500", today_count: 30, today_share_pct: 25, norm_share_pct: 28 },
        { band: "500_1500", today_count: 60, today_share_pct: 50, norm_share_pct: 48 },
        { band: "over_1500", today_count: 30, today_share_pct: 25, norm_share_pct: 24 },
      ],
      largest_bill: 4850,
    },
    staffing: {
      available: true,
      active_staff: 14,
      logged: 14,
      present: 13,
      times_known: true,
      slots: [],
    },
    stock: {
      available: true,
      total_skus: 1420,
      out_of_stock_count: 2,
      low_stock_count: 8,
      out_of_stock: [],
      low_stock: [],
      slow_movers: [],
      transfers: [],
    },
    outcomes: {},
    projection: {
      projected_close: Math.round((kpis.net_sales ?? 150000) * 1.12),
      projected_achievement_pct: Number(((kpis.achievement_pct ?? 85) * 1.12).toFixed(1)),
      remaining_to_target: kpis.remaining ?? 0,
      bills_needed_at_current_atv: kpis.remaining && kpis.atv ? Math.ceil(kpis.remaining / kpis.atv) : 0,
    },
    kpis: {
      net_sales: kpis.net_sales,
      sales_target: kpis.sales_target,
      achievement_pct: kpis.achievement_pct,
      footfall: kpis.footfall,
      nob: kpis.nob,
      conversion_pct: kpis.conversion_pct,
      atv: kpis.atv,
      basket_size: kpis.basket_size,
    },
    insights: [
      {
        id: "pace_ahead",
        severity: "success",
        kpi: "achievement_pct",
        evidence: {
          achievement_pct: kpis.achievement_pct ?? 89.4,
          expected_pct: 85,
        },
      },
      {
        id: "conversion_low",
        severity: "opportunity",
        kpi: "conversion_pct",
        evidence: {
          footfall: kpis.footfall ?? 1120,
          value: kpis.conversion_pct ?? 14.5,
        },
      },
    ],
    checklist: [
      { action_key: "task1", done: true, done_by: "DEMO", done_at: new Date().toISOString() },
      { action_key: "task2", done: false, done_by: null, done_at: null },
      { action_key: "task3", done: false, done_by: null, done_at: null },
    ],
  };
}

export function buildDemoAdvisorExplain(store: StoreCode, date = todayLocalDate()): AdvisorExplain {
  const kpis = DEMO_BASE_KPIS[store] ?? DEMO_BASE_KPIS.NM;
  return {
    store,
    date,
    review_date: date,
    slots_compared: ["10-12", "12-14", "14-16", "16-18"],
    net_sales: kpis.net_sales ?? 0,
    baseline_sales: Math.round((kpis.net_sales ?? 0) * 0.92),
    gap: Math.round((kpis.net_sales ?? 0) * 0.08),
    gap_pct: 8.7,
    baseline_days: 14,
    drivers: [
      { driver: "traffic", amount: 9200, change_pct: 5.4, current: kpis.footfall ?? 1000, baseline: 948 },
      { driver: "conversion", amount: 4800, change_pct: 2.1, current: kpis.conversion_pct ?? 14.5, baseline: 14.2 },
      { driver: "atv", amount: 3100, change_pct: 1.8, current: kpis.atv ?? 1250, baseline: 1228 },
    ],
    reasons: [],
  } as unknown as AdvisorExplain;
}

export function buildDemoAdvisorWhatIf(
  store: StoreCode,
  date: string,
  levers: { conversion_pp: number; atv_delta: number; footfall_pct: number },
): AdvisorWhatIf {
  const base = DEMO_BASE_KPIS[store] ?? DEMO_BASE_KPIS.NM;
  const projected = Math.round(
    (base.net_sales ?? 150000) * (1 + levers.footfall_pct / 100) * (1 + levers.conversion_pp / 100) +
      (base.nob ?? 100) * levers.atv_delta,
  );
  return {
    store,
    date,
    projected_net_sales: projected,
    delta_net_sales: projected - (base.net_sales ?? 0),
    projected_achievement_pct: Number(((projected / (base.sales_target ?? 150000)) * 100).toFixed(1)),
  } as unknown as AdvisorWhatIf;
}

export function buildDemoAdvisorBrief(kind: AdvisorBriefKind): AdvisorBrief {
  const today = todayLocalDate();
  const overall = buildDemoOverallSnapshot(today);
  const storeList: StoreCode[] = ["NM", "HB", "CHW"];
  return {
    kind,
    review_date: today,
    watch_date: today,
    as_of: kind === "midday" ? new Date().toISOString() : null,
    network: {
      net_sales: overall.kpis.net_sales ?? 0,
      sales_target: overall.kpis.sales_target ?? 0,
      achievement_pct: overall.kpis.achievement_pct ?? 0,
      projected_close: Math.round((overall.kpis.net_sales ?? 0) * 1.12),
      projected_achievement_pct: Number(((overall.kpis.achievement_pct ?? 0) * 1.12).toFixed(1)),
    },
    stores: storeList.map((code) => {
      const k = DEMO_BASE_KPIS[code];
      return {
        store: code,
        net_sales: k.net_sales ?? 0,
        sales_target: k.sales_target ?? 0,
        achievement_pct: k.achievement_pct ?? 0,
        baseline_sales: Math.round((k.net_sales ?? 0) * 0.94),
        gap: Math.round((k.net_sales ?? 0) * 0.06),
        gap_pct: 6.4,
        drivers: [],
        reasons: [],
        watch_outs: [],
        slots_compared: kind === "midday" ? ["10-12", "12-14", "14-16"] : null,
        pace: {
          status: (k.achievement_pct ?? 0) >= 100 ? "target_hit" : "on_pace",
          expected_achievement_pct: 85,
          pace_gap_pp: Number(((k.achievement_pct ?? 85) - 85).toFixed(1)),
          projected_close: Math.round((k.net_sales ?? 0) * 1.12),
          projected_achievement_pct: Number(((k.achievement_pct ?? 0) * 1.12).toFixed(1)),
          curve_days: 14,
        },
      };
    }),
  } as unknown as AdvisorBrief;
}

export function buildDemoAdvisorReplan(store: string, month: string): AdvisorReplan {
  return { store, month, recommended_daily_target: 185000, note: "Sample demo replan" } as unknown as AdvisorReplan;
}

export function buildDemoThresholds(): KpiThresholdsResponse {
  const defaults = {
    atv: { red_below: 900, green_at_or_above: 1250 },
    rpv: { red_below: 120, green_at_or_above: 180 },
    conversion: { red_below: 10, green_at_or_above: 15 },
    achievement: { red_below: 80, green_above: 100 },
    basket_size: { red_below: 2, green_at_or_above: 3 },
  };
  return { defaults, overrides: {}, effective: defaults };
}

export function buildDemoTargets(store: StoreCode): StoreTargetsResponse {
  const today = todayLocalDate();
  const base = DEMO_BASE_KPIS[store]?.sales_target ?? 160000;
  return {
    store,
    targets: [
      { date: today, sales_target: base, prev_year_net_sales: Math.round(base * 0.9), prev_year_footfall: 950 },
    ],
  } as unknown as StoreTargetsResponse;
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function buildTimeSlotSummaries(store: StoreCode): HistoryDetailsResponse["timeslot_breakdown"] {
  const factor = store === "NM" ? 1.15 : store === "HB" ? 0.85 : 0.95;
  return [
    { time_slot: "10-12", net_sales: Math.round(22400 * factor), bill_quantity: 52, bill_count: 18, footfall: 140, nob: 18, atv: 1244, rpv: 160, basket_size: 2.89, conversion_pct: 12.9 },
    { time_slot: "12-14", net_sales: Math.round(38600 * factor), bill_quantity: 88, bill_count: 30, footfall: 210, nob: 30, atv: 1287, rpv: 184, basket_size: 2.93, conversion_pct: 14.3 },
    { time_slot: "14-16", net_sales: Math.round(31200 * factor), bill_quantity: 74, bill_count: 25, footfall: 175, nob: 25, atv: 1248, rpv: 178, basket_size: 2.96, conversion_pct: 14.3 },
    { time_slot: "16-18", net_sales: Math.round(48500 * factor), bill_quantity: 112, bill_count: 38, footfall: 240, nob: 38, atv: 1276, rpv: 202, basket_size: 2.95, conversion_pct: 15.8 },
    { time_slot: "18-20", net_sales: Math.round(49800 * factor), bill_quantity: 108, bill_count: 36, footfall: 235, nob: 36, atv: 1383, rpv: 212, basket_size: 3.0, conversion_pct: 15.3 },
    { time_slot: "20-22", net_sales: Math.round(24000 * factor), bill_quantity: 52, bill_count: 15, footfall: 120, nob: 15, atv: 1600, rpv: 200, basket_size: 3.47, conversion_pct: 12.5 },
  ];
}

export function buildDemoHistoryDates(store: string): HistoryDateSummary[] {
  const today = new Date();
  return [1, 2, 3, 4, 5].map((offset) => {
    const d = new Date(today);
    d.setDate(d.getDate() - offset);
    const iso = d.toISOString().slice(0, 10);
    const netSales = 205000 - offset * 11500;
    const target = 200000;
    const footfall = 1080 - offset * 35;
    const nob = 158 - offset * 6;
    return {
      date: iso,
      day_name: DAY_NAMES[d.getDay()],
      store: store === "ALL" ? "NM" : store,
      net_sales: netSales,
      sales_target: target,
      footfall,
      nob,
      bill_quantity: 460 - offset * 18,
      achievement_pct: Number(((netSales / target) * 100).toFixed(1)),
      atv: Number((netSales / nob).toFixed(1)),
      conversion_pct: Number(((nob / footfall) * 100).toFixed(1)),
    };
  });
}

export function buildDemoHistoryDetails(store: string, date: string): HistoryDetailsResponse {
  const sc = (store === "ALL" ? "NM" : store) as StoreCode;
  const ops = buildDemoOperationsLog(sc, date);
  const parsed = new Date(`${date}T00:00:00`);
  const dayName = Number.isNaN(parsed.getTime()) ? "Saturday" : DAY_NAMES[parsed.getDay()];
  return {
    store: sc,
    date,
    day_name: dayName,
    kpis: { ...DEMO_BASE_KPIS[sc] },
    timeslot_breakdown: buildTimeSlotSummaries(sc),
    bill_logs: ops.bills,
    footfall_logs: ops.footfall,
    nob_logs: ops.nob,
  };
}

export function buildDemoHistoryRange(store: string, startDate: string, endDate: string): HistoryRangeResponse {
  const sc = (store === "ALL" ? "NM" : store) as StoreCode;
  const dates = buildDemoHistoryDates(store);
  const ops = buildDemoOperationsLog(sc, endDate);
  const dailyBreakdown = dates.map((d) => ({
    date: d.date,
    day_name: d.day_name,
    net_sales: d.net_sales,
    sales_target: d.sales_target ?? 200000,
    achievement_pct: d.achievement_pct ?? 95,
    remaining: Math.max(0, (d.sales_target ?? 200000) - d.net_sales),
    bill_quantity: d.bill_quantity,
    footfall: d.footfall,
    nob: d.nob,
    basket_size: Number((d.bill_quantity / d.nob).toFixed(2)),
    atv: d.atv ?? 1250,
    rpv: Number((d.net_sales / d.footfall).toFixed(1)),
    conversion_pct: d.conversion_pct ?? 14.5,
  }));
  return {
    store,
    start_date: startDate,
    end_date: endDate,
    days_count: dailyBreakdown.length,
    kpis: { ...DEMO_BASE_KPIS[sc] },
    daily_breakdown: dailyBreakdown,
    timeslot_breakdown: buildTimeSlotSummaries(sc),
    bill_logs: ops.bills.map((b) => ({ ...b, date: endDate })),
    footfall_logs: ops.footfall.map((f) => ({ ...f, date: endDate })),
    nob_logs: ops.nob.map((n) => ({ ...n, date: endDate })),
  };
}

export function buildDemoDirectives(): DirectivesSummaryResponse {
  const sampleDirective: Directive = {
    id: 1,
    title: "Demo Mode Visualization Notice",
    message: "You are viewing synthetic sample data. No MongoDB database is connected.",
    priority: "normal",
    category: "operations",
    target_store: "ALL",
    author_name: "CITIMART Demo",
    author_title: "Operations Preview",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    active: true,
    read_by: [],
  };
  return {
    directives: [sampleDirective],
    latest_active: sampleDirective,
    unread_count: 1,
    has_urgent: false,
  };
}

export const DEMO_LANDING_HERO: LandingHeroResponse = {
  date: todayLocalDate(),
  total_sales: 507100,
  total_footfall: 2750,
  total_bills: 404,
} as unknown as LandingHeroResponse;
