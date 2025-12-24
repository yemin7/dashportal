import React, { useState, useEffect } from 'react';
import { Settings, Folder, Save, AlertCircle, Search, ExternalLink, Loader2 } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { StatusBadge } from './components/StatusBadge';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [view, setView] = useState('browser');
  const [path, setPath] = useState('');
  const [err, setErr] = useState(null);
  const [ns, setNs] = useState(null);
  const [file, setFile] = useState('');
  const [env, setEnv] = useState('');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/config');
      if (res.status === 404) return setView('settings');

      const responseData = await res.json();

      if (res.ok && responseData.config) {
        setData(responseData.config);

        if (responseData.currentPath) {
          setPath(responseData.currentPath);
        }

        if (!ns) {
          const json = responseData.config;
          const firstDir = Object.keys(json)[0];
          const firstFile = Object.keys(json[firstDir])[0];
          if (firstFile) handleSelect(firstDir, firstFile, json);
        }
        setView('browser');
      } else {
        setErr("No YAML files found.");
        setView('settings');
      }
    } catch (e) {
      setErr("Backend error.");
    }
  };


  useEffect(() => { fetchConfig(); }, []);

  const handleSelect = (d, f, src = data) => {
    setNs(d); setFile(f);
    const envs = src[d][f]?.environments;
    setEnv(envs && !envs[env] ? Object.keys(envs)[0] : envs ? env : '');
  };

  const savePath = async () => {
    if (!path) return;
    setIsSaving(true);
    try {
      const response = await fetch('/api/set-path', {
        method: 'POST',
        body: JSON.stringify({ path }),
        headers: { 'Content-Type': 'application/json' }
      });
      if (response.ok) {
        setErr(null);
        setTimeout(() => { fetchConfig(); setIsSaving(false); }, 300);
      } else {
        const errorData = await response.json();
        setErr(errorData.error || "Invalid path.");
        setIsSaving(false);
      }
    } catch { setErr("Connection error."); setIsSaving(false); }
  };

  const activeData = data?.[ns]?.[file];
  const resources = (activeData?.environments?.[env]?.resources || []).filter(r => r.name.toLowerCase().includes(search.toLowerCase()));

  const isValidUrl = (s) => {
    try {
      const u = new URL(s);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch { return false; }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      {/* Sidebar component with directory/file navigation */}
      <Sidebar
        data={data}
        expanded={expanded}
        toggle={d => setExpanded(p => ({ ...p, [d]: !p[d] }))}
        ns={ns}
        file={file}
        onSelect={(d, f) => { setView('browser'); handleSelect(d, f); }}
        onViewSettings={() => setView('settings')}
        view={view}
      />

      <main className="flex-1 flex flex-col relative z-10 min-w-0">
        {view === 'settings' ? (
          <div className="p-20 max-w-3xl mx-auto animate-in fade-in zoom-in-95 duration-300">
            <div className="flex items-center gap-4 mb-8">
              <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl">
                <Settings size={32} />
              </div>
              <div>
                <h1 className="text-3xl font-black text-slate-800 uppercase italic">Settings</h1>
                <p className="text-slate-500 font-medium">Configure source path.</p>
              </div>
            </div>
            <div className="bg-white p-10 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100">
              <label className="block text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Local Path</label>
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <Folder className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    type="text"
                    value={path}
                    onChange={e => setPath(e.target.value)}
                    placeholder="/path/to/yaml"
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl font-mono text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <button
                  onClick={savePath}
                  disabled={isSaving || !path}
                  className={`px-8 py-4 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-blue-900/10 active:scale-95 ${isSaving ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
                >
                  {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                  {isSaving ? 'Saving...' : 'Save Path'}
                </button>
              </div>
              {err && (
                <div className="mt-6 p-4 bg-rose-50 text-rose-600 rounded-2xl flex items-center gap-3 text-sm font-bold border border-rose-100">
                  <AlertCircle size={20} />
                  <span>{err}</span>
                </div>
              )}
            </div>
          </div>
        ) : data && ns && activeData ? (
          <>
            {/* Header with Environment Toggles and Search */}
            <header className="h-24 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-10 shrink-0 sticky top-0 z-30">
              <h2 className="text-3xl font-black text-slate-800 uppercase italic tracking-tighter">{activeData.name || file}</h2>
              <div className="flex gap-4 items-center">
                <div className="flex bg-slate-100 p-1 rounded-xl">
                  {activeData.environments && Object.keys(activeData.environments).map(k => (
                    <button
                      key={k}
                      onClick={() => setEnv(k)}
                      className={`px-6 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${env === k ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                      {k === 'non-prod' ? 'NonProd' : k === 'prod' ? 'Prod' : (activeData.environments[k].name || k)}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="pl-12 pr-4 py-2.5 bg-slate-100 border-none rounded-2xl text-sm focus:ring-2 focus:ring-blue-500 w-48 focus:w-64 outline-none"
                  />
                </div>
              </div>
            </header>

            {/* Main Resource List */}
            <div className="flex-1 overflow-y-auto p-10 bg-slate-50/50">
              <div className="max-w-4xl mx-auto space-y-3">
                {resources.map((res, i) => isValidUrl(res.url) ? (
                  <a
                    key={i}
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-5 bg-white border border-slate-200 rounded-2xl hover:border-blue-400 hover:shadow-xl transition-all group relative animate-in fade-in slide-in-from-bottom-2 duration-500"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <div className="flex items-center gap-8 flex-1">
                      <StatusBadge url={res.url} />
                      <div className="border-l border-slate-100 pl-8">
                        <h3 className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors">{res.name}</h3>
                        <p className="text-[10px] font-mono text-slate-400 truncate max-w-sm">{res.url}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-slate-300 group-hover:text-blue-500 ml-4 shrink-0">
                      <span className="text-[10px] font-black uppercase opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0 tracking-widest">Launch</span>
                      <ExternalLink size={18} />
                    </div>
                  </a>
                ) : (
                  <div key={i} className="flex items-center justify-between p-5 bg-slate-100 border border-slate-200 rounded-2xl opacity-70">
                    <div className="flex items-center gap-8 flex-1">
                      <div className="w-3 h-3 rounded-full bg-slate-300 shrink-0" />
                      <div className="border-l border-slate-200 pl-8"><h3 className="font-bold text-slate-500">{res.name}</h3><p className="text-[10px] font-mono text-slate-400">Invalid URL</p></div>
                    </div>
                  </div>
                ))}
                {resources.length === 0 && (
                  <div className="text-center py-20 text-slate-400">
                    <p className="text-sm font-medium">No resources found matching "{search}"</p>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4">
            <Loader2 className="animate-spin" size={32} />
            <p className="font-mono text-xs uppercase tracking-widest">Initialising Systems...</p>
          </div>
        )}
      </main>
    </div>
  );;
};

export default Dashboard;
