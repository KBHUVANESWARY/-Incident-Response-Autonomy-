import React, { useState, useEffect, useRef } from "react";
import { 
  Activity, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  FileText, 
  Search, 
  ShieldAlert, 
  Terminal, 
  TrendingUp, 
  Users, 
  Zap,
  ChevronRight,
  Database,
  Layout,
  CreditCard
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { runIncidentAgent, IncidentState } from "./services/incidentAgent";

const PhaseIcon = ({ phase }: { phase: string }) => {
  switch (phase) {
    case "Ingest": return <Activity className="w-5 h-5 text-blue-400" />;
    case "Triage": return <Search className="w-5 h-5 text-yellow-400" />;
    case "Investigate": return <ShieldAlert className="w-5 h-5 text-orange-400" />;
    case "Hypothesize": return <TrendingUp className="w-5 h-5 text-purple-400" />;
    case "Verify": return <CheckCircle2 className="w-5 h-5 text-green-400" />;
    case "Report": return <FileText className="w-5 h-5 text-emerald-400" />;
    default: return <Clock className="w-5 h-5 text-gray-400" />;
  }
};

const ServiceIcon = ({ service }: { service: string }) => {
  switch (service.toLowerCase()) {
    case "frontend": return <Layout className="w-4 h-4" />;
    case "payments": return <CreditCard className="w-4 h-4" />;
    case "database": return <Database className="w-4 h-4" />;
    default: return <Zap className="w-4 h-4" />;
  }
};

export default function App() {
  return (
    <IncidentDashboard />
  );
}

function IncidentDashboard() {
  const [state, setState] = useState<Partial<IncidentState>>({
    phase: "Ingest",
    impactedServices: [],
    severity: "UNKNOWN",
    startTime: "UNKNOWN",
    timeline: [],
    hypotheses: [],
    report: "",
    actionItems: [],
    logs: [],
  });
  const [isRunning, setIsRunning] = useState(false);
  const [scenarios, setScenarios] = useState<any[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<any>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/scenarios")
      .then(async res => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.json();
      })
      .then(data => {
        setScenarios(data);
      })
      .catch(err => {
        console.error("Failed to load scenarios", err);
        // Fallback to empty scenarios if API fails
        setScenarios([]);
      });
  }, []);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.logs]);

  const handleStart = async () => {
    setIsRunning(true);
    await runIncidentAgent((update) => {
      setState((prev) => ({ ...prev, ...update }));
    }, selectedScenario);
    setIsRunning(false);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#E4E3E0] font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-white/10 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-black" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Sentinel AI <span className="text-emerald-500 font-mono text-sm ml-2">v1.0</span></h1>
          </div>
          <div className="flex items-center gap-4">
            {/* Scenario Selector */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase opacity-40">Scenario:</span>
              <select 
                className="bg-white/5 border border-white/10 rounded px-2 py-1 text-xs font-mono focus:outline-none focus:border-emerald-500/50"
                onChange={(e) => {
                  const id = parseInt(e.target.value);
                  setSelectedScenario(scenarios.find(s => s.id === id) || null);
                }}
                disabled={isRunning}
              >
                <option value="">Default (Gold Case)</option>
                {scenarios.map(s => (
                  <option key={s.id} value={s.id}>{s.scenario}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
              <div className={`w-2 h-2 rounded-full ${isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-gray-500'}`} />
              <span className="text-xs font-mono uppercase tracking-wider opacity-70">
                {isRunning ? 'Agent Active' : 'System Idle'}
              </span>
            </div>
            <button 
              onClick={handleStart}
              disabled={isRunning}
              className={`px-4 py-1.5 rounded-lg font-medium transition-all flex items-center gap-2 ${
                isRunning 
                ? 'bg-white/5 text-gray-500 cursor-not-allowed' 
                : 'bg-emerald-500 text-black hover:bg-emerald-400 active:scale-95'
              }`}
            >
              <Zap className="w-4 h-4" />
              {isRunning ? 'Processing...' : 'Start Analysis'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-12 gap-6">
        {/* Left Column: Status & Timeline */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          {/* Phase Progress */}
          <section className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h2 className="text-xs font-mono uppercase tracking-[0.2em] opacity-50 mb-6">Execution Pipeline</h2>
            <div className="flex items-center justify-between relative">
              <div className="absolute top-1/2 left-0 w-full h-px bg-white/10 -translate-y-1/2 z-0" />
              {["Ingest", "Triage", "Investigate", "Hypothesize", "Verify", "Report"].map((p, i) => {
                const isActive = state.phase === p;
                const isPast = ["Ingest", "Triage", "Investigate", "Hypothesize", "Verify", "Report"].indexOf(state.phase!) > i;
                return (
                  <div key={p} className="relative z-10 flex flex-col items-center gap-3">
                    <div className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-500 ${
                      isActive ? 'bg-emerald-500 border-emerald-400 scale-110 shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 
                      isPast ? 'bg-emerald-500/20 border-emerald-500/50' : 'bg-black border-white/10'
                    }`}>
                      <PhaseIcon phase={p} />
                    </div>
                    <span className={`text-[10px] font-mono uppercase tracking-wider ${isActive ? 'text-emerald-400' : 'opacity-40'}`}>{p}</span>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Incident Overview */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
              <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-40 mb-3">Severity</h3>
              <div className={`text-lg font-bold flex items-center gap-2 ${
                state.severity === 'CRITICAL' ? 'text-red-400' : 'text-emerald-400'
              }`}>
                <AlertCircle className="w-5 h-5" />
                {state.severity}
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
              <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-40 mb-3">Start Time</h3>
              <div className="text-lg font-bold flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-400" />
                {state.startTime === 'UNKNOWN' ? '---' : new Date(state.startTime!).toLocaleTimeString()}
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
              <h3 className="text-[10px] font-mono uppercase tracking-widest opacity-40 mb-3">Impacted Services</h3>
              <div className="flex flex-wrap gap-2">
                {state.impactedServices?.length ? state.impactedServices.map(s => (
                  <span key={s} className="px-2 py-1 bg-white/5 border border-white/10 rounded text-[10px] font-mono uppercase flex items-center gap-1.5">
                    <ServiceIcon service={s} />
                    {s}
                  </span>
                )) : <span className="text-gray-600">---</span>}
              </div>
            </div>
          </div>

          {/* Timeline */}
          <section className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h2 className="text-xs font-mono uppercase tracking-[0.2em] opacity-50 mb-6">Incident Timeline</h2>
            <div className="space-y-6 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-white/10">
              {state.timeline?.length ? state.timeline.map((item, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={i} 
                  className="flex gap-6 relative"
                >
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center z-10 shrink-0">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  </div>
                  <div className="flex-1 pb-6 border-b border-white/5 last:border-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-mono text-emerald-400">{item.time}</span>
                      <span className="text-[10px] font-mono opacity-30 bg-white/5 px-2 py-0.5 rounded border border-white/10">
                        {item.evidence}
                      </span>
                    </div>
                    <p className="text-sm font-medium">{item.event}</p>
                  </div>
                </motion.div>
              )) : (
                <div className="py-12 text-center opacity-30 italic text-sm">Waiting for forensic analysis...</div>
              )}
            </div>
          </section>

          {/* Hypotheses */}
          <section className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h2 className="text-xs font-mono uppercase tracking-[0.2em] opacity-50 mb-6">Root Cause Hypotheses</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.hypotheses?.length ? state.hypotheses.map((h, i) => (
                <div key={i} className="p-4 bg-white/5 border border-white/10 rounded-xl">
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                      h.likelihood === 'High' ? 'bg-red-500/20 border-red-500/50 text-red-400' : 'bg-yellow-500/20 border-yellow-500/50 text-yellow-400'
                    }`}>
                      {h.likelihood} Likelihood
                    </span>
                    <TrendingUp className="w-4 h-4 opacity-30" />
                  </div>
                  <h4 className="font-bold mb-2">{h.cause}</h4>
                  <p className="text-xs opacity-60 leading-relaxed">{h.reason}</p>
                </div>
              )) : (
                <div className="col-span-2 py-8 text-center opacity-30 italic text-sm">Generating hypotheses...</div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Logs & Action Items */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          {/* Action Items */}
          <section className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h2 className="text-xs font-mono uppercase tracking-[0.2em] opacity-50 mb-6">Action Items</h2>
            <div className="space-y-3">
              {state.actionItems?.length ? state.actionItems.map((item, i) => (
                <div key={i} className="p-3 bg-black/40 border border-white/10 rounded-lg flex items-start gap-3">
                  <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                    item.priority === 'HIGH' ? 'bg-red-500' : 'bg-yellow-500'
                  }`} />
                  <div>
                    <p className="text-xs font-medium mb-1">{item.task}</p>
                    <div className="flex items-center gap-2 opacity-40">
                      <Users className="w-3 h-3" />
                      <span className="text-[10px] font-mono">{item.owner}</span>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="py-8 text-center opacity-30 italic text-sm">Awaiting report generation...</div>
              )}
            </div>
          </section>

          {/* Agent Terminal */}
          <section className="bg-black border border-white/10 rounded-2xl overflow-hidden flex flex-col h-[500px]">
            <div className="px-4 py-2 border-b border-white/10 bg-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-3 h-3 text-emerald-400" />
                <span className="text-[10px] font-mono uppercase tracking-widest opacity-50">Agent Console</span>
              </div>
              <div className="flex gap-1.5">
                <div className="w-2 h-2 rounded-full bg-red-500/50" />
                <div className="w-2 h-2 rounded-full bg-yellow-500/50" />
                <div className="w-2 h-2 rounded-full bg-green-500/50" />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 font-mono text-[11px] space-y-2 scrollbar-thin scrollbar-thumb-white/10">
              {state.logs?.map((log, i) => (
                <div key={i} className="opacity-70 hover:opacity-100 transition-opacity">
                  <span className="text-emerald-500/50 mr-2">›</span>
                  {log}
                </div>
              ))}
              <div ref={logEndRef} />
            </div>
          </section>
        </div>

        {/* Full Width: Final Report */}
        <AnimatePresence>
          {state.report && (
            <motion.section 
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              className="col-span-12 bg-white/5 border border-white/10 rounded-2xl p-8"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-bold flex items-center gap-3">
                  <FileText className="w-6 h-6 text-emerald-400" />
                  Final Incident Report
                </h2>
                <button className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-xs font-medium hover:bg-white/10 transition-colors">
                  Export as PDF
                </button>
              </div>
              <div className="prose prose-invert max-w-none prose-emerald prose-sm">
                <div className="whitespace-pre-wrap font-mono text-sm opacity-80 leading-relaxed">
                  {state.report}
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="max-w-7xl mx-auto p-6 border-t border-white/10 mt-12 flex items-center justify-between opacity-30 text-[10px] font-mono uppercase tracking-widest">
        <span>Sentinel AI Incident Response System</span>
        <span>© 2026 Agentic Autonomy Lab</span>
      </footer>
    </div>
  );
}
