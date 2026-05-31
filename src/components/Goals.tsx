import React, { useState, useEffect } from 'react';
import { Target, TrendingUp, Sparkles, Plus, AlertCircle, Trash2, Calendar } from 'lucide-react';
import { SavingsGoal } from '../types';

interface GoalsProps {
  token: string;
  onRefreshStats: () => void;
  showToast: (msg: string, type?: 'success' | 'warning' | 'info') => void;
}

export default function Goals({ token, onRefreshStats, showToast }: GoalsProps) {
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  
  // Create Goal
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [category, setCategory] = useState('Laptop');
  const [date, setDate] = useState(new Date(new Date().setMonth(new Date().getMonth() + 6)).toISOString().slice(0, 10)); // 6 months from now default

  // Fund Goal
  const [fundGoalId, setFundGoalId] = useState<string | null>(null);
  const [fundAmount, setFundAmount] = useState('');

  useEffect(() => {
    fetchGoals();
  }, [token]);

  const fetchGoals = async () => {
    try {
      const res = await fetch('/api/goals', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setGoals(data);
      }
    } catch (err) {
      console.error('Error fetching goals', err);
    }
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalName || !targetAmount || parseFloat(targetAmount) <= 0) {
      showToast('Please specify goal title and target amount', 'warning');
      return;
    }

    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: goalName,
          targetAmount: parseFloat(targetAmount),
          currentAmount: parseFloat(currentAmount || '0'),
          category,
          date,
        }),
      });

      if (res.ok) {
        setGoalName('');
        setTargetAmount('');
        setCurrentAmount('');
        showToast(`Savings target '${goalName}' configured successfully!`, 'success');
        fetchGoals();
        onRefreshStats();
      }
    } catch (err) {
      showToast('Failed to save savings goal', 'warning');
    }
  };

  const handleDeleteGoal = async (id: string) => {
    if (!confirm('Are you sure you want to retire this savings target?')) return;
    try {
      const res = await fetch(`/api/goals/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        showToast('Savings goal deleted', 'success');
        fetchGoals();
        onRefreshStats();
      }
    } catch (err) {
      showToast('Action failed', 'warning');
    }
  };

  const handleFundGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fundGoalId || !fundAmount || parseFloat(fundAmount) <= 0) return;

    const goalToFund = goals.find(g => g.id === fundGoalId);
    if (!goalToFund) return;

    const newCurrent = goalToFund.currentAmount + parseFloat(fundAmount);

    try {
      const res = await fetch(`/api/goals/${fundGoalId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentAmount: newCurrent,
        }),
      });

      if (res.ok) {
        showToast(`Deposited ₹${parseFloat(fundAmount).toLocaleString('en-IN')} to '${goalToFund.name}' fund!`, 'success');
        setFundGoalId(null);
        setFundAmount('');
        fetchGoals();
        onRefreshStats();
      }
    } catch (err) {
      showToast('Failed to fund target', 'warning');
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn" id="goals-module">
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* 1. KEY ACTIVE SATELLITE STATS BAR */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="font-sans font-bold text-slate-900 text-lg">Goal Tracking Canvas</h2>
              <p className="text-slate-500 text-xs">Analyze forecasts, completion dates, and set targets</p>
            </div>
          </div>

          {goals.length === 0 ? (
            <div className="p-12 text-center bg-white border border-slate-100 rounded-2xl text-slate-400 text-xs shadow-sm">
              <Target className="mx-auto text-slate-300 mb-2" size={32} />
              No savings targets declared yet. Formulate a goal on the side!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {goals.map((g) => {
                const progress = g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0;
                const roundedProgress = Math.min(100, progress);
                const isFundTriggered = fundGoalId === g.id;

                return (
                  <div
                    key={g.id}
                    className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm space-y-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                            {g.category}
                          </span>
                          <h3 className="font-sans font-bold text-slate-900 mt-2 text-sm">{g.name}</h3>
                        </div>
                        <button
                          onClick={() => handleDeleteGoal(g.id)}
                          className="text-slate-400 hover:text-red-500 p-1"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      <div className="mt-4 flex justify-between text-xs">
                        <span className="text-slate-500 font-medium">Fund Progress</span>
                        <span className="font-bold text-slate-900">{progress.toFixed(0)}%</span>
                      </div>

                      {/* Bar indicator */}
                      <div className="w-full bg-slate-100 h-2.5 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500"
                          style={{ width: `${roundedProgress}%` }}
                        ></div>
                      </div>

                      <div className="mt-3 flex justify-between text-[11px] font-mono whitespace-nowrap">
                        <span className="text-slate-500 font-semibold">₹{g.currentAmount.toLocaleString('en-IN')} saved</span>
                        <span className="text-slate-500 font-semibold">Target: ₹{g.targetAmount.toLocaleString('en-IN')}</span>
                      </div>

                      <div className="mt-3.5 p-3 bg-slate-50 text-[10px] text-slate-600 leading-relaxed rounded-xl flex items-start gap-1.5 border border-slate-100">
                        <Sparkles className="text-yellow-600 shrink-0 mt-0.5" size={12} />
                        <span className="font-medium">
                          <span className="font-bold text-slate-900">AI Advice:</span> {g.suggestion || 'Continue consistent contribution.'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-50">
                      {isFundTriggered ? (
                        <form onSubmit={handleFundGoal} className="flex gap-2 animate-fadeIn">
                          <input
                            type="number"
                            placeholder="Amount ₹"
                            value={fundAmount}
                            onChange={(e) => setFundAmount(e.target.value)}
                            className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                            required
                          />
                          <button
                            type="submit"
                            className="bg-indigo-650 hover:bg-slate-900 px-3 py-1.5 text-[10px] font-bold text-white rounded-lg"
                          >
                            Add
                          </button>
                          <button
                            type="button"
                            onClick={() => setFundGoalId(null)}
                            className="bg-slate-200 hover:bg-slate-300 px-3 py-1.5 text-[10px] text-slate-700 rounded-lg"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="text-slate-400 font-semibold flex items-center gap-1">
                            <Calendar size={12} /> Target Date: {g.date}
                          </span>
                          <button
                            type="button"
                            onClick={() => setFundGoalId(g.id)}
                            className="text-indigo-600 hover:text-indigo-700 font-semibold uppercase tracking-wider"
                          >
                            Allocate Funds
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. SPECIFY NEW TARGET GOALS FORM */}
        <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm space-y-4 h-fit" id="goal-formulate">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-50">
            <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600">
              <Target size={18} />
            </div>
            <h3 className="font-sans font-semibold text-slate-900 text-sm tracking-tight">Formulate Savings Goal</h3>
          </div>

          <form onSubmit={handleCreateGoal} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Goal Title / Milestone Name</label>
              <input
                type="text"
                required
                placeholder="e.g. MacBook Pro, Vacation"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                >
                  <option value="Laptop">Laptop / Tech</option>
                  <option value="Bike">Bike / Vehicle</option>
                  <option value="Vacation">Vacation</option>
                  <option value="College">College Fees</option>
                  <option value="Savings">Emergency Fund</option>
                  <option value="Others">Others</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Deadline Date</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Target Goal (₹)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 50000"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Starter Capital (₹)</label>
                <input
                  type="number"
                  placeholder="e.g. 10000"
                  value={currentAmount}
                  onChange={(e) => setCurrentAmount(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl tracking-tight transition shadow-sm flex items-center justify-center gap-1.5"
            >
              <Target size={14} /> Commit Milestone Plan
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
