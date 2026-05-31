import React, { useState, useEffect } from 'react';
import { Calendar, Receipt, Plus, CheckCircle, Bell, Trash2, ShieldAlert } from 'lucide-react';
import { Bill } from '../types';

interface BillsProps {
  token: string;
  onRefreshStats: () => void;
  showToast: (msg: string, type?: 'success' | 'warning' | 'info') => void;
}

export default function Bills({ token, onRefreshStats, showToast }: BillsProps) {
  const [bills, setBills] = useState<Bill[]>([]);

  // Create Bill
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [recurring, setRecurring] = useState(true);
  const [reminderPreference, setReminderPreference] = useState<'same-day' | '1-day-before' | '2-days-before'>('2-days-before');

  useEffect(() => {
    fetchBills();
  }, [token]);

  const fetchBills = async () => {
    try {
      const res = await fetch('/api/bills', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setBills(data);
      }
    } catch (err) {
      console.error('Error fetching bills', err);
    }
  };

  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amount || !dueDate) {
      showToast('Please specify bill title, amount, and due date', 'warning');
      return;
    }

    try {
      const res = await fetch('/api/bills', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          amount: parseFloat(amount),
          dueDate,
          recurring,
          reminderPreference,
        }),
      });

      if (res.ok) {
        setName('');
        setAmount('');
        setDueDate('');
        showToast(`Utility subscription '${name}' added!`, 'success');
        fetchBills();
        onRefreshStats();
      }
    } catch (err) {
      showToast('Failed to save bill', 'warning');
    }
  };

  const handlePayBill = async (id: string, date: string) => {
    try {
      const res = await fetch(`/api/bills/${id}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ paymentDate: date }),
      });

      if (res.ok) {
        showToast('Bill paid successfully! This payment is automatically logged in your Expense Tracker.', 'success');
        fetchBills();
        onRefreshStats();
      }
    } catch (err) {
      showToast('Failed to record payment', 'warning');
    }
  };

  const handleDeleteBill = async (id: string) => {
    if (!confirm('Are you sure you want to stop tracking this bill?')) return;
    try {
      const res = await fetch(`/api/bills/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        showToast('Bill and recurring rules detached', 'success');
        fetchBills();
        onRefreshStats();
      }
    } catch (err) {
      showToast('Action failed', 'warning');
    }
  };

  // Divide into Overdue, Due and Paid segments
  const todayStr = new Date().toISOString().slice(0, 10);
  const currentMonthStr = todayStr.slice(0, 7); // '2026-05'

  const getBillStatus = (bill: Bill) => {
    const isPaidThisMonth = bill.paidHistory.some(d => d.startsWith(currentMonthStr) || d === bill.dueDate);
    if (isPaidThisMonth) return 'paid';
    
    const dueTime = new Date(bill.dueDate).getTime();
    const todayTime = new Date(todayStr).getTime();
    if (dueTime < todayTime) return 'overdue';
    return 'upcoming';
  };

  return (
    <div className="space-y-8 animate-fadeIn" id="bills-ledger-module">
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* 1. SEPARATE BILLS FEED BOX */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="flex gap-4 items-center">
            <Receipt className="text-slate-900" size={20} />
            <div>
              <h2 className="font-sans font-bold text-slate-900 text-lg">Subscriptions & Utility Ledger</h2>
              <p className="text-slate-500 text-xs">Authorize, schedule, and mark paid monthly bills</p>
            </div>
          </div>

          <div className="space-y-4">
            {bills.length === 0 ? (
              <div className="p-12 text-center bg-white border border-slate-100 rounded-2xl text-slate-400 text-xs shadow-sm">
                <Receipt className="mx-auto text-slate-300 mb-2" size={32} />
                No recurring bills are tracked right now.
              </div>
            ) : (
              bills.map((b) => {
                const status = getBillStatus(b);
                
                return (
                  <div
                    key={b.id}
                    className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition hover:border-slate-250"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className={`p-3 rounded-xl shrink-0 ${
                        status === 'paid' ? 'bg-emerald-50 text-emerald-600' :
                        status === 'overdue' ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'
                      }`}>
                        {status === 'overdue' ? <ShieldAlert size={19} /> : <Receipt size={19} />}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-sans font-bold text-slate-900 text-sm">{b.name}</h3>
                          <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                            status === 'paid' ? 'bg-emerald-100/70 text-emerald-700' :
                            status === 'overdue' ? 'bg-red-100/70 text-red-700 font-bold animate-pulse' : 'bg-amber-100/70 text-amber-700'
                          }`}>
                            {status}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center mt-1.5 text-xs text-slate-500 gap-x-4 gap-y-1">
                          <span className="font-mono font-semibold text-slate-900">₹{b.amount.toLocaleString('en-IN')}</span>
                          <span className="flex items-center gap-1 font-mono">
                            <Calendar size={13} /> Due: {b.dueDate}
                          </span>
                          <span className="flex items-center gap-1">
                            <Bell size={13} /> Remind {b.reminderPreference.replace('-', ' ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-50 self-stretch sm:self-center">
                      {status !== 'paid' ? (
                        <button
                          type="button"
                          onClick={() => handlePayBill(b.id, todayStr)}
                          className={`flex-1 sm:flex-none text-center px-4 py-2 text-xs font-semibold rounded-xl text-white shadow-sm transition ${
                            status === 'overdue' ? 'bg-red-600 hover:bg-red-500' : 'bg-slate-900 hover:bg-slate-800'
                          }`}
                        >
                          Settle & Auto-Log
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg flex items-center gap-1">
                          <CheckCircle size={12} /> Settled
                        </span>
                      )}
                      
                      <button
                        onClick={() => handleDeleteBill(b.id)}
                        className="p-2 text-slate-400 hover:text-red-500 rounded-lg whitespace-nowrap"
                        title="Delete bill"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 2. SPECIFY NEW TRACKED BILL FORM */}
        <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm space-y-4 h-fit" id="bill-formulate">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-50">
            <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600">
              <Calendar size={18} />
            </div>
            <h3 className="font-sans font-semibold text-slate-900 text-sm tracking-tight">Add Direct Subscription</h3>
          </div>

          <form onSubmit={handleCreateBill} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Subscription Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Netflix, Airtel Broadband"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Billing Amount (₹)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 499"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Next Due Date</label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Reminder Mode</label>
                <select
                  value={reminderPreference}
                  onChange={(e: any) => setReminderPreference(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                >
                  <option value="same-day">On due date</option>
                  <option value="1-day-before">1 day before due</option>
                  <option value="2-days-before">2 days before due</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="recurring-check"
                  checked={recurring}
                  onChange={() => setRecurring(!recurring)}
                  className="rounded border-slate-350 focus:ring-slate-500"
                />
                <label htmlFor="recurring-check" className="text-xs font-semibold text-slate-700">Recurring Monthly</label>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl tracking-tight transition shadow-sm flex items-center justify-center gap-1.5"
            >
              <Plus size={14} /> Commit Subscription Plan
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
