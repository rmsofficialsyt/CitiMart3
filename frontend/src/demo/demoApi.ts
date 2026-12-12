import { toast } from "sonner";

import { readDemoSession } from "@/auth/AuthProvider";
import type { StoreCode } from "@/lib/authUsers";
import { todayLocalDate } from "@/lib/format";
import {
  DEMO_LANDING_HERO,
  buildDemoAdvisor,
  buildDemoAdvisorBrief,
  buildDemoAdvisorExplain,
  buildDemoAdvisorReplan,
  buildDemoAdvisorWhatIf,
  buildDemoBillLog,
  buildDemoChart,
  buildDemoDirectives,
  buildDemoFootfallLog,
  buildDemoHistoryDates,
  buildDemoHistoryDetails,
  buildDemoHistoryRange,
  buildDemoLiveSnapshot,
  buildDemoNobLog,
  buildDemoOperationsLog,
  buildDemoOverallSnapshot,
  buildDemoTargets,
  buildDemoThresholds,
} from "./demoData";
import type { AdvisorBriefKind, FilterState, OverridableDailyKpi, SaveEntryPayload } from "@/lib/types";

function assertNotPos(): void {
  const session = readDemoSession();
  if (session?.role === "pos") {
    throw new Error("Citi Mart POS accounts are read-only.");
  }
}

function demoSimulatedToast(action: string): void {
  toast.info(`Demo Mode: ${action} (simulated in-memory, no MongoDB connected).`);
}

export const demoApi = {
  systemStatus: async () => ({
    database: {
      status: "up" as const,
      latency_ms: 1,
      database_name: "demo-in-memory (no MongoDB)",
      pool: { min_size: 0, max_size: 0 },
      error: null,
    },
    cache: {
      status: "up" as const,
      latency_ms: 0,
      mode: "in-process" as const,
    },
    server: {
      status: "up" as const,
      started_at: new Date().toISOString(),
      uptime_seconds: 120,
      checked_at: new Date().toISOString(),
    },
    api_roundtrip_ms: 1,
  }),

  meta: async () => ({
    active_stores: ["NM", "HB", "CHW"],
    store_names: ["CITIMART - NEW MARKET", "CITIMART - HATIBAGAN", "CITIMART - CHOWRINGHEE"],
    date_range: `${todayLocalDate()} (Demo Sample)`,
    last_refresh: "Demo In-Memory",
  }),

  advisor: async (store: string, date: string) => buildDemoAdvisor(store as StoreCode, date),
  setAdvisorAction: async (body: { store: string; date: string; action_key: string; done: boolean }) => {
    assertNotPos();
    demoSimulatedToast("Advisor checklist updated");
    return { action_key: body.action_key, done: body.done, updated_by: "DEMO", updated_at: new Date().toISOString() };
  },
  advisorExplain: async (store: string, date: string) => buildDemoAdvisorExplain(store as StoreCode, date),
  advisorWhatIf: async (store: string, date: string, levers: { conversion_pp: number; atv_delta: number; footfall_pct: number }) =>
    buildDemoAdvisorWhatIf(store as StoreCode, date, levers),
  advisorBrief: async (kind: AdvisorBriefKind) => buildDemoAdvisorBrief(kind),
  advisorReplan: async (store: string, month: string) => buildDemoAdvisorReplan(store, month),

  kpiThresholds: async () => buildDemoThresholds(),
  putKpiThresholds: async () => {
    assertNotPos();
    demoSimulatedToast("KPI thresholds updated");
    return buildDemoThresholds();
  },
  resetKpiThreshold: async () => {
    assertNotPos();
    demoSimulatedToast("KPI threshold reset");
    return buildDemoThresholds();
  },

  chart: async (chartId: string, state: FilterState) => buildDemoChart(chartId, state.stores),

  dailyLive: async (store: string, date?: string) => buildDemoLiveSnapshot(store as StoreCode, date ?? todayLocalDate()),
  dailyLiveOverall: async (date?: string) => buildDemoOverallSnapshot(date ?? todayLocalDate()),

  operationsLog: async (store: string, date: string) => buildDemoOperationsLog(store as StoreCode, date),
  billLog: async (store: string, date: string) => buildDemoBillLog(store as StoreCode, date),
  addBillEntry: async (payload: { store: string; date: string; bill_time: string; net_amount: number; bill_quantity: number }) => {
    assertNotPos();
    demoSimulatedToast("Bill entry added");
    return { row: 99, ...payload };
  },
  updateBillEntry: async (payload: { store: string; row: number; bill_time: string; net_amount: number; bill_quantity: number }) => {
    assertNotPos();
    demoSimulatedToast("Bill entry updated");
    return payload;
  },
  deleteBillEntry: async () => {
    assertNotPos();
    demoSimulatedToast("Bill entry deleted");
    return { deleted: true };
  },

  footfallLog: async (store: string, date: string) => buildDemoFootfallLog(store as StoreCode, date),
  addFootfallEntry: async (payload: { store: string; date: string; time: string; footfall: number }) => {
    assertNotPos();
    demoSimulatedToast("Footfall entry added");
    return { row: 99, ...payload };
  },
  updateFootfallEntry: async (payload: { store: string; row: number; time: string; footfall: number }) => {
    assertNotPos();
    demoSimulatedToast("Footfall entry updated");
    return payload;
  },
  deleteFootfallEntry: async () => {
    assertNotPos();
    demoSimulatedToast("Footfall entry deleted");
    return { deleted: true };
  },

  nobLog: async (store: string, date: string) => buildDemoNobLog(store as StoreCode, date),
  addNobEntry: async (payload: { store: string; date: string; time: string; nob: number }) => {
    assertNotPos();
    demoSimulatedToast("NOB entry added");
    return { row: 99, ...payload };
  },
  updateNobEntry: async (payload: { store: string; row: number; time: string; nob: number }) => {
    assertNotPos();
    demoSimulatedToast("NOB entry updated");
    return payload;
  },
  deleteNobEntry: async () => {
    assertNotPos();
    demoSimulatedToast("NOB entry deleted");
    return { deleted: true };
  },

  saveTargetEntry: async (payload: SaveEntryPayload) => {
    assertNotPos();
    demoSimulatedToast("Daily entry saved");
    return { store: payload.store, date: payload.date, ok: true };
  },
  setKpiOverride: async (payload: { store: string; date: string; field: OverridableDailyKpi; value: number }) => {
    assertNotPos();
    demoSimulatedToast("KPI override saved");
    return { ...payload, ok: true };
  },
  clearKpiOverride: async () => {
    assertNotPos();
    demoSimulatedToast("KPI override cleared");
    return { ok: true };
  },

  storeTargets: async (store: string) => buildDemoTargets(store as StoreCode),
  putStoreTarget: async (payload: { store: string; date: string; sales_target: number | null }) => {
    assertNotPos();
    demoSimulatedToast("Store target saved");
    return payload;
  },
  bulkStoreTargets: async () => {
    assertNotPos();
    demoSimulatedToast("Bulk targets saved");
    return { updated: 1 };
  },
  uploadStoreTargets: async () => {
    assertNotPos();
    demoSimulatedToast("Target sheet uploaded");
    return { updated: 1 };
  },
  deleteStoreTarget: async () => {
    assertNotPos();
    demoSimulatedToast("Store target deleted");
    return { deleted: true };
  },

  landingHero: async () => DEMO_LANDING_HERO,
  targetAdjustment: async (store: string, date?: string) => ({
    active: false,
    target_date: date ?? todayLocalDate(),
    store,
  }),

  historyDates: async (store = "ALL") => buildDemoHistoryDates(store),
  historyDetails: async (store: string, date: string) => buildDemoHistoryDetails(store, date),
  historyRange: async (store: string, startDate: string, endDate: string) =>
    buildDemoHistoryRange(store, startDate, endDate),

  directives: async () => buildDemoDirectives(),
  createDirective: async (payload: Record<string, unknown>) => {
    assertNotPos();
    demoSimulatedToast("Directive created");
    return { id: 99, ...payload };
  },
  updateDirective: async (directiveId: number, payload: Record<string, unknown>) => {
    assertNotPos();
    demoSimulatedToast("Directive updated");
    return { id: directiveId, ...payload };
  },
  deleteDirective: async () => {
    assertNotPos();
    demoSimulatedToast("Directive deleted");
    return { deleted: true };
  },
  acknowledgeDirective: async () => {
    assertNotPos();
    return { acknowledged: true };
  },

  sendChatMessage: async () => ({
    session_id: "demo-chat",
    reply: "Demo Mode AI Co-Pilot: You are viewing synthetic sample data with no MongoDB connection.",
    links: [],
  }),
  getChatUsage: async () => ({ turns_used: 1, turns_limit: 50, tokens_used: 120 }),
  listChatSessions: async () => ({ sessions: [] }),
  getChatSessionHistory: async () => ({ messages: [] }),
  deleteChatSession: async () => ({ deleted: true }),
  clearChatSessions: async () => ({ cleared: true }),

  requisitionCategories: async () => ({ categories: ["Apparel & Fashion", "FMCG & Groceries", "Personal Care", "Home Essentials"] }),
  requisitionsList: async () => {
    const today = todayLocalDate();
    const nowIso = new Date().toISOString();
    const requisitions = [
      {
        _id: 101,
        req_code: "REQ-NM-101",
        store_code: "NM" as const,
        store_name: "New Market",
        store_name_full: "CITIMART - NEW MARKET",
        date: today,
        created_at: nowIso,
        updated_at: nowIso,
        created_by_user: "CITIMART - NEW MARKET",
        created_by_name: "New Market Manager",
        created_by_role: "manager",
        target_recipient: "Central Warehouse",
        priority: "High" as const,
        status: "Pending" as const,
        remarks_general: "Weekend evening replenishment (Demo Sample)",
        items: [
          { division: "Apparel", section: "Menswear", department: "Formal Shirts", product_name: "Cotton Slim Shirt (L)", qty: 24, unit: "Pcs", time_required: "Today 6 PM", barcode_details: "890101001" },
        ],
        item_count: 1,
        admin_remarks: "",
      },
      {
        _id: 102,
        req_code: "REQ-HB-102",
        store_code: "HB" as const,
        store_name: "Hatibagan",
        store_name_full: "CITIMART - HATIBAGAN",
        date: today,
        created_at: nowIso,
        updated_at: nowIso,
        created_by_user: "CITIMART - HATIBAGAN",
        created_by_name: "Hatibagan Manager",
        created_by_role: "manager",
        target_recipient: "Central Warehouse",
        priority: "Normal" as const,
        status: "Approved" as const,
        remarks_general: "FMCG aisle stock-up (Demo Sample)",
        items: [
          { division: "FMCG", section: "Beverages", department: "Juices", product_name: "Mango Nectar 1L", qty: 48, unit: "Pcs", time_required: "Tomorrow 11 AM", barcode_details: "890101003" },
        ],
        item_count: 1,
        admin_remarks: "Approved in Demo Mode",
      },
    ];
    return { status: "ok", count: requisitions.length, requisitions };
  },
  createRequisition: async (payload: Record<string, unknown>) => {
    assertNotPos();
    demoSimulatedToast("Requisition created");
    return { id: 99, ...payload };
  },
  getRequisition: async (reqId: number) => ({ id: reqId, status: "PENDING", items: [] }),
  updateRequisitionStatus: async (reqId: number, payload: Record<string, unknown>) => {
    assertNotPos();
    demoSimulatedToast("Requisition status updated");
    return { id: reqId, ...payload };
  },
  deleteRequisition: async () => {
    assertNotPos();
    demoSimulatedToast("Requisition deleted");
    return { deleted: true };
  },

  getStocksSummary: async () => ({ total_skus: 4, total_units: 342, low_stock_count: 1, out_of_stock_count: 1 }),
  listInventory: async (params?: { store_code?: string }) => {
    const store = params?.store_code && params.store_code !== "ALL" ? params.store_code : "NM";
    const items = [
      { store_code: store, barcode: "890101001", item_name: "Classic Oxford Shirt", brand: "CitiWear", division: "Apparel", department: "Menswear", mrp: 1299, current_stock: 145, reorder_level: 30, unit_of_measure: "Pcs" },
      { store_code: store, barcode: "890101002", item_name: "Floral Summer Kurti", brand: "Aurelia", division: "Apparel", department: "Womenswear", mrp: 1499, current_stock: 18, reorder_level: 25, unit_of_measure: "Pcs" },
      { store_code: store, barcode: "890101003", item_name: "Basmati Rice Premium 5kg", brand: "CitiFresh", division: "FMCG", department: "Staples", mrp: 649, current_stock: 179, reorder_level: 40, unit_of_measure: "Bag" },
      { store_code: store, barcode: "890101004", item_name: "Herbal Face Wash 150ml", brand: "GlowPure", division: "Personal Care", department: "Skincare", mrp: 249, current_stock: 0, reorder_level: 15, unit_of_measure: "Pcs" },
    ];
    return { items, total: items.length };
  },
  recordInwardGRN: async () => {
    assertNotPos();
    demoSimulatedToast("Inward GRN recorded");
    return { ok: true };
  },
  recordStockAdjustment: async () => {
    assertNotPos();
    demoSimulatedToast("Stock adjustment recorded");
    return { ok: true };
  },
  listStockMovements: async () => ({ movements: [] }),
  listTransfers: async () => ({ transfers: [] }),
  createTransfer: async () => {
    assertNotPos();
    demoSimulatedToast("Stock transfer created");
    return { ok: true };
  },
  dispatchTransfer: async () => {
    assertNotPos();
    return { ok: true };
  },
  receiveTransfer: async () => {
    assertNotPos();
    return { ok: true };
  },
  cancelOrRejectTransfer: async () => {
    assertNotPos();
    return { ok: true };
  },

  getStaffSummary: async () => ({
    total_staff: 4,
    present_today: 3,
    absent_or_leave: 1,
    morning_count: 3,
    evening_count: 1,
    attendance_pct: 75.0,
  }),
  listStaff: async (params?: { store_code?: string }) => {
    const store = params?.store_code && params.store_code !== "ALL" ? params.store_code : "NM";
    const items = [
      { staff_id: "EMP-101", store_code: store, name: "Anirban Sen", role: "Floor Supervisor", department: "Apparel", shift_preference: "Morning (10AM-7PM)", status: "ACTIVE", phone: "98300-11223" },
      { staff_id: "EMP-102", store_code: store, name: "Moumita Das", role: "Senior Cashier", department: "POS / Billing", shift_preference: "Morning (10AM-7PM)", status: "ACTIVE", phone: "98300-44556" },
      { staff_id: "EMP-103", store_code: store, name: "Subhajit Roy", role: "Sales Associate", department: "FMCG", shift_preference: "Evening (1PM-10PM)", status: "ACTIVE", phone: "98300-77889" },
      { staff_id: "EMP-104", store_code: store, name: "Ritu Chatterjee", role: "Inventory Clerk", department: "Stockroom", shift_preference: "Morning (10AM-7PM)", status: "ON_LEAVE", phone: "98300-99001" },
    ];
    return { total: items.length, items };
  },
  createStaffMember: async (payload: Record<string, unknown>) => {
    assertNotPos();
    demoSimulatedToast("Staff member added");
    return { id: "demo-staff-1", ...payload };
  },
  getStaffMember: async (staffId: string) => ({ id: staffId, name: "Demo Staff" }),
  updateStaffMember: async (staffId: string, _storeCode: string, payload: Record<string, unknown>) => {
    assertNotPos();
    demoSimulatedToast("Staff member updated");
    return { id: staffId, ...payload };
  },
  getDailyAttendance: async (storeCode: string, date: string) => ({
    store_code: storeCode,
    date,
    total_active_staff: 4,
    logged_count: 4,
    records: [
      { staff_id: "EMP-101", name: "Anirban Sen", role: "Floor Supervisor", shift: "Morning", status: "PRESENT", check_in: "10:00", check_out: "" },
      { staff_id: "EMP-102", name: "Moumita Das", role: "Senior Cashier", shift: "Morning", status: "PRESENT", check_in: "10:05", check_out: "" },
      { staff_id: "EMP-103", name: "Subhajit Roy", role: "Sales Associate", shift: "Evening", status: "PRESENT", check_in: "13:00", check_out: "" },
      { staff_id: "EMP-104", name: "Ritu Chatterjee", role: "Inventory Clerk", shift: "Morning", status: "ON_LEAVE", check_in: "", check_out: "" },
    ],
  }),
  saveBatchAttendance: async () => {
    assertNotPos();
    demoSimulatedToast("Attendance saved");
    return { saved: true };
  },

  getWhatsAppAlertConfig: async () => ({ enabled: false, recipients: [] }),
  updateWhatsAppAlertConfig: async (payload: Record<string, unknown>) => {
    assertNotPos();
    return payload;
  },
  triggerWhatsAppAlert: async () => {
    assertNotPos();
    return { sent: false };
  },
  getWhatsAppAlertLogs: async () => ({ logs: [] }),
  listNotifications: async () => ({ items: [], unread_count: 0 }),
  markNotificationRead: async (_notifId: string) => ({ ok: true, notif_id: _notifId }),
  markAllNotificationsRead: async () => ({ ok: true, marked_read: 0 }),
  scanNotifications: async () => ({ created_count: 0, created: [], errors: [] }),
};
