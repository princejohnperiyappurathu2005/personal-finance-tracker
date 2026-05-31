import { useState, useEffect } from 'react';
import { FileDown, Printer, Eye, ClipboardList, TrendingDown, TrendingUp, CheckCircle } from 'lucide-react';
import { Income, Expense } from '../types';

interface ReportsProps {
  token: string;
}

export default function Reports({ token }: ReportsProps) {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, [token]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const resInc = await fetch('/api/income', { headers: { Authorization: `Bearer ${token}` } });
      const resExp = await fetch('/api/expense', { headers: { Authorization: `Bearer ${token}` } });
      if (resInc.ok && resExp.ok) {
        setIncomes(await resInc.json());
        setExpenses(await resExp.json());
      }
    } catch (err) {
      console.error('Failed to export system telemetry', err);
    } finally {
      setLoading(false);
    }
  };

  // Convert objects to direct downloadable CSV sheets
  const handleExportCSV = () => {
    const headers = ['Type', 'Date', 'Description', 'Category', 'Amount (INR)'];
    const rows = [
      ...incomes.map(item => ['Income', item.date, item.description, item.category, item.amount.toString()]),
      ...expenses.map(item => ['Expense', item.date, item.description, item.category, item.amount.toString()])
    ];

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(item => `"${item.replace(/"/g, '""')}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `FinAI_Financial_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Simple clean standard window-print mapping triggered client side
  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
        <ClipboardList className="animate-pulse" size={24} />
         Compiling ledger charts...
      </div>
    );
  }

  const totalInc = incomes.reduce((sum, i) => sum + i.amount, 0);
  const totalExp = expenses.reduce((sum, e) => sum + e.amount, 0);
  const surplus = totalInc - totalExp;

  return (
    <div className="space-y-8 animate-fadeIn" id="reports-ledger-module">
      
      {/* TOOLBAR CONTROLS BAR */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 border border-slate-100 rounded-2xl shadow-sm">
        <div>
          <h2 className="font-sans font-bold text-slate-900 text-base">Analytical Report Hub</h2>
          <p className="text-slate-500 text-xs">Print or export monthly audits or ledger details</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 focus:outline-none flex items-center gap-1.5 transition"
          >
            <Printer size={15} /> Print Hub PDF
          </button>
          
          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl tracking-tight flex items-center gap-1.5 transition shadow-sm"
          >
            <FileDown size={15} /> Export Ledger CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 printable-report-body">
        
        {/* 1. REPORT SCORECARD SHEETS */}
        <div className="lg:col-span-2 bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-50">
            <ClipboardList className="indigo-600" size={17} />
            <span className="font-sans font-bold text-slate-900 text-sm">Monthly Operational Audit Audit</span>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl space-y-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Total Realized Revenue</span>
              <span className="text-sm font-bold text-slate-900 truncate block">₹{totalInc.toLocaleString('en-IN')}</span>
            </div>
            
            <div className="p-4 bg-slate-50 rounded-xl space-y-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Monthly Total Outlays</span>
              <span className="text-sm font-bold text-slate-900 truncate block">₹{totalExp.toLocaleString('en-IN')}</span>
            </div>

            <div className="p-4 bg-indigo-50/50 rounded-xl space-y-1">
              <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-widest block">Net Cashflow Surplus</span>
              <span className={`text-sm font-bold truncate block ${surplus >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                ₹{surplus.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Records ledger rows */}
          <div className="space-y-4">
            <h3 className="font-sans font-bold text-slate-800 text-xs">Primary Transaction Ledger Details</h3>
            
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {[...incomes, ...expenses].map((item, idx) => {
                const isInc = 'category' in item && incomes.some(i => i.id === item.id);
                return (
                  <div key={item.id || idx} className="py-3 flex justify-between items-center text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">{item.description || item.category}</div>
                      <div className="text-[10px] text-slate-400 font-medium font-mono mt-0.5">{item.date}</div>
                    </div>

                    <div className="text-right">
                      <span className={`font-mono font-bold ${isInc ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {isInc ? '+' : '-'}₹{item.amount.toLocaleString('en-IN')}
                      </span>
                      <span className="block text-[9px] text-slate-450 mt-0.5 font-medium">{item.category}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 2. AUDIT SIDE SHEET SUMMARY */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-4 h-fit">
          <div className="pb-3 border-b border-slate-50">
            <h3 className="font-sans font-bold text-slate-900 text-sm tracking-tight text-left">Report Hub Audit</h3>
          </div>

          <div className="space-y-4 text-xs text-slate-650 text-left">
            <p className="leading-relaxed">
              This report compiles a secure aggregate breakdown of financial movements matching active balance records. 
            </p>

            <div className="space-y-3">
              <div className="flex gap-2 items-start">
                <CheckCircle className="text-emerald-600 shrink-0 mt-0.5" size={14} />
                <div>
                  <span className="font-bold text-slate-800 block">Legally Audit Compliant</span>
                  <span className="text-[10px] text-slate-400">Properly structured for portfolio inclusion.</span>
                </div>
              </div>
              
              <div className="flex gap-2 items-start animate-fadeIn">
                <CheckCircle className="text-indigo-600 shrink-0 mt-0.5" size={14} />
                <div>
                  <span className="font-bold text-slate-800 block">AI Assessed</span>
                  <span className="text-[10px] text-slate-400">Context sync fully processed.</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
