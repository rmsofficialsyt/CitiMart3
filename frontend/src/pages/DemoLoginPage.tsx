import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, DatabaseZap, Droplets, LogIn, Sparkles } from "lucide-react";
import { useTheme } from "next-themes";
import { useNavigate } from "react-router-dom";

import { useAuth } from "@/auth/AuthProvider";
import citimartLogo from "@/assets/citimart-logo.png";
import { AccountPicker } from "@/components/AccountPicker";
import { LegalNoticeModal, type LegalDocType } from "@/components/LegalNoticeModal";
import { ACCOUNT_OPTIONS, type SignInOption } from "@/lib/authUsers";

export function DemoLoginPage() {
  const navigate = useNavigate();
  const { signInDemo } = useAuth();
  const { theme, setTheme } = useTheme();
  const isGlassy = theme === "glassy";
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocType>("about");

  function openLegalDoc(doc: LegalDocType) {
    setActiveLegalDoc(doc);
    setIsLegalModalOpen(true);
  }

  function handleDemoSelect(opt: SignInOption) {
    const account = ACCOUNT_OPTIONS.find((a) => a.username === opt.username);
    if (!account) return;
    signInDemo(account.role, account.storeCode);
    navigate("/app", { replace: true });
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[linear-gradient(125deg,#7a151a_0%,#3d1538_38%,#193066_75%,#101f44_100%)] glassy:bg-[linear-gradient(135deg,#dbeafe_0%,#eff6ff_38%,#e0e7ff_74%,#f0f9ff_100%)] px-4 py-8 text-slate-100 glassy:text-slate-900 selection:bg-[#b52026] selection:text-white">
      {/* Dynamic Animated Ambient Background Orbs & Sales Line Graph */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <svg
          className="absolute top-0 left-0 w-full h-[650px] opacity-25 glassy:opacity-35"
          viewBox="0 0 1440 600"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="demoBgLineGradPrimary" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#e11d48" stopOpacity="0.35" />
              <stop offset="35%" stopColor="#b52026" stopOpacity="0.85" />
              <stop offset="70%" stopColor="#6366f1" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id="demoBgAreaGradPrimary" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#b52026" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#23407d" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#0a0d16" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="demoBgLineGradSecondary" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.15" />
              <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#23407d" stopOpacity="0.3" />
            </linearGradient>
          </defs>

          <line x1="0" y1="120" x2="1440" y2="120" stroke={isGlassy ? "rgba(15,23,42,0.06)" : "rgba(255,255,255,0.03)"} strokeDasharray="6 6" />
          <line x1="0" y1="240" x2="1440" y2="240" stroke={isGlassy ? "rgba(15,23,42,0.06)" : "rgba(255,255,255,0.03)"} strokeDasharray="6 6" />
          <line x1="0" y1="360" x2="1440" y2="360" stroke={isGlassy ? "rgba(15,23,42,0.06)" : "rgba(255,255,255,0.03)"} strokeDasharray="6 6" />
          <line x1="0" y1="480" x2="1440" y2="480" stroke={isGlassy ? "rgba(15,23,42,0.06)" : "rgba(255,255,255,0.03)"} strokeDasharray="6 6" />

          <motion.path
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.6 }}
            transition={{ duration: 2.2, ease: "easeInOut" }}
            d="M 0,380 C 180,340 320,420 480,310 C 640,200 800,280 960,180 C 1120,80 1280,190 1440,110"
            stroke="url(#demoBgLineGradSecondary)"
            strokeWidth="2"
            strokeDasharray="4 4"
            fill="none"
          />
          <motion.path
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.8, delay: 0.5 }}
            d="M 0,320 C 160,280 280,350 440,220 C 600,90 760,190 920,110 C 1080,30 1240,120 1440,40 L 1440,600 L 0,600 Z"
            fill="url(#demoBgAreaGradPrimary)"
          />
          <motion.path
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 2.5, ease: "easeInOut" }}
            d="M 0,320 C 160,280 280,350 440,220 C 600,90 760,190 920,110 C 1080,30 1240,120 1440,40"
            stroke="url(#demoBgLineGradPrimary)"
            strokeWidth="3.5"
            fill="none"
          />
        </svg>

        <motion.div
          aria-hidden
          className="absolute -top-[15%] -left-[10%] h-[36rem] w-[36rem] rounded-full bg-[#dc2626]/30 glassy:bg-sky-400/35 blur-[130px]"
          animate={{ x: [0, 35, 0], y: [0, 30, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          aria-hidden
          className="absolute -bottom-[15%] -right-[10%] h-[36rem] w-[36rem] rounded-full bg-[#2563eb]/30 glassy:bg-indigo-400/30 blur-[130px]"
          animate={{ x: [0, -35, 0], y: [0, -30, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_25%,rgba(10,13,22,0.45)_100%)] glassy:opacity-15" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
      </div>

      {/* Main Demo Card Container (matches LoginPage) */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="lg-glass-surface relative w-full max-w-3xl 2xl:max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-slate-900/95 via-[#0f1628]/90 to-[#162244]/60 glassy:border-white/80 glassy:bg-white/65 glassy:bg-none p-4 backdrop-blur-2xl shadow-2xl glassy:shadow-[0_24px_64px_rgba(30,58,138,0.16),inset_0_1px_0_rgba(255,255,255,0.9)] transition-[max-width] duration-300 sm:p-8"
      >
        {/* Flush Glossy Red-Blue TopBar inside card */}
        <div className="glossy-topbar relative -mx-4 -mt-4 mb-5 flex items-center justify-between gap-2 px-4 py-3.5 sm:-mx-8 sm:-mt-8 sm:mb-6 sm:px-8 sm:py-4 border-b-0!">
          <motion.div
            whileHover={{ scale: 1.03 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
            className="inline-flex items-center"
          >
            <img
              src={citimartLogo}
              alt="CITIMART - Value for Money Re-defined"
              className="h-10 w-auto sm:h-12 object-contain drop-shadow-md"
            />
          </motion.div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme(isGlassy ? "light" : "glassy")}
              aria-label={isGlassy ? "Switch to Classic Theme" : "Switch to Glassy Theme"}
              title={isGlassy ? "Switch to Classic Theme" : "Switch to Glassy Theme"}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                isGlassy
                  ? "border-sky-200/80 bg-white/30 text-white shadow-sm"
                  : "border-white/25 bg-white/10 text-white/90 hover:bg-white/20"
              }`}
            >
              <Droplets className="h-3.5 w-3.5" />
            </button>

            <motion.button
              type="button"
              whileHover={{ x: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/25 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Overview</span>
            </motion.button>
          </div>
        </div>

        {/* Header Title */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 glassy:text-amber-700">
            <Sparkles className="h-3.5 w-3.5 text-amber-400 glassy:text-amber-600" />
            <span>Interactive Demo Mode · No MongoDB</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white glassy:text-slate-900 sm:text-3xl">
            Direct Demo Access
          </h1>
          <p className="text-xs text-slate-400 glassy:text-slate-600">
            One-click project visualization using synthetic sample data (no real-time database connection)
          </p>
        </div>

        {/* 1-3-3 Account Grid (exact same component & layout as /login) */}
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold tracking-wider uppercase text-slate-400 glassy:text-slate-600">
              Select a Demo Role
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 glassy:text-emerald-700 font-medium">
              <DatabaseZap className="h-3 w-3" />
              No Password Required
            </span>
          </div>

          <AccountPicker onSelectAccount={handleDemoSelect} />

          <div className="mt-4 flex flex-col items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/20 glassy:border-slate-300 glassy:bg-white/70 glassy:text-slate-800 cursor-pointer transition-colors"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Switch to Real Portal Sign In</span>
            </button>
          </div>
        </div>

        {/* Footer info inside card */}
        <div className="mt-8 border-t border-white/10 glassy:border-slate-300/70 pt-4 text-center text-xs text-slate-500 glassy:text-slate-600 space-y-2">
          <p>
            &copy; {new Date().getFullYear()} CITIMART Operations. All rights reserved. &middot; Kolkata, West Bengal, India.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => openLegalDoc("about")}
              className="hover:text-slate-300 glassy:hover:text-slate-900 transition-colors cursor-pointer"
            >
              About Us
            </button>
            <span>&middot;</span>
            <button
              type="button"
              onClick={() => openLegalDoc("terms")}
              className="hover:text-slate-300 glassy:hover:text-slate-900 transition-colors cursor-pointer"
            >
              Terms of Use
            </button>
            <span>&middot;</span>
            <button
              type="button"
              onClick={() => openLegalDoc("privacy")}
              className="hover:text-slate-300 glassy:hover:text-slate-900 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </motion.div>

      <LegalNoticeModal
        open={isLegalModalOpen}
        onOpenChange={setIsLegalModalOpen}
        activeDoc={activeLegalDoc}
        onDocChange={setActiveLegalDoc}
      />
    </div>
  );
}
