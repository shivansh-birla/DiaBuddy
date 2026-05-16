import React, { useState, useEffect, useMemo } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import { format } from 'date-fns';
import { 
  Plus, 
  Activity, 
  History, 
  BrainCircuit, 
  LogOut, 
  AlertCircle, 
  ChevronRight,
  Loader2,
  Trash2,
  Wind,
  LayoutDashboard,
  FileText,
  Lightbulb,
  User as UserIcon,
  Search,
  Bell,
  Camera,
  Upload,
  Utensils,
  ChefHat,
  Info,
  Clock,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

type ReadingType = 'fasting' | 'post-meal' | 'hba1c';

interface Reading {
  id: string;
  value: number;
  type: ReadingType;
  timestamp: string;
  insulin?: number;
  notes?: string;
  mealTime?: string;
}

interface AIInsights {
  patterns: string[];
  alerts: string[];
  summary: string;
}

interface FoodAnalysisResult {
  itemName: string;
  gi: number;
  gl: number;
  netCarbs: number;
  fiber: number;
  protein: number;
  saturatedFat: number;
  sodium: number;
  insights: string[];
  indianContext: string;
}

const STORAGE_KEY = 'gluco-ai-readings';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'meals'>('dashboard');
  const [loading, setLoading] = useState(true);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [isLogging, setIsLogging] = useState(false);
  const [insights, setInsights] = useState<AIInsights | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Food Analysis State
  const [isAnalyzingFood, setIsAnalyzingFood] = useState(false);
  const [foodResult, setFoodResult] = useState<FoodAnalysisResult | null>(null);
  const [foodImage, setFoodImage] = useState<string | null>(null);

  // Form state
  const [value, setValue] = useState('');
  const [type, setType] = useState<ReadingType>('fasting');
  const [insulin, setInsulin] = useState('');
  const [notes, setNotes] = useState('');
  const [mealTime, setMealTime] = useState('lunch');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setReadings(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse saved readings', e);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!loading) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(readings));
    }
  }, [readings, loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!value) return;

    const newReading: Reading = {
      id: crypto.randomUUID(),
      value: parseFloat(value),
      type,
      timestamp: new Date().toISOString(),
      insulin: insulin ? parseFloat(insulin) : undefined,
      notes: notes || undefined,
      mealTime: type === 'post-meal' ? mealTime : undefined
    };

    setReadings(prev => [newReading, ...prev]);
    setIsLogging(false);
    resetForm();
  };

  const resetForm = () => {
    setValue('');
    setType('fasting');
    setInsulin('');
    setNotes('');
  };

  const analyzeTrends = async () => {
    if (readings.length === 0) return;
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/analyze-trends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ readings: readings.slice(0, 20) })
      });
      const data = await res.json();
      setInsights(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const deleteReading = (id: string) => {
    setReadings(prev => prev.filter(r => r.id !== id));
  };

  const chartData = useMemo(() => {
    return readings
      .filter(r => r.type !== 'hba1c')
      .slice(0, 30)
      .reverse()
      .map(r => ({
        time: format(new Date(r.timestamp), 'MMM d'),
        value: r.value,
        type: r.type
      }));
  }, [readings]);

  const averageGlucose = useMemo(() => {
    const valid = readings.filter(r => r.type !== 'hba1c');
    if (valid.length === 0) return 0;
    return Math.round(valid.reduce((acc, curr) => acc + curr.value, 0) / valid.length);
  }, [readings]);

  const currentHbA1c = readings.find(r => r.type === 'hba1c')?.value || '--';

  const handleFoodUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(',')[1];
      setFoodImage(reader.result as string);
      setIsAnalyzingFood(true);
      setFoodResult(null);

      try {
        const res = await fetch('/api/analyze-food', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64, mimeType: file.type })
        });
        const data = await res.json();
        setFoodResult(data);
      } catch (err) {
        console.error('Food analysis failed:', err);
      } finally {
        setIsAnalyzingFood(false);
      }
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return (
      <div className="h-screen w-full bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-slate-300" />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-sans text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold text-white">G</div>
            <span className="text-xl font-semibold tracking-tight">GlycoAI</span>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={cn(
              "w-full text-left p-3 rounded-lg flex items-center gap-3 font-medium transition-all",
              activeTab === 'dashboard' ? "bg-blue-600/20 text-blue-400" : "text-slate-400 hover:bg-slate-800"
            )}
          >
            <LayoutDashboard className="w-5 h-5" /> Dashboard
          </button>
          <button 
            onClick={() => setActiveTab('meals')}
            className={cn(
              "w-full text-left p-3 rounded-lg flex items-center gap-3 font-medium transition-all pointer-events-auto",
              activeTab === 'meals' ? "bg-blue-600/20 text-blue-400" : "text-slate-400 hover:bg-slate-800"
            )}
          >
            <Utensils className="w-5 h-5" /> Meal Analysis
          </button>
          <button className="w-full text-left p-3 hover:bg-slate-800 rounded-lg flex items-center gap-3 text-slate-400 transition-colors">
            <History className="w-5 h-5" /> History
          </button>
          <button className="w-full text-left p-3 hover:bg-slate-800 rounded-lg flex items-center gap-3 text-slate-400 transition-colors">
            <Lightbulb className="w-5 h-5" /> Health Tips
          </button>
        </nav>

        <div className="p-4 mt-auto border-t border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-slate-400">
              <UserIcon className="w-6 h-6" />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate">User Portal</p>
              <p className="text-xs text-slate-500">Local Session</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-y-auto p-8 space-y-6">
        {activeTab === 'dashboard' ? (
          <>
            <header className="flex justify-between items-start">
              <section>
                <div>
                  <h1 className="text-3xl font-bold text-slate-900 leading-tight">Blood Glucose Analysis</h1>
                  <p className="text-slate-500">Personalized tracking & AI-driven pattern detection</p>
                </div>
              </section>
              <div className="flex items-center gap-4">
                <button className="p-2 text-slate-400 hover:text-slate-600 transition-colors">
                  <Bell className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => setIsLogging(true)}
                  className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-semibold shadow-sm hover:bg-blue-700 transition-all flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" /> Log New Reading
                </button>
              </div>
            </header>

            {/* Stats Grid */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Est. HbA1c (Current)</p>
                <h3 className="text-3xl font-bold mt-2 text-slate-900">{currentHbA1c}{currentHbA1c !== '--' ? '%' : ''}</h3>
                <p className="text-[11px] text-slate-500 font-medium mt-1">Based on latest lab entry</p>
              </div>
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Average Glucose</p>
                <h3 className="text-3xl font-bold mt-2 text-slate-900">
                  {averageGlucose || '--'} <span className="text-lg font-normal text-slate-400">mg/dL</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">Based on {readings.length} readings</p>
              </div>
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm transition-all hover:shadow-md">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Latest State</p>
                <div className="flex items-baseline gap-2 mt-2">
                  <h3 className="text-3xl font-bold text-slate-900">{readings[0]?.value || '--'}</h3>
                  <span className="text-sm text-slate-400">mg/dL</span>
                </div>
                {readings[0] && (
                  <div className="flex items-center gap-1 mt-1 text-blue-600 text-[11px] font-semibold uppercase">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                    {readings[0].type}
                  </div>
                )}
              </div>
            </section>

            <section className="grid grid-cols-1 xl:grid-cols-5 gap-6">
              {/* Main Activity / History Column */}
              <div className="xl:col-span-3 space-y-6">
                {/* Chart */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6">
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="font-bold text-slate-800">Glucose Trends</h2>
                    <div className="text-xs text-slate-400 font-medium">Last 30 Readings</div>
                  </div>
                  <div className="h-[240px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis 
                          dataKey="time" 
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fill: '#94a3b8' }}
                          dy={10}
                        />
                        <YAxis 
                          domain={['auto', 'auto']}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fill: '#94a3b8' }}
                          width={30}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            borderRadius: '12px', 
                            border: 'none', 
                            boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                            padding: '12px',
                            fontSize: '12px'
                          }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="value" 
                          stroke="#2563eb" 
                          strokeWidth={3} 
                          dot={{ r: 4, fill: '#2563eb', strokeWidth: 0 }}
                          activeDot={{ r: 6, fill: '#2563eb' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Table */}
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                    <h2 className="font-bold text-slate-800">Recent Log Activity</h2>
                    <span className="text-xs text-blue-600 font-semibold cursor-pointer hover:underline uppercase tracking-tight">View All History</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="text-[10px] font-bold text-slate-500 bg-slate-50 uppercase tracking-wider">
                        <tr className="border-b border-slate-100">
                          <th className="px-6 py-3">Time</th>
                          <th className="px-6 py-3">Reading Type</th>
                          <th className="px-6 py-3 text-right">Glucose</th>
                          <th className="px-6 py-3 text-right">Insulin</th>
                          <th className="px-6 py-3"></th>
                        </tr>
                      </thead>
                      <tbody className="text-sm text-slate-700">
                        {readings.slice(0, 10).map((r) => (
                          <tr key={r.id} className="border-b border-slate-50 hover:bg-slate-50/30 transition-colors">
                            <td className="px-6 py-4 font-medium whitespace-nowrap text-slate-600">
                              {format(new Date(r.timestamp), 'MMM d, h:mm a')}
                            </td>
                            <td className="px-6 py-4">
                              <span className={cn(
                                "px-2 py-1 rounded-md text-[11px] font-semibold uppercase tracking-tight",
                                r.type === 'fasting' ? "bg-blue-50 text-blue-600" :
                                r.type === 'post-meal' ? "bg-indigo-50 text-indigo-600" :
                                "bg-slate-100 text-slate-600"
                              )}>
                                {r.type} {r.mealTime && `(${r.mealTime})`}
                              </span>
                            </td>
                            <td className={cn(
                              "px-6 py-4 text-right font-bold",
                              r.value > 160 ? "text-amber-600" : 
                              r.value < 70 ? "text-red-500" : "text-slate-900"
                            )}>
                              {r.value}
                            </td>
                            <td className="px-6 py-4 text-right">
                              {r.insulin ? `${r.insulin}u` : '—'}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <button 
                                onClick={() => deleteReading(r.id)}
                                className="p-1.5 text-slate-300 hover:text-red-500 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {readings.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                              No readings logged yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* AI Insights Columns */}
              <div className="xl:col-span-2 space-y-6 flex flex-col">
                {/* Analyze Button Card if no insights */}
                {!insights && (
                  <div className="bg-slate-900 p-8 rounded-xl shadow-lg border border-slate-800 text-center flex flex-col items-center justify-center space-y-4 h-full min-h-[300px]">
                    <div className="w-16 h-16 bg-blue-600/30 rounded-full flex items-center justify-center mb-2">
                      <BrainCircuit className="w-8 h-8 text-blue-400" />
                    </div>
                    <h3 className="text-white font-bold text-lg">AI Pattern Detection</h3>
                    <p className="text-slate-400 text-sm max-w-[240px]">
                      Power your data with Gemini AI to identify hidden health patterns.
                    </p>
                    <button 
                      onClick={analyzeTrends}
                      disabled={isAnalyzing || readings.length === 0}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition-all shadow-lg shadow-blue-900/40 disabled:opacity-50"
                    >
                      {isAnalyzing ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" /> Analyzing...
                        </span>
                      ) : 'Run Analysis'}
                    </button>
                  </div>
                )}

                {insights && (
                  <>
                    {/* Patterns */}
                    <div className="bg-blue-50 p-6 rounded-xl border border-blue-100 shadow-sm flex-1">
                      <div className="flex items-center gap-2 mb-6">
                        <div className="p-1.5 bg-blue-500 rounded-md text-white">
                          <LayoutDashboard className="w-4 h-4" />
                        </div>
                        <h2 className="font-bold text-blue-900 uppercase text-[10px] tracking-widest">Level 1: Pattern Detection</h2>
                      </div>
                      <div className="space-y-4">
                        {insights.patterns.map((p, i) => (
                          <motion.div 
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                            key={i} 
                            className="bg-white/80 p-4 rounded-lg border border-blue-200 shadow-sm"
                          >
                            <p className="text-xs text-blue-800 leading-relaxed font-medium italic">"{p}"</p>
                          </motion.div>
                        ))}
                      </div>
                    </div>

                    {/* Trend Alerts */}
                    <div className="bg-slate-900 p-6 rounded-xl shadow-lg border border-slate-800 flex-1">
                      <div className="flex items-center gap-2 mb-6">
                        <div className="p-1.5 bg-amber-500 rounded-md text-slate-900">
                          <AlertCircle className="w-4 h-4" />
                        </div>
                        <h2 className="font-bold uppercase text-[10px] tracking-widest text-slate-200">Level 2: Trend Alerts</h2>
                      </div>
                      <div className="space-y-4">
                        {insights.alerts.map((a, i) => (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.1 }}
                            key={i} 
                            className="flex gap-4 p-3 rounded-lg bg-slate-800/50"
                          >
                            <div className="w-1 bg-amber-500 rounded-full shrink-0 h-auto" />
                            <div>
                              <p className="text-[11px] text-slate-300 leading-relaxed">{a}</p>
                            </div>
                          </motion.div>
                        ))}
                        <div className="pt-4 border-t border-slate-800 mt-4">
                          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">AI Executive Summary</p>
                          <p className="text-xs text-slate-400 italic">"{insights.summary}"</p>
                        </div>
                        <button 
                          onClick={analyzeTrends}
                          className="w-full mt-4 text-[10px] uppercase font-bold text-blue-400 hover:text-blue-300 transition-colors tracking-widest py-2"
                        >
                          {isAnalyzing ? 'Refreshing...' : 'Refresh AI View'}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </section>
          </>
        ) : (
          <section className="space-y-6 max-w-5xl mx-auto w-full">
            <header>
              <h1 className="text-3xl font-bold text-slate-900 leading-tight">Meal AI Analysis</h1>
              <p className="text-slate-500 mt-1">Snapshot your meal for an instant diabetic-friendly breakdown.</p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Photo Area */}
              <div className="space-y-6">
                <div 
                  className={cn(
                    "aspect-square rounded-3xl border-2 border-dashed border-slate-200 bg-white flex flex-col items-center justify-center p-8 text-center transition-all overflow-hidden relative group",
                    foodImage && "border-solid border-slate-100"
                  )}
                >
                  {foodImage ? (
                    <>
                      <img src={foodImage} className="absolute inset-0 w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                         <label className="bg-white/20 backdrop-blur-md text-white p-4 rounded-full cursor-pointer hover:bg-white/30 transition-all">
                           <Upload className="w-6 h-6" />
                           <input type="file" className="hidden" accept="image/*" onChange={handleFoodUpload} />
                         </label>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-4">
                      <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                        <Camera className="w-10 h-10 text-slate-300" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">Upload Food Photo</p>
                        <p className="text-sm text-slate-400 mt-1">Capture your plate to see the glucose impact.</p>
                      </div>
                      <label className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3 rounded-xl cursor-pointer transition-all shadow-lg shadow-blue-100">
                        Select Photo
                        <input type="file" className="hidden" accept="image/*" onChange={handleFoodUpload} />
                      </label>
                    </div>
                  )}
                  
                  {isAnalyzingFood && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center space-y-4">
                      <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                      <div className="text-center">
                        <p className="font-bold text-slate-900">Gemini AI is analyzing...</p>
                        <p className="text-xs text-slate-400 uppercase tracking-widest mt-1">Estimating GI, GL & Indian Nuances</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-blue-50/50 rounded-2xl p-6 border border-blue-100">
                  <div className="flex items-center gap-3 mb-2">
                    <Info className="w-5 h-5 text-blue-600" />
                    <h4 className="font-bold text-blue-900 text-sm">How it works</h4>
                  </div>
                  <p className="text-xs text-blue-800 leading-relaxed">
                    Our AI identifies components like white rice vs steamed idli, estimates portions in "katoris", and calculates net carbs to predict glucose spikes. 
                    <span className="font-bold block mt-2">Specialized for Indian Cuisine.</span>
                  </p>
                </div>
              </div>

              {/* Analysis Results Area */}
              <div className="space-y-6">
                {!foodResult && !isAnalyzingFood ? (
                  <div className="h-full bg-slate-50 rounded-3xl border border-slate-100 flex flex-col items-center justify-center p-12 text-center opacity-50 grayscale">
                    <ChefHat className="w-16 h-16 text-slate-300 mb-4" />
                    <p className="text-slate-400 font-medium">Capture a meal to see<br />detailed nutritional insights here.</p>
                  </div>
                ) : foodResult ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-6"
                  >
                    {/* GI/GL/NetCarbs Header */}
                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Glycemic Index</p>
                        <div className="flex items-baseline gap-1.5 mt-1">
                          <span className={cn(
                            "text-2xl font-bold",
                            foodResult.gi > 70 ? "text-red-500" : foodResult.gi > 55 ? "text-amber-500" : "text-green-500"
                          )}>{foodResult.gi}</span>
                          <span className="text-[10px] text-slate-400 font-medium">{foodResult.gi > 70 ? 'High' : foodResult.gi > 55 ? 'Mid' : 'Low'}</span>
                        </div>
                      </div>
                      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Glycemic Load</p>
                        <h3 className="text-2xl font-bold mt-1 text-slate-900">{foodResult.gl}</h3>
                      </div>
                      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Net Carbs</p>
                        <div className="flex items-baseline gap-1 mt-1">
                           <span className="text-2xl font-bold text-slate-900">{foodResult.netCarbs}</span>
                           <span className="text-[10px] text-slate-400 font-medium">g</span>
                        </div>
                      </div>
                    </div>

                    {/* Meal Detail */}
                    <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                      <div>
                        <h2 className="text-2xl font-bold text-slate-900 uppercase tracking-tight">{foodResult.itemName}</h2>
                        <div className="flex items-center gap-4 mt-2">
                           <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                             <Clock className="w-3.5 h-3.5" /> Predicted spike: 45m
                           </div>
                           <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                             <ChefHat className="w-3.5 h-3.5" /> High Protein
                           </div>
                        </div>
                      </div>

                      {/* Nutrition Grid */}
                      <div className="grid grid-cols-2 gap-y-6 gap-x-8 py-6 border-y border-slate-50">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-slate-500 font-medium">Fiber</span>
                          <span className="text-sm font-bold text-slate-900">{foodResult.fiber}g</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-slate-500 font-medium">Protein</span>
                          <span className="text-sm font-bold text-slate-900">{foodResult.protein}g</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-slate-500 font-medium">Sat. Fat</span>
                          <span className="text-sm font-bold text-slate-900">{foodResult.saturatedFat}g</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-slate-500 font-medium">Sodium</span>
                          <span className="text-sm font-bold text-slate-900">{foodResult.sodium}mg</span>
                        </div>
                      </div>

                      {/* India specific Context */}
                      <div className="bg-orange-50/50 p-5 rounded-2xl border border-orange-100">
                        <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                          <Utensils className="w-3 h-3" /> India-Specific Nuance
                        </p>
                        <p className="text-xs text-orange-900 leading-relaxed italic font-serif">
                          "{foodResult.indianContext}"
                        </p>
                      </div>

                      {/* AI Actionable Insights */}
                      <div className="space-y-3">
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">AI Recommendations</p>
                         {foodResult.insights.map((insight, idx) => (
                           <div key={idx} className="flex gap-4 p-3 rounded-xl bg-slate-50 items-start">
                             <div className="bg-blue-100 p-1 rounded-md shrink-0">
                               <ArrowRight className="w-3 h-3 text-blue-600" />
                             </div>
                             <p className="text-[11px] text-slate-600 leading-tight font-medium">{insight}</p>
                           </div>
                         ))}
                      </div>
                    </div>
                  </motion.div>
                ) : null}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Log Modal Overlay */}
      <AnimatePresence>
        {isLogging && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsLogging(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl p-8"
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">Log Reading</h2>
                  <p className="text-sm text-slate-500">Record your current glucose level</p>
                </div>
                <button onClick={() => setIsLogging(false)} className="p-2 text-slate-300 hover:text-slate-600 transition-colors">
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex bg-slate-100 p-1 rounded-xl">
                  {(['fasting', 'post-meal', 'hba1c'] as ReadingType[]).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={cn(
                        "flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all",
                        type === t 
                          ? "bg-white text-slate-900 shadow-sm" 
                          : "text-slate-400 hover:text-slate-600"
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block ml-1">
                    Reading {type === 'hba1c' ? '(%)' : '(mg/dL)'}
                  </label>
                  <div className="relative">
                    <input 
                      autoFocus
                      required
                      type="number" 
                      step="0.1"
                      placeholder="0.0"
                      value={value}
                      onChange={e => setValue(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-2xl font-bold focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all outline-none"
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                       {type === 'hba1c' ? '%' : 'mg/dL'}
                    </div>
                  </div>
                </div>

                {type === 'post-meal' && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block ml-1">Meal Context</label>
                    <div className="grid grid-cols-3 gap-2">
                      {['Breakfast', 'Lunch', 'Dinner'].map(m => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMealTime(m.toLowerCase())}
                          className={cn(
                            "py-2 rounded-lg text-xs font-semibold border transition-all",
                            mealTime === m.toLowerCase()
                              ? "bg-slate-900 border-slate-900 text-white" 
                              : "bg-white border-slate-200 text-slate-500 hover:border-slate-300"
                          )}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block ml-1">Insulin (Optional)</label>
                    <input 
                      type="number" 
                      placeholder="0u"
                      value={insulin}
                      onChange={e => setInsulin(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-lg focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all outline-none"
                    />
                  </div>
                   <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block ml-1">Note (Optional)</label>
                    <input 
                      type="text" 
                      placeholder="..."
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-lg focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button 
                    type="submit"
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white rounded-xl py-4 font-bold uppercase tracking-widest shadow-xl transition-all"
                  >
                    Save Log
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
