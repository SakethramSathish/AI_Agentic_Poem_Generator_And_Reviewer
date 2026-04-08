import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  History, 
  ExternalLink, 
  CheckCircle2, 
  Loader2,
  PenTool,
  ArrowRight,
  Zap,
  Moon,
  Sun,
  Trash2,
  X,
  FileText,
  AlertCircle,
  Trophy,
  Activity,
  ChevronRight
} from 'lucide-react';
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis,
  ResponsiveContainer 
} from 'recharts';
import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

// --- Components ---

const Toast = ({ message, type, onClose }) => (
  <motion.div 
    initial={{ x: 100, opacity: 0 }}
    animate={{ x: 0, opacity: 1 }}
    exit={{ x: 100, opacity: 0 }}
    className={`fixed bottom-8 right-8 z-[100] brutal-card px-6 py-4 flex items-center gap-4 ${
      type === 'error' ? 'bg-red-500 text-white' : 'bg-brutal-cyan text-black'
    }`}
  >
    {type === 'error' ? <AlertCircle size={24} strokeWidth={3} /> : <CheckCircle2 size={24} strokeWidth={3} />}
    <span className="font-black uppercase tracking-tight">{message}</span>
    <button onClick={onClose} className="ml-4 hover:scale-125 transition-transform">
      <X size={20} strokeWidth={4} />
    </button>
  </motion.div>
);

function App() {
  const [topic, setTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState('');
  const [isDark, setIsDark] = useState(false);
  const [isArchivesOpen, setIsArchivesOpen] = useState(false);
  const [archives, setArchives] = useState([]);
  const [toasts, setToasts] = useState([]);

  // Toast Helper
  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts([...toasts, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  };

  // Toggle dark mode
  useEffect(() => {
    if (isDark) document.body.classList.add('dark');
    else document.body.classList.remove('dark');
  }, [isDark]);

  // Fetch archives
  const fetchArchives = async () => {
    try {
      const response = await axios.get(`${API_URL}/archives`);
      setArchives(response.data);
    } catch (error) {
      console.error('Failed to fetch archives:', error);
    }
  };

  useEffect(() => {
    if (isArchivesOpen) fetchArchives();
  }, [isArchivesOpen]);

  const generatePoem = async () => {
    if (!topic.trim()) return;
    
    setIsGenerating(true);
    setResult(null);
    setStatus('Waking up the agents...');
    
    try {
      const response = await fetch(`${API_URL}/generate/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedResult = {
        topic: topic,
        current_poem: '',
        last_review: '',
        metrics: null,
        history: [],
        timestamp: new Date().toLocaleString()
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);
            if (data.error) throw new Error(data.error);

            const update = data.update;
            const nodeName = Object.keys(update)[0];
            const state = update[nodeName];

            // Merge state updates
            if (state.current_poem) accumulatedResult.current_poem = state.current_poem;
            if (state.last_review) accumulatedResult.last_review = state.last_review;
            if (state.metrics) accumulatedResult.metrics = state.metrics;
            if (state.history) accumulatedResult.history = state.history;
            if (state.paste_url) accumulatedResult.paste_url = state.paste_url;

            setResult({ ...accumulatedResult });
            
            // Update status message based on nodes
            if (nodeName === 'generate') setStatus('Agent "Creator" is drafting...');
            if (nodeName === 'review') setStatus('Agent "Critic" is reviewing...');
            if (nodeName === 'publish') setStatus('Finalizing & Publishing...');
            
            // If we receive the archive signal, refresh the background archives
            if (data.status === 'ARCHIVED') {
              fetchArchives();
            }

          } catch (e) {
            console.error('Error parsing stream chunk:', e);
          }
        }
      }

      addToast('Poem process complete!');
    } catch (error) {
      console.error('Generation failed:', error);
      addToast('Critical Error: Agent network timeout.', 'error');
    } finally {
      setIsGenerating(false);
      setStatus('');
    }
  };

  const deletePoem = async (id, e) => {
    e.stopPropagation();
    try {
      await axios.delete(`${API_URL}/archives/${id}`);
      setArchives(archives.filter(p => p.id !== id));
      addToast('Removed from history.');
      if (result?.id === id) setResult(null);
    } catch (error) {
      addToast('Failed to delete poem.', 'error');
    }
  };

  // Prepare chart data
  const chartData = result?.metrics ? [
    { subject: 'Structure', A: result.metrics.structure, fullMark: 10 },
    { subject: 'Creativity', A: result.metrics.creativity, fullMark: 10 },
    { subject: 'Impact', A: result.metrics.impact, fullMark: 10 },
  ] : [];

  return (
    <div className="selection:bg-brutal-yellow selection:text-black min-h-screen font-medium overflow-x-hidden">
      
      {/* Notifications */}
      <AnimatePresence>
        {toasts.map(t => (
          <Toast key={t.id} {...t} onClose={() => setToasts(prev => prev.filter(x => x.id !== t.id))} />
        ))}
      </AnimatePresence>

      {/* Header */}
      <header className="brutal-header sticky top-0 z-40 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <motion.div 
              whileHover={{ rotate: 180 }}
              className="bg-brutal-yellow brutal-border p-2 brutal-shadow-sm text-black cursor-pointer"
            >
              <PenTool size={24} strokeWidth={3} />
            </motion.div>
            <h1 className="text-3xl font-black uppercase tracking-tighter">
              Muse<span className="text-brutal-pink">Bot</span>
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsDark(!isDark)}
              className="brutal-btn p-3 bg-[var(--card-bg)]"
            >
              {isDark ? <Sun size={20} strokeWidth={3} /> : <Moon size={20} strokeWidth={3} />}
            </button>
            <button 
              onClick={() => setIsArchivesOpen(true)}
              className="brutal-btn bg-brutal-cyan text-black px-6 py-3 flex items-center gap-2"
            >
              <History size={20} strokeWidth={3} />
              <span className="hidden sm:inline">Archives</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-16 lg:py-28">
        
        {/* Hero Section */}
        <div className="mb-24">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="inline-block bg-brutal-pink brutal-border px-4 py-1 mb-8 brutal-shadow-sm rotate-[-1deg]"
          >
            <span className="font-black uppercase text-sm tracking-widest text-white flex items-center gap-2">
              <Zap size={16} fill="white" />
              Next-Gen Agentic Engine
            </span>
          </motion.div>
          
          <h2 className="text-5xl sm:text-7xl md:text-8xl font-black uppercase leading-[1.3] md:leading-[1.1] tracking-[ -0.05em] mb-12 max-w-4xl">
            Create <span className="bg-brutal-yellow text-black px-6 py-2 brutal-border brutal-shadow inline-block lg:mx-2 my-2 -rotate-1">Poetry</span> <br />
            That Breathes.
          </h2>
          
          <p className="text-xl md:text-2xl font-bold max-w-2xl brutal-border-l pl-8 mb-16 opacity-90 leading-relaxed">
            Harness autonomous AI agents to generate, review, and perfect your lyrical concepts through recursive feedback loops.
          </p>

          <div className="flex flex-col md:flex-row gap-6 mb-4">
            <input 
              type="text" 
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && generatePoem()}
              placeholder="e.g. Neon dreams in a digital rainforest"
              className="brutal-input flex-1 px-8 py-5 text-xl font-black placeholder:text-gray-400"
            />
            <button 
              onClick={generatePoem}
              disabled={isGenerating || !topic.trim()}
              className="brutal-btn bg-brutal-yellow text-black px-12 py-5 text-2xl flex items-center justify-center gap-4 disabled:opacity-50 group"
            >
              {isGenerating ? <Loader2 className="animate-spin" size={28} strokeWidth={4} /> : <Sparkles className="group-hover:rotate-12 transition-transform" size={28} strokeWidth={4} />}
              {isGenerating ? 'Drafting...' : 'Ignite'}
            </button>
          </div>
          <div className="flex items-center gap-2 opacity-50 font-black uppercase text-xs tracking-widest">
            <Activity size={14} />
            <span>AI Orchestration: Standby</span>
          </div>
        </div>

        {/* Content Area */}
        <AnimatePresence mode="wait">
          {isGenerating && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="space-y-12"
            >
              {/* Live Status Badge */}
              <div className="flex justify-center">
                <div className="bg-brutal-cyan text-black brutal-border px-8 py-3 brutal-shadow-sm flex items-center gap-4 animate-pulse">
                  <Loader2 className="animate-spin" size={24} strokeWidth={4} />
                  <span className="text-xl font-black uppercase tracking-tight">{status}</span>
                </div>
              </div>

              {/* Progress History (The "Struggle" revealed real-time) */}
              {result?.history?.length > 0 && (
                <div className="space-y-8 opacity-70">
                  <div className="flex items-center gap-4">
                    <div className="h-[2px] flex-1 bg-black opacity-10"></div>
                    <h3 className="text-xl font-black uppercase tracking-tighter opacity-30">Previous Attempts</h3>
                    <div className="h-[2px] flex-1 bg-black opacity-10"></div>
                  </div>
                  
                  {result.history.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-6 grayscale">
                      <div className="brutal-card p-6 bg-white/50">
                        <span className="text-[10px] font-black uppercase bg-black text-white px-2 mb-2 inline-block">Draft #{idx + 1}</span>
                        <p className="text-sm font-bold italic line-clamp-3">"{item.poem}"</p>
                      </div>
                      <div className="brutal-card p-6 bg-red-50 border-red-500">
                        <span className="text-[10px] font-black uppercase bg-red-500 text-white px-2 mb-2 inline-block">Critic Verdict</span>
                        <p className="text-sm font-bold line-clamp-3">{item.review?.split('METRICS:')[0]}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Current Working Draft */}
              {result?.current_poem && (
                <div className="brutal-card border-l-[16px] border-l-brutal-cyan bg-white/40">
                  <div className="px-10 py-6 brutal-border-b flex items-center gap-4">
                    <Activity className="text-brutal-cyan animate-pulse" />
                    <span className="font-black uppercase tracking-widest text-sm">Agent Workspace: Live Drafting</span>
                  </div>
                  <div className="p-12 md:p-16">
                    <div className="whitespace-pre-wrap text-2xl md:text-3xl font-black leading-tight opacity-50 italic">
                      {result.current_poem}
                    </div>
                  </div>
                </div>
              )}

              {!result && (
                <div className="brutal-card p-16 text-center bg-brutal-cyan/5">
                  <div className="w-28 h-28 bg-brutal-cyan brutal-border mx-auto mb-10 brutal-shadow flex items-center justify-center -rotate-3">
                    <Loader2 className="animate-spin text-black" size={56} strokeWidth={5} />
                  </div>
                  <h3 className="text-4xl font-black uppercase mb-6 tracking-tighter">Initializing Neural Network</h3>
                  <p className="text-xl font-bold italic">Establishing connection with creative agents...</p>
                </div>
              )}
            </motion.div>
          )}

          {result && !isGenerating && (
            <div className="space-y-12">
              {/* Process History (The "Struggle") */}
              {result.history.length > 1 && (
                <div className="space-y-8">
                  <div className="flex items-center gap-4">
                    <div className="h-[4px] flex-1 bg-black opacity-10"></div>
                    <h3 className="text-2xl font-black uppercase tracking-tighter opacity-40">Agent Iteration Logs</h3>
                    <div className="h-[4px] flex-1 bg-black opacity-10"></div>
                  </div>
                  
                  {result.history.slice(0, -1).map((item, idx) => (
                    <motion.div 
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={idx} 
                      className="grid grid-cols-1 md:grid-cols-2 gap-6 opacity-60 grayscale hover:grayscale-0 transition-all duration-300"
                    >
                      <div className="brutal-card p-6 bg-white/50">
                        <span className="text-[10px] font-black uppercase bg-black text-white px-2 mb-2 inline-block">Draft #{idx + 1}</span>
                        <p className="text-sm font-bold italic line-clamp-4">"{item.poem}"</p>
                      </div>
                      <div className="brutal-card p-6 bg-red-50 border-red-500">
                        <span className="text-[10px] font-black uppercase bg-red-500 text-white px-2 mb-2 inline-block">Reviewer: REJECTED</span>
                        <p className="text-sm font-bold">{item.review.split('METRICS:')[0]}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              <motion.div 
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-10"
              >
                {/* Final Poem Display */}
                <div className="lg:col-span-8">
                  <div className="brutal-card border-l-[16px] border-l-brutal-yellow">
                    <div className="brutal-border-b px-10 py-8 bg-brutal-pink text-white flex justify-between items-center text-black">
                      <div>
                        <span className="text-xs font-black uppercase tracking-widest bg-white text-black px-2 mb-1 inline-block">Final Masterpiece</span>
                        <h3 className="text-3xl font-black uppercase tracking-tight text-white">{result.topic}</h3>
                      </div>
                      {result.paste_url && (
                        <a 
                          href={result.paste_url} 
                          target="_blank" 
                          rel="noreferrer"
                          className="brutal-btn bg-white text-black px-6 py-3 text-sm flex items-center gap-2"
                        >
                          <ExternalLink size={20} strokeWidth={3} />
                          Share
                        </a>
                      )}
                    </div>
                    <div className="p-12 md:p-16">
                      <div className="whitespace-pre-wrap text-3xl md:text-4xl font-black leading-tight mb-20 tracking-tight">
                        {result.current_poem}
                      </div>
                      
                      <div className="bg-brutal-cyan text-black brutal-border p-8 brutal-shadow-sm group hover:rotate-1 transition-transform">
                        <h4 className="font-black uppercase text-sm tracking-widest mb-4 flex items-center gap-2">
                          <CheckCircle2 size={18} strokeWidth={3} />
                          Final Reviewer Verdict
                        </h4>
                        <p className="font-bold text-lg italic leading-relaxed">
                          {result.last_review.split('METRICS:')[0]}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sidebar / Analytics */}
                <div className="lg:col-span-4 space-y-8">
                  {/* Radar Chart */}
                  {result.metrics && (
                    <div className="brutal-card p-6 bg-brutal-yellow/5">
                      <h4 className="text-xl font-black uppercase brutal-border-b pb-3 mb-6 flex items-center gap-2">
                        <Activity size={22} strokeWidth={3} />
                        Poem DNA
                      </h4>
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={chartData}>
                            <PolarGrid stroke="#000" strokeWidth={1} />
                            <PolarAngleAxis 
                              dataKey="subject" 
                              tick={{ fill: 'currentColor', fontWeight: 900, fontSize: 11 }} 
                            />
                            <PolarRadiusAxis domain={[0, 10]} axisLine={false} tick={false} />
                            <Radar
                              name="Metrics"
                              dataKey="A"
                              stroke="#FF00F5"
                              fill="#FF00F5"
                              fillOpacity={0.6}
                              strokeWidth={3}
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="grid grid-cols-3 gap-2 mt-4 text-black">
                        {chartData.map(d => (
                          <div key={d.subject} className="text-center p-2 brutal-border bg-white">
                            <span className="block text-[10px] font-black uppercase opacity-50">{d.subject}</span>
                            <span className="text-lg font-black">{d.A}/10</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="brutal-card p-8">
                    <h4 className="text-xl font-black uppercase brutal-border-b pb-3 mb-6 flex items-center gap-2">
                      <Trophy size={22} strokeWidth={3} />
                      Agent Status
                    </h4>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between font-black uppercase text-sm">
                        <span>Orchestrator</span>
                        <span className="text-brutal-cyan text-xs">V9.5.0</span>
                      </div>
                      <div className="brutal-border bg-brutal-yellow text-black p-4 brutal-shadow-sm flex items-center justify-between">
                         <span className="font-black uppercase text-sm">Verdict</span>
                         <span className="font-black uppercase text-xs bg-black text-white px-2 py-0.5">APPROVED</span>
                      </div>
                      <p className="text-xs font-bold opacity-50 uppercase tracking-widest">
                        Cycles complete: {result.history.length}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Archives Drawer */}
      <AnimatePresence>
        {isArchivesOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsArchivesOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-md z-[60]"
            />
            <motion.div 
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed right-0 top-0 h-full w-full max-w-lg bg-[var(--bg-color)] border-l-8 border-black z-[70] p-10 shadow-[-20px_0px_0px_0px_rgba(0,0,0,0.2)] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-12">
                <div className="flex items-center gap-4">
                  <div className="bg-brutal-cyan brutal-border p-2">
                    <History size={28} strokeWidth={3} />
                  </div>
                  <h2 className="text-4xl font-black uppercase tracking-tighter">Past Lore</h2>
                </div>
                <button onClick={() => setIsArchivesOpen(false)} className="brutal-btn p-3 bg-brutal-pink text-white hover:scale-110 transition-transform">
                  <X size={28} strokeWidth={4} />
                </button>
              </div>

              {archives.length === 0 ? (
                <div className="text-center py-32 opacity-20">
                  <FileText size={80} className="mx-auto mb-6" />
                  <p className="text-2xl font-black uppercase tracking-widest">Library Empty</p>
                </div>
              ) : (
                <div className="space-y-10">
                  {archives.map((item) => (
                    <motion.div 
                      key={item.id}
                      whileHover={{ x: -10 }}
                      onClick={() => { setResult(item); setIsArchivesOpen(false); }}
                      className="brutal-card p-8 cursor-pointer hover:bg-brutal-yellow/10 transition-all group relative border-l-[12px] border-l-brutal-cyan"
                    >
                      <button 
                        onClick={(e) => deletePoem(item.id, e)}
                        className="absolute -top-4 -right-4 bg-red-500 text-white brutal-border p-2 opacity-0 group-hover:opacity-100 transition-all hover:rotate-12"
                      >
                        <Trash2 size={20} strokeWidth={3} />
                      </button>
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-xs font-black uppercase tracking-widest opacity-40">{item.timestamp}</span>
                        <ChevronRight className="group-hover:translate-x-2 transition-transform" />
                      </div>
                      <h4 className="text-2xl font-black uppercase leading-none mb-3 tracking-tight">{item.topic}</h4>
                      <p className="font-bold text-sm line-clamp-3 italic opacity-60 leading-relaxed">
                        "{item.current_poem}"
                      </p>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <footer className="py-20 brutal-border-t text-center mt-32 bg-black text-white">
        <p className="text-2xl font-black uppercase tracking-tighter mb-2">MuseBot Engine v1.0</p>
        <p className="font-bold opacity-50 uppercase text-xs tracking-[0.3em]">Propelled by Agentic Excellence</p>
      </footer>
    </div>
  );
}

export default App;
