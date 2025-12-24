import React, { useState } from 'react';
import { useHealth } from '../hooks/useHealth';

const STATUS_CFG = {
  checking: { color: "bg-slate-300 animate-pulse", label: "Checking" },
  online: { color: "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]", label: "Online" },
  warning: { color: "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]", label: "Issue" },
  offline: { color: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]", label: "Offline" }
};

export const StatusBadge = ({ url }) => {
  const s = useHealth(url);
  const [tip, setTip] = useState(false);
  const cfg = STATUS_CFG[s.type];
  return (
    <div className="relative flex items-center gap-3 shrink-0 w-24 isolate">
      <div onMouseEnter={() => setTip(true)} onMouseLeave={() => setTip(false)} className={`w-3 h-3 rounded-full cursor-help transition-all duration-500 shrink-0 ${cfg.color}`} />
      <span className="text-[10px] font-bold uppercase tracking-tight text-slate-400 w-14">{cfg.label}</span>
      {tip && <div className="absolute bottom-full left-0 mb-3 w-64 p-3 bg-slate-900 text-white text-[11px] rounded-lg shadow-2xl z-[100] border border-slate-700 pointer-events-none">{s.message}</div>}
    </div>
  );
};