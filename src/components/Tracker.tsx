import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Filter,
  CheckCircle,
  FileSpreadsheet,
  AlertCircle,
  TrendingDown,
  TrendingUp,
  Sparkles,
  Volume2,
  Mic,
  Trash2,
  HelpCircle,
} from 'lucide-react';
import { Income, Expense, IncomeCategory, ExpenseCategory } from '../types';

interface TrackerProps {
  token: string;
  onRefreshStats: () => void;
  showToast: (msg: string, type?: 'success' | 'warning' | 'info') => void;
}

const INCOME_CATEGORIES: IncomeCategory[] = ['Salary', 'Freelance', 'Investment', 'Gift', 'Others'];
const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Education',
  'Rent',
  'Health',
  'Entertainment',
  'Investment',
  'Others',
];

export default function Tracker({ token, onRefreshStats, showToast }: TrackerProps) {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  // Form states - Income
  const [incAmount, setIncAmount] = useState('');
  const [incCategory, setIncCategory] = useState<IncomeCategory>('Salary');
  const [incDate, setIncDate] = useState(new Date().toISOString().slice(0, 10));
  const [incDesc, setIncDesc] = useState('');

  // Form states - Expense
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Food');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [expDesc, setExpDesc] = useState('');
  const [classifying, setClassifying] = useState(false);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'All' | 'Income' | 'Expense'>('All');

  // CSV State
  const [csvText, setCsvText] = useState('');
  const [showCsvBox, setShowCsvBox] = useState(false);

  // Natural Language Command state
  const [nlpText, setNlpText] = useState('');
  const [nlpLoading, setNlpLoading] = useState(false);
  const [recording, setRecording] = useState(false);

  useEffect(() => {
    fetchIncomes();
    fetchExpenses();
  }, [token]);

  const fetchIncomes = async () => {
    try {
      const res = await fetch('/api/income', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setIncomes(data);
      }
    } catch (err) {
      console.error('Error fetching incomes', err);
    }
  };

  const fetchExpenses = async () => {
    try {
      const res = await fetch('/api/expense', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setExpenses(data);
      }
    } catch (err) {
      console.error('Error fetching expenses', err);
    }
  };

  // AI Auto Classification Trigger on Description blur
  const handleDescriptionBlur = async () => {
    if (!expDesc || expDesc.length < 3) return;
    setClassifying(true);
    try {
      const res = await fetch('/api/ai/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: expDesc }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.category) {
          setExpCategory(data.category as ExpenseCategory);
          showToast(`AI auto-mapped category to: ${data.category}`, 'info');
        }
      }
    } catch (err) {
      console.error('Auto classify failed', err);
    } finally {
      setClassifying(false);
    }
  };

  // Add Income
  const handleAddIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incAmount || parseFloat(incAmount) <= 0) {
      showToast('Please specify a positive income amount', 'warning');
      return;
    }
    try {
      const res = await fetch('/api/income', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: parseFloat(incAmount),
          category: incCategory,
          date: incDate,
          description: incDesc,
        }),
      });

      if (res.ok) {
        setIncAmount('');
        setIncDesc('');
        showToast('Income record added successfully!', 'success');
        fetchIncomes();
        onRefreshStats();
      }
    } catch (err) {
      showToast('Failed to save income record', 'warning');
    }
  };

  // Add Expense
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expAmount || parseFloat(expAmount) <= 0) {
      showToast('Please specify a valid expense amount', 'warning');
      return;
    }
    try {
      const res = await fetch('/api/expense', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: parseFloat(expAmount),
          category: expCategory,
          date: expDate,
          description: expDesc,
        }),
      });

      if (res.ok) {
        setExpAmount('');
        setExpDesc('');
        showToast('Expense record saved successfully!', 'success');
        fetchExpenses();
        onRefreshStats();
      }
    } catch (err) {
      showToast('Failed to save expense record', 'warning');
    }
  };

  // Delete handlers
  const handleDeleteIncome = async (id: string) => {
    if (!confirm('Are you sure you want to delete this income?')) return;
    try {
      const res = await fetch(`/api/income/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        showToast('Income deleted', 'success');
        fetchIncomes();
        onRefreshStats();
      }
    } catch (err) {
      showToast('Delete operation failed', 'warning');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    try {
      const res = await fetch(`/api/expense/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        showToast('Expense deleted', 'success');
        fetchExpenses();
        onRefreshStats();
      }
    } catch (err) {
      showToast('Delete operation failed', 'warning');
    }
  };

  // Natural Language Text submission handler
  const handleNlpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nlpText.trim()) return;
    setNlpLoading(true);
    try {
      const res = await fetch('/api/ai/parse-transaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: nlpText }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(
          `Successfully saved: ₹${data.transaction.amount} allocated to ${data.transaction.category}!`,
          'success'
        );
        setNlpText('');
        fetchIncomes();
        fetchExpenses();
        onRefreshStats();
      } else {
        showToast(data.error || 'NLP extraction missed. Try writing clearly', 'warning');
      }
    } catch (err) {
      showToast('Error processing transaction statement', 'warning');
    } finally {
      setNlpLoading(false);
    }
  };

  // Voice WebSpeech API integration
  const startVoiceInput = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast('HTML5 Speech recognition not supported on this browser', 'warning');
      return;
    }

    const rec = new SpeechRecognition();
    rec.lang = 'en-US'; // Default English speech
    rec.continuous = false;
    rec.interimResults = false;

    rec.onstart = () => {
      setRecording(true);
      showToast('Voice Mic open. Speak now...', 'info');
    };

    rec.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setNlpText(transcript);
      showToast(`Captured: "${transcript}"`, 'info');
    };

    rec.onerror = (err: any) => {
      console.error('Speech error', err);
      showToast('Speech recognition errored. Try again.', 'warning');
    };

    rec.onend = () => {
      setRecording(false);
    };

    rec.start();
  };

  // Mock Banking statement CSV parsing
  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) return;

    const rows = csvText.trim().split('\n');
    let importedCount = 0;

    for (const row of rows) {
      if (row.toLowerCase().includes('amount') || row.toLowerCase().includes('date')) continue; // Header guard

      const cols = row.split(',').map((c) => c.trim());
      if (cols.length >= 2) {
        // Simple parsed item: description, amount, date
        const description = cols[1] || 'Imported Transaction';
        const rawAmount = cols[2] || cols[1] || '0';
        const amount = parseFloat(rawAmount.replace(/[^0-9\.]/g, '')) || 100;
        const date = cols[0] || new Date().toISOString().slice(0, 10);

        try {
          await fetch('/api/expense', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ amount, date, description }),
          });
          importedCount++;
        } catch (err) {
          console.error(err);
        }
      }
    }

    showToast(`Bank Statement file processed! Successfully parsed & imported ${importedCount} transactions.`, 'success');
    setCsvText('');
    setShowCsvBox(false);
    fetchExpenses();
    onRefreshStats();
  };

  // Combined searchable, filterable histories
  const unifiedHistory = [
    ...incomes.map((inc) => ({ ...inc, type: 'Income' as const })),
    ...expenses.map((exp) => ({ ...exp, type: 'Expense' as const })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const filteredHistory = unifiedHistory.filter((item) => {
    const matchesSearch =
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = selectedTypeFilter === 'All' || item.type === selectedTypeFilter;
    const matchesCategory = selectedCategoryFilter === 'All' || item.category === selectedCategoryFilter;

    return matchesSearch && matchesType && matchesCategory;
  });

  return (
    <div className="space-y-8 animate-fadeIn" id="tracker-module">
      
      {/* 1. NATURAL LANGUAGE QUICK-ADD CONTROL (AI Assistant parsing) */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden" id="nlp-quickadd">
        <div className="absolute top-0 right-0 p-4 opacity-5">
          <Sparkles size={80} />
        </div>
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-indigo-600 rounded-xl">
            <Sparkles size={20} className="text-white" />
          </div>
          <div>
            <h2 className="font-sans font-bold text-lg tracking-tight">AI Unified NLP Ledger Entry</h2>
            <p className="text-slate-400 text-xs mt-0.5">Type or speak conversational transaction entry (English, Malayalam or Hindi)</p>
          </div>
        </div>

        <form onSubmit={handleNlpSubmit} className="space-y-3">
          <div className="relative">
            <input
              type="text"
              placeholder='Try "spent 250 on lunch yesterday" or "received freelance payout 15000" or "ഞാൻ ഭക്ഷണത്തിന് 120 രൂപ ചിലവാക്കി"'
              value={nlpText}
              onChange={(e) => setNlpText(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 text-slate-100 text-sm font-sans placeholder-slate-400 pl-4 pr-24 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={startVoiceInput}
                className={`p-2 rounded-lg transition ${
                  recording ? 'bg-red-500 animate-pulse text-white' : 'hover:bg-slate-700 text-slate-400'
                }`}
                title="Use web speech voice-recognition"
              >
                {recording ? <Volume2 size={16} /> : <Mic size={16} />}
              </button>
              <button
                type="submit"
                disabled={nlpLoading || !nlpText.trim()}
                className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 px-4 py-2 text-xs font-semibold rounded-lg text-white transition flex items-center gap-1"
              >
                {nlpLoading ? 'NLP Parsing...' : 'Parse'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* 2. SPLIT FORMS BENTO */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* ADD INCOME CARD */}
        <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm space-y-4" id="income-adder">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-50">
            <div className="p-1.5 bg-emerald-50 rounded-lg text-emerald-600">
              <TrendingUp size={18} />
            </div>
            <h3 className="font-sans font-semibold text-slate-900 text-sm tracking-tight">Add Monthly Income Row</h3>
          </div>

          <form onSubmit={handleAddIncome} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Income Amount (₹)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 15000"
                  value={incAmount}
                  onChange={(e) => setIncAmount(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Category Source</label>
                <select
                  value={incCategory}
                  onChange={(e) => setIncCategory(e.target.value as IncomeCategory)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                >
                  {INCOME_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Date Received</label>
                <input
                  type="date"
                  required
                  value={incDate}
                  onChange={(e) => setIncDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Description</label>
                <input
                  type="text"
                  placeholder="e.g. Graphic design commissions"
                  value={incDesc}
                  onChange={(e) => setIncDesc(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl tracking-tight transition shadow-sm"
            >
              Add Income Record
            </button>
          </form>
        </div>

        {/* ADD EXPENSE CARD */}
        <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm space-y-4" id="expense-adder">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-50">
            <div className="p-1.5 bg-rose-50 rounded-lg text-rose-600">
              <TrendingDown size={18} />
            </div>
            <h3 className="font-sans font-semibold text-slate-900 text-sm tracking-tight">Add Discretionary Expense Row</h3>
          </div>

          <form onSubmit={handleAddExpense} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Expense Amount (₹)</label>
                <input
                  type="number"
                  required
                  placeholder="e.g. 450"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Category Segment</label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Date Spent</label>
                <input
                  type="date"
                  required
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none"
                />
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Description</label>
                  {classifying && (
                    <span className="text-[9px] text-indigo-500 font-semibold animate-pulse flex items-center gap-0.5">
                      <Sparkles size={8} /> AI categorizing...
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="e.g. KFC Chicken Bucket"
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  onBlur={handleDescriptionBlur}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-xl tracking-tight transition shadow-sm"
            >
              Add Expense Record
            </button>
          </form>
        </div>
      </div>

      {/* 3. CSV BANK IMPORT DRAWER CARD */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-6" id="bank-statement-import">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="text-indigo-600" size={19} />
            <span className="font-sans font-semibold text-slate-900 text-sm">Direct Bank Statement Spreadsheet Import</span>
          </div>
          <button
            onClick={() => setShowCsvBox(!showCsvBox)}
            className="text-xs text-indigo-600 font-semibold hover:underline"
          >
            {showCsvBox ? 'Hide Import Canvas' : 'Show Import Canvas'}
          </button>
        </div>

        {showCsvBox && (
          <form onSubmit={handleCsvImport} className="mt-4 space-y-4 animate-fadeIn">
            <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-250 text-xs text-slate-500 leading-relaxed">
              <span className="font-bold text-slate-700">How to use CSV importer:</span> Paste bank ledger records format as <code className="text-indigo-600 font-mono">Date, Description, Amount</code> comma-delimited lines. One record per line. Example:
              <pre className="font-mono bg-slate-100 p-2 text-[10px] mt-2 rounded">
                2026-05-24, Uber Ride, 450{"\n"}
                2026-05-25, KFC Outlet 52, 1200{"\n"}
                2026-05-26, Amazon Shopping item, 3500
              </pre>
            </div>
            <textarea
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder="2026-05-24, Dominos Pizza Delivery, 840"
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
            ></textarea>

            <button
              type="submit"
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition"
            >
              Parse Statements & Import Automatically
            </button>
          </form>
        )}
      </div>

      {/* 4. HISTORICAL FILTERED LEDGER LIST */}
      <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-6" id="ledger-history">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="font-sans font-semibold text-slate-900 text-base">Ledger Transaction History</h3>
            <p className="text-slate-500 text-xs mt-0.5">Track, search, or review income & outlays records</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Filtered count: {filteredHistory.length}</span>
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              placeholder="Search description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100">
            {(['All', 'Income', 'Expense'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedTypeFilter(type)}
                className={`flex-1 py-1 text-[10px] font-bold rounded-lg transition ${
                  selectedTypeFilter === type
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div>
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 focus:outline-none focus:ring-1 focus:ring-slate-900"
            >
              <option value="All">All Categories</option>
              <option value="Salary">Salary</option>
              <option value="Freelance">Freelance</option>
              <option value="Food">Food</option>
              <option value="Bills">Bills</option>
              <option value="Rent">Rent</option>
              <option value="Shopping">Shopping</option>
              <option value="Travel">Travel</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Investment">Investment</option>
              <option value="Health">Health</option>
              <option value="Education">Education</option>
              <option value="Others">Others</option>
            </select>
          </div>
        </div>

        {/* Ledger Rows Table */}
        <div className="overflow-x-auto">
          {filteredHistory.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              <AlertCircle className="mx-auto text-slate-300 mb-2" size={24} />
              No matching records found in matching filters.
            </div>
          ) : (
            <table className="w-full text-left border-collapse" id="history-table">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="pb-3 text-center w-12">Type</th>
                  <th className="pb-3 px-4">Date</th>
                  <th className="pb-3">Description</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3 text-right">Amount (₹)</th>
                  <th className="pb-3 text-center w-12">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-xs">
                {filteredHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 group">
                    <td className="py-3 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-bold ${
                          item.type === 'Income'
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                        title={item.type}
                      >
                        {item.type === 'Income' ? 'IN' : 'EX'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">{item.date}</td>
                    <td className="py-3 font-semibold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <span>{item.description || `${item.category} Row`}</span>
                        {'autoCategorized' in item && item.autoCategorized && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[9px] font-medium" title="Categorized by AI Engine">
                            <Sparkles size={8} /> Auto AI
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 text-slate-600">
                      <span className="px-2.5 py-1 bg-slate-105 rounded-full font-medium">
                        {item.category}
                      </span>
                    </td>
                    <td
                      className={`py-3 text-right font-semibold font-mono ${
                        item.type === 'Income' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {item.type === 'Income' ? '+' : '-'}₹{item.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 text-center">
                      <button
                        onClick={() =>
                          item.type === 'Income' ? handleDeleteIncome(item.id) : handleDeleteExpense(item.id)
                        }
                        className="text-slate-400 hover:text-red-600 p-1.5 rounded transition"
                        title="Delete record row"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
