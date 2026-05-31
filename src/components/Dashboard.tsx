import React, { useState, useEffect } from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  CircleDollarSign,
  HeartPulse,
  Lightbulb,
  ArrowUpRight,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  Flame,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts';
import { FinancialInsight } from '../types';

interface DashboardProps {
  token: string;
  refreshToggle: boolean;
  onNavigate: (view: string) => void;
  showToast: (msg: string, type?: 'success' | 'warning' | 'info') => void;
}

const COLORS = ['#6366f1', '#10b981', '#f43f5e', '#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6', '#14b8a6', '#06b6d4', '#64748b'];

export default function Dashboard({ token, refreshToggle, onNavigate, showToast }: DashboardProps) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [newBudget, setNewBudget] = useState('');
  const [updatingBudget, setUpdatingBudget] = useState(false);

  // Financial transactions lists for graphs
  const [chartData, setChartData] = useState<any[]>([]);
  const [pieData, setPieData] = useState<any[]>([]);

  useEffect(() => {
    fetchStats();
  }, [token, refreshToggle]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      // 1. Fetch Summary Stats
      const resStats = await fetch('/api/financial-summary', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resStats.ok) {
        const data = await resStats.json();
        setStats(data);
        if (data.budgetLimit) {
          setNewBudget(data.budgetLimit.toString());
        }
      }

      // 2. Fetch raw expenses/incomes to process charts
      const resExp = await fetch('/api/expense', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const resInc = await fetch('/api/income', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (resExp.ok && resInc.ok) {
        const expenses = await resExp.json();
        const incomes = await resInc.json();

        // Process Category breakdown for Pie Chart
        const catMap: Record<string, number> = {};
        expenses.forEach((e: any) => {
          catMap[e.category] = (catMap[e.category] || 0) + e.amount;
        });

        const sortedPie = Object.keys(catMap).map((key) => ({
          name: key,
          value: catMap[key],
        }));
        setPieData(sortedPie);

        // Process Weekly Timeline chart
        const timelineMap: Record<string, { date: string; Income: number; Expense: number }> = {};
        
        // Inject last 7 days placeholder
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const s = d.toISOString().slice(0, 10);
          timelineMap[s] = { date: s.slice(5), Income: 0, Expense: 0 };
        }

        incomes.forEach((i: any) => {
          const day = i.date;
          if (timelineMap[day]) {
            timelineMap[day].Income += i.amount;
          } else {
            timelineMap[day] = { date: day.slice(5), Income: i.amount, Expense: 0 };
          }
        });

        expenses.forEach((e: any) => {
          const day = e.date;
          if (timelineMap[day]) {
            timelineMap[day].Expense += e.amount;
          } else {
            timelineMap[day] = { date: day.slice(5), Income: 0, Expense: e.amount };
          }
        });

        const sortedTimeline = Object.values(timelineMap).sort(
          (a: any, b: any) => new Date('2026-' + a.date).getTime() - new Date('2026-' + b.date).getTime()
        );
        setChartData(sortedTimeline);
      }
    } catch (err) {
      console.error('Failed to resolve dashboard states', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBudget || parseFloat(newBudget) <= 0) return;
    setUpdatingBudget(true);

    try {
      const res = await fetch('/api/auth/profile/user_prince', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ monthlyBudget: parseFloat(newBudget) }),
      });

      if (res.ok) {
        showToast(`Monthly budget revised to ₹${parseFloat(newBudget).toLocaleString('en-IN')}`, 'success');
        fetchStats();
      }
    } catch (err) {
      showToast('Error updating budget constraints', 'warning');
    } finally {
      setUpdatingBudget(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-3" id="dashboard-shimmer">
        <Sparkles size={32} className="text-indigo-600 animate-spin" />
        <span className="text-xs text-slate-500 font-semibold">Synchronizing financial telemetry...</span>
      </div>
    );
  }

  const { currentBalance, totalIncome, totalExpense, totalSavings, savingsRate, budgetLimit, healthScore, insights } = stats;

  return (
    <div className="space-y-8 animate-fadeIn" id="dashboard-stats-board">
      
      {/* 1. TOP MARQUEE INSIGHTS ALERT */}
      {insights && insights.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-150/50 rounded-2xl p-4 flex items-start gap-3 shadow-sm" id="insights-marquee">
          <Lightbulb className="text-indigo-600 shrink-0 mt-0.5 animate-bounce" size={20} />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-indigo-900">AI Automatic Insights Matrix</span>
              <span className="text-[9px] font-bold text-indigo-600 bg-indigo-100 px-1.5 py-0.5 rounded">NEW</span>
            </div>
            <p className="text-indigo-850 text-xs leading-relaxed mt-1">{insights[0].description}</p>
          </div>
        </div>
      )}

      {/* 2. STATS KPI CELLS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" id="kpi-scorecard">
        {/* Balance */}
        <div className="bg-white border border-slate-200/80 hover:border-indigo-150 p-6 rounded-2xl shadow-sm flex items-center justify-between transition duration-200 hover:shadow-md">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Available Balance</span>
            <h3 className="font-sans font-extrabold text-slate-900 text-xl tracking-tight">₹{currentBalance.toLocaleString('en-IN')}</h3>
            <p className="text-[11px] text-slate-500 font-medium">Income minus Expenses</p>
          </div>
          <div className="p-3.5 bg-slate-900 text-white rounded-xl shadow-sm">
            <Wallet size={18} />
          </div>
        </div>

        {/* Income */}
        <div className="bg-white border border-slate-200/80 hover:border-indigo-150 p-6 rounded-2xl shadow-sm flex items-center justify-between transition duration-200 hover:shadow-md">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Income</span>
            <h3 className="font-sans font-extrabold text-emerald-600 text-xl tracking-tight">₹{totalIncome.toLocaleString('en-IN')}</h3>
            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
              +{savingsRate.toFixed(0)}% saved
            </span>
          </div>
          <div className="p-3.5 bg-emerald-50 text-emerald-600 border border-emerald-100/50 rounded-xl shadow-sm">
            <TrendingUp size={18} />
          </div>
        </div>

        {/* Expenses */}
        <div className="bg-white border border-slate-200/80 hover:border-indigo-150 p-6 rounded-2xl shadow-sm flex items-center justify-between transition duration-200 hover:shadow-md">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Monthly Outlays</span>
            <h3 className="font-sans font-extrabold text-rose-600 text-xl tracking-tight">₹{totalExpense.toLocaleString('en-IN')}</h3>
            <p className="text-[11px] text-slate-500 font-medium">Of ₹{budgetLimit.toLocaleString('en-IN')} budget</p>
          </div>
          <div className="p-3.5 bg-rose-50 text-rose-600 border border-rose-100/50 rounded-xl shadow-sm">
            <TrendingDown size={18} />
          </div>
        </div>

        {/* Total Savings */}
        <div className="bg-white border border-slate-200/80 hover:border-indigo-150 p-6 rounded-2xl shadow-sm flex items-center justify-between transition duration-200 hover:shadow-md">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Savings Capital</span>
            <h3 className="font-sans font-extrabold text-indigo-600 text-xl tracking-tight">₹{totalSavings.toLocaleString('en-IN')}</h3>
            <p className="text-[11px] text-slate-500 font-medium">Committed in active targets</p>
          </div>
          <div className="p-3.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100/50 shadow-sm">
            <CircleDollarSign size={18} />
          </div>
        </div>
      </div>

      {/* 3. CHARTS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Timeline Spline chart */}
        <div className="lg:col-span-2 bg-white border border-slate-100 p-6 rounded-2xl shadow-sm space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-50">
            <div>
              <h3 className="font-sans font-semibold text-slate-900 text-sm tracking-tight text-left">Cashflow Velocity Spline</h3>
              <p className="text-[11px] text-slate-400 mt-0.5 text-left">Past weeks daily transaction velocity timeline</p>
            </div>
            <button
              onClick={() => onNavigate('Tracker')}
              className="text-xs text-indigo-600 hover:underline font-semibold flex items-center gap-0.5"
            >
              Analyze Row logs <ArrowUpRight size={13} />
            </button>
          </div>

          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorInc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip formatter={(value) => [`₹${value}`, '']} />
                <Area type="monotone" dataKey="Income" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorInc)" />
                <Area type="monotone" dataKey="Expense" stroke="#f43f5e" strokeWidth={3} fillOpacity={1} fill="url(#colorExp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category breakdown Pie chart */}
        <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm space-y-4 flex flex-col justify-between">
          <div className="pb-3 border-b border-slate-50">
            <h3 className="font-sans font-semibold text-slate-900 text-sm tracking-tight text-left">Expense Segmentation Matrix</h3>
            <p className="text-[11px] text-slate-400 mt-0.5 text-left">Outlay groupings representation</p>
          </div>

          <div className="h-44 relative flex items-center justify-center">
            {pieData.length === 0 ? (
              <span className="text-xs text-slate-400 font-semibold">No recorded expenditures.</span>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`₹${value}`, '']} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Pie Legends */}
          <div className="grid grid-cols-2 gap-2 text-[10px] pt-3 overflow-y-auto max-h-24">
            {pieData.slice(0, 6).map((item, idx) => (
              <div key={item.name} className="flex items-center gap-1.5 justify-start">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                ></span>
                <span className="text-slate-500 font-semibold truncate max-w-[70px]">{item.name}</span>
                <span className="font-mono font-bold text-slate-900 ml-auto">₹{item.value.toFixed(0)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. FINANCIAL HEALTH SCORE & BUDGET LOCK BAR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Dynamic score dashboard panel */}
        <div className="lg:col-span-2 bg-white border border-slate-205 p-6 rounded-2xl shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-6" id="health-breakdown">
          
          <div className="bg-indigo-600 p-5 rounded-2xl shadow-md text-white flex flex-col justify-between items-stretch text-center border-b sm:border-b-0 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-[9px] font-bold text-indigo-100 uppercase tracking-widest text-left">Health Score</span>
              <HeartPulse className="text-white/80 animate-pulse" size={18} />
            </div>
            
            <div className="py-2">
              <h2 className="font-sans font-black text-white text-4xl leading-none text-center">{healthScore.score}<span className="text-sm font-medium opacity-70">/100</span></h2>
            </div>

            <div className="space-y-2">
              <div className="w-full bg-white/20 h-1.5 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 bg-white"
                  style={{ width: `${healthScore.score}%` }}
                ></div>
              </div>
              <span className="text-[8px] font-extrabold uppercase tracking-wider bg-white/20 text-white rounded-lg py-1 px-2.5 block text-center">
                {healthScore.score >= 80 ? 'Outstanding' : healthScore.score >= 50 ? 'Stable Core' : 'Risk Warning'}
              </span>
            </div>
          </div>

          <div className="sm:col-span-2 space-y-4 text-left">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Critical Diagnosis</span>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-[10px] font-extrabold text-emerald-600 uppercase flex items-center gap-1">
                  <ShieldCheck size={12} /> Verified Strengths
                </span>
                <p className="text-slate-650 text-xs mt-1 leading-relaxed font-medium">{healthScore.strengths[0]}</p>
              </div>

              <div>
                <span className="text-[10px] font-extrabold text-amber-600 uppercase flex items-center gap-1">
                  <AlertTriangle size={12} /> Key Weaknesses
                </span>
                <p className="text-slate-650 text-xs mt-1 leading-relaxed font-medium">{healthScore.weaknesses[0]}</p>
              </div>

              <div>
                <span className="text-[10px] font-extrabold text-indigo-600 uppercase flex items-center gap-1">
                  <Flame size={12} /> Active Goal recommendation
                </span>
                <p className="text-slate-650 text-xs mt-1 leading-relaxed font-medium">{healthScore.recommendations[0]}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Change budget threshold limits */}
        <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm space-y-4 flex flex-col justify-between" id="threshold-control">
          <div>
            <h3 className="font-sans font-semibold text-slate-900 text-sm tracking-tight text-left">Outlays Alert Threshold</h3>
            <p className="text-[11px] text-slate-400 mt-0.5 text-left">Modify monthly alert budget threshold</p>
          </div>

          <div className="py-4 font-mono font-extrabold text-slate-900 text-2xl text-left">
            ₹{budgetLimit.toLocaleString('en-IN')}<span className="text-xs text-slate-400 font-sans font-semibold ml-1">Limit Set</span>
          </div>

          <form onSubmit={handleUpdateBudget} className="space-y-3">
            <div>
              <label className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider mb-2 text-left">Revise Budget threshold (₹)</label>
              <input
                type="number"
                placeholder="25000"
                value={newBudget}
                onChange={(e) => setNewBudget(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
              />
            </div>
            
            <button
              type="submit"
              disabled={updatingBudget}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold text-xs rounded-xl tracking-tight transition shadow-sm"
            >
              {updatingBudget ? 'Processing...' : 'Apply revised threshold'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
