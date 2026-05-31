export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  monthlyBudget?: number;
}

export type IncomeCategory = 'Salary' | 'Freelance' | 'Investment' | 'Gift' | 'Others';

export interface Income {
  id: string;
  userId: string;
  amount: number;
  category: IncomeCategory;
  date: string;
  description: string;
}

export type ExpenseCategory =
  | 'Food'
  | 'Travel'
  | 'Shopping'
  | 'Bills'
  | 'Education'
  | 'Rent'
  | 'Health'
  | 'Entertainment'
  | 'Investment'
  | 'Others';

export interface Expense {
  id: string;
  userId: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  description: string;
  autoCategorized?: boolean;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  category: string;
  date: string; // Target path/deadline date
  suggestion?: string; // AI Suggestion text
}

export interface Bill {
  id: string;
  userId: string;
  name: string;
  amount: number;
  dueDate: string;
  recurring: boolean;
  reminderPreference: 'same-day' | '1-day-before' | '2-days-before';
  paidHistory: string[]; // List of Months/dates paid (e.g. ['2026-05', '2026-06'])
}

export interface ChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface FinancialHealthScore {
  score: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}

export interface FinancialInsight {
  id: string;
  type: 'info' | 'warning' | 'success';
  title: string;
  description: string;
  category?: string;
}
