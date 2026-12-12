import { motion } from "framer-motion";
import { ArrowRight, Eye, ShieldCheck, Store } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { ACCOUNT_OPTIONS, ADMIN_USERNAME, SIGN_IN_OPTIONS, type SignInOption } from "@/lib/authUsers";

interface AccountPickerProps {
  /** Stack in a single column (used inside the narrow Login card). */
  dense?: boolean;
  /** Optional custom click handler (used by DemoLoginPage for 1-click demo login). */
  onSelectAccount?: (option: SignInOption) => void;
}

/**
 * Grid of the seven fixed accounts in a 1-3-3 layout:
 * - Row 1: 1 Administrator card
 * - Row 2: 3 Store Manager cards (NM, HB, CHW)
 * - Row 3: 3 Citi Mart POS / Cashier cards (NM, HB, CHW)
 */
export function AccountPicker({ dense = false, onSelectAccount }: AccountPickerProps) {
  const navigate = useNavigate();

  const roleOf = (username: string) =>
    ACCOUNT_OPTIONS.find((a) => a.username === username)?.role ?? "manager";

  const adminOptions = SIGN_IN_OPTIONS.filter((o) => roleOf(o.username) === "admin");
  const managerOptions = SIGN_IN_OPTIONS.filter((o) => roleOf(o.username) === "manager");
  const posOptions = SIGN_IN_OPTIONS.filter((o) => roleOf(o.username) === "pos");

  const renderCard = (o: SignInOption, i: number) => {
    const role = roleOf(o.username);
    const isAdmin = o.username === ADMIN_USERNAME;
    const isPos = role === "pos";
    const Icon = isAdmin ? ShieldCheck : isPos ? Eye : Store;

    return (
      <motion.button
        key={o.username}
        type="button"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          delay: 0.04 * i,
          duration: 0.35,
          ease: "easeOut",
        }}
        whileHover={{ y: -3, scale: 1.015 }}
        whileTap={{ scale: 0.985 }}
        onClick={() =>
          onSelectAccount
            ? onSelectAccount(o)
            : navigate(`/login?account=${encodeURIComponent(o.username)}`)
        }
        className={`lg-glass-surface group relative flex h-full w-full items-center justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-all duration-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] cursor-pointer ${
          isAdmin
            ? "border-rose-400/35 bg-gradient-to-br from-[#b52026]/25 via-slate-900/80 to-[#23407d]/30 hover:border-rose-400/70 hover:shadow-lg hover:shadow-[#b52026]/20 glassy:border-rose-300/75 glassy:bg-white/70 glassy:bg-none glassy:hover:border-rose-400"
            : isPos
            ? "border-amber-400/25 bg-gradient-to-br from-amber-950/35 via-slate-900/80 to-slate-900/70 hover:border-amber-400/65 hover:shadow-lg hover:shadow-amber-500/15 glassy:border-amber-300/80 glassy:bg-amber-50/70 glassy:bg-none glassy:hover:border-amber-500"
            : "border-white/15 bg-gradient-to-br from-[#1b1018]/75 via-slate-900/80 to-[#142040]/70 hover:border-blue-400/60 hover:shadow-lg hover:shadow-[#23407d]/25 glassy:border-white/80 glassy:bg-white/65 glassy:bg-none glassy:hover:border-blue-400"
        }`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className={`shrink-0 rounded-lg p-2 border transition-all group-hover:scale-110 ${
              isAdmin
                ? "border-rose-400/30 bg-gradient-to-br from-[#b52026]/35 to-[#23407d]/35 text-rose-200 glassy:bg-rose-500/15 glassy:text-rose-700 glassy:border-rose-300"
                : isPos
                ? "border-amber-400/30 bg-amber-500/20 text-amber-200 glassy:bg-amber-500/15 glassy:text-amber-700 glassy:border-amber-300"
                : "border-white/15 bg-gradient-to-br from-[#b52026]/20 to-[#23407d]/30 text-sky-200 glassy:bg-blue-500/15 glassy:text-blue-700 glassy:border-blue-300"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
          </div>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs sm:text-sm font-semibold text-slate-100 group-hover:text-white glassy:text-slate-900 glassy:group-hover:text-slate-950 transition-colors">
              {o.title}
            </span>
            <span className="mt-0.5 block truncate text-[11px] text-slate-300/80 glassy:text-slate-600">{o.sub}</span>
          </span>
        </span>

        <div className="shrink-0 rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 glassy:border-slate-300/70 glassy:bg-white/70 glassy:text-slate-700 transition-all group-hover:border-white/25 group-hover:bg-gradient-to-r group-hover:from-[#b52026] group-hover:to-[#23407d] group-hover:text-white group-hover:translate-x-0.5">
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </div>
      </motion.button>
    );
  };

  if (dense) {
    return (
      <div className="grid grid-cols-1 gap-3">
        {SIGN_IN_OPTIONS.map((o, i) => renderCard(o, i))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Row 1: 1 Admin (centered, same card width as rows below) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-start-2">
          {adminOptions.map((o, i) => renderCard(o, i))}
        </div>
      </div>

      {/* Row 2: 3 Store Managers */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 auto-rows-fr">
        {managerOptions.map((o, i) => renderCard(o, i + 1))}
      </div>

      {/* Row 3: 3 Citi Mart POS / Cashiers */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 auto-rows-fr">
        {posOptions.map((o, i) => renderCard(o, i + 4))}
      </div>
    </div>
  );
}
