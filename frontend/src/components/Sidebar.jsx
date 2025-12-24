import React from 'react';
import { Folder, Globe, Settings, ChevronDown } from 'lucide-react';

export const Sidebar = ({ data, expanded, toggle, ns, file, onSelect, onViewSettings, view }) => (
  <aside className="w-64 bg-slate-900 text-white flex flex-col shadow-2xl z-20">
    <div className="p-6 flex items-center gap-3 border-b border-slate-800/50"><img src="/40x40.svg" alt="DashPortal Logo" className="w-10 h-10" /><h1 className="font-black text-xl tracking-tighter italic uppercase">DashPortal</h1></div>
    <nav className="flex-1 p-4 space-y-4 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700">
      {data && Object.keys(data).map(dir => (
        <div key={dir} className="space-y-1">
          <button onClick={() => toggle(dir)} className="w-full flex items-center justify-between px-4 py-2 text-xs font-bold text-slate-500 uppercase tracking-wider hover:text-white transition-colors">
            <div className="flex items-center gap-2 truncate pr-2"><Folder size={14} className="shrink-0" /><span className="truncate">{dir}</span></div>
            <ChevronDown size={14} className={`transition-transform ${expanded[dir] ? '' : '-rotate-90'} shrink-0`} />
          </button>
          {expanded[dir] && <div className="space-y-1 ml-2 border-l border-slate-800 pl-2 animate-in slide-in-from-left-2 duration-200">
            {Object.keys(data[dir]).map(f => (
              <button key={f} onClick={() => onSelect(dir, f)} className={`w-full flex items-center gap-3 px-4 py-2 rounded-xl transition-all text-xs font-bold uppercase tracking-wider ${ns === dir && file === f && view === 'browser' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-slate-800'}`}>
                <Globe size={14} /><span className="truncate">{data[dir][f].name || f}</span>
              </button>
            ))}
          </div>}
        </div>
      ))}
    </nav>
    <div className="p-4 border-t border-slate-800/50">
      <button onClick={onViewSettings} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'settings' ? 'bg-slate-700 text-white' : 'text-slate-500 hover:bg-slate-800'}`}><Settings size={18} /> <span className="text-xs font-bold uppercase tracking-wider">Settings</span></button>
    </div>
  </aside>
);