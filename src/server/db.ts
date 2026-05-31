import { Pool } from 'pg';
import dns from 'dns';
import fs from 'fs';
import path from 'path';
import { User, Income, Expense, SavingsGoal, Bill, ChatMessage } from '../types';

if (typeof dns.setDefaultResultOrder === 'function') {
  dns.setDefaultResultOrder('ipv4first');
}

const STORE_PATH = path.join(process.cwd(), 'db_store.json');
const dbUrl = process.env.DATABASE_URL || process.env.SUPABASE_CONNECTION_STRING;

let pgPool: Pool | null = null;
let isPostgresActive = false;

async function checkAndBootstrapDatabase() {
  if (!pgPool) return;
  try {
    const checkRes = await pgPool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'users'
      );
    `);
    
    const tablesExist = checkRes.rows[0]?.exists;
    if (!tablesExist) {
      console.log('Database tables missing. Automatically bootstrapping database from schema...');
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id VARCHAR(50) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) UNIQUE NOT NULL,
          avatar TEXT,
          monthly_budget NUMERIC DEFAULT 25000,
          password_hash VARCHAR(255) NOT NULL
        );
      `);
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS incomes (
          id VARCHAR(50) PRIMARY KEY,
          user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
          amount NUMERIC NOT NULL,
          category VARCHAR(100) NOT NULL,
          date VARCHAR(10) NOT NULL,
          description TEXT
        );
      `);
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS expenses (
          id VARCHAR(50) PRIMARY KEY,
          user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
          amount NUMERIC NOT NULL,
          category VARCHAR(100) NOT NULL,
          date VARCHAR(10) NOT NULL,
          description TEXT,
          auto_categorized BOOLEAN DEFAULT FALSE
        );
      `);
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS goals (
          id VARCHAR(50) PRIMARY KEY,
          user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
          name VARCHAR(255) NOT NULL,
          target_amount NUMERIC NOT NULL,
          current_amount NUMERIC DEFAULT 0,
          category VARCHAR(100),
          date VARCHAR(10) NOT NULL,
          suggestion TEXT
        );
      `);
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS bills (
          id VARCHAR(50) PRIMARY KEY,
          user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
          name VARCHAR(255) NOT NULL,
          amount NUMERIC NOT NULL,
          due_date VARCHAR(10) NOT NULL,
          recurring BOOLEAN DEFAULT FALSE,
          reminder_preference VARCHAR(100) DEFAULT '1-day-before',
          paid_history TEXT[] DEFAULT '{}'::TEXT[]
        );
      `);
      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS chats (
          id VARCHAR(50) PRIMARY KEY,
          user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
          role VARCHAR(20) NOT NULL,
          content TEXT NOT NULL,
          timestamp VARCHAR(30) NOT NULL
        );
      `);
      
      await pgPool.query(`
        INSERT INTO users (id, name, email, avatar, monthly_budget, password_hash)
        VALUES (
          'user_prince',
          'Prince John',
          'princejohnperiyappurathu2005@gmail.com',
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
          25000,
          'e10adc3949ba59abbe56e057f20f883e'
        ) ON CONFLICT (id) DO NOTHING;
      `);
      
      const chatCheck = await pgPool.query('SELECT COUNT(*) FROM chats');
      if (parseInt(chatCheck.rows[0].count) === 0) {
        await pgPool.query(`
          INSERT INTO chats (id, user_id, role, content, timestamp) VALUES
          ('chat_init', 'user_prince', 'assistant', 'Hello Prince! I am your AI Finance Assistant. Ask me anything about your current expenses, savings progress, budgets, or get customized plans!', '2026-05-31T06:00:00Z');
        `);
      }
      
      console.log('Database bootstrapping completed successfully.');
    } else {
      console.log('Database tables verified successfully.');
    }
  } catch (err) {
    console.error('Error verifying/bootstrapping database tables:', err);
  }
}

if (dbUrl) {
  try {
    pgPool = new Pool({
      connectionString: dbUrl,
      ssl: {
        rejectUnauthorized: false
      }
    });
    console.log('PostgreSQL connection pool initialized with DATABASE_URL.');
    isPostgresActive = true;
    checkAndBootstrapDatabase().catch(console.error);
  } catch (err) {
    console.error('Failed to initialize PostgreSQL pool, falling back to local file JSON database:', err);
    isPostgresActive = false;
  }
}

interface Schema {
  users: Record<string, User & { passwordHash: string }>;
  incomes: Income[];
  expenses: Expense[];
  goals: SavingsGoal[];
  bills: Bill[];
  chats: ChatMessage[];
}

const DEFAULT_USER_ID = 'user_prince';

// Default Seed Data
const DEFAULT_STORE: Schema = {
  users: {
    [DEFAULT_USER_ID]: {
      id: DEFAULT_USER_ID,
      name: 'Prince John',
      email: 'princejohnperiyappurathu2005@gmail.com',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      monthlyBudget: 25000,
      passwordHash: 'e10adc3949ba59abbe56e057f20f883e' // md5 of '123456'
    }
  },
  incomes: [
    {
      id: 'inc_1',
      userId: DEFAULT_USER_ID,
      amount: 75000,
      category: 'Salary',
      date: '2026-05-01',
      description: 'Monthly Software Engineer Salary'
    },
    {
      id: 'inc_2',
      userId: DEFAULT_USER_ID,
      amount: 12500,
      category: 'Freelance',
      date: '2026-05-15',
      description: 'Landing Page UI design project'
    },
    {
      id: 'inc_3',
      userId: DEFAULT_USER_ID,
      amount: 2000,
      category: 'Investment',
      date: '2026-05-20',
      description: 'Mutual Fund dividend payout'
    }
  ],
  expenses: [
    {
      id: 'exp_1',
      userId: DEFAULT_USER_ID,
      amount: 15400,
      category: 'Rent',
      date: '2026-05-02',
      description: 'Co-living apartment rent'
    },
    {
      id: 'exp_2',
      userId: DEFAULT_USER_ID,
      amount: 1200,
      category: 'Food',
      date: '2026-05-05',
      description: 'KFC Dinner with team',
      autoCategorized: true
    },
    {
      id: 'exp_3',
      userId: DEFAULT_USER_ID,
      amount: 3200,
      category: 'Shopping',
      date: '2026-05-08',
      description: 'Nike Air Max shoes purchase',
      autoCategorized: true
    },
    {
      id: 'exp_4',
      userId: DEFAULT_USER_ID,
      amount: 1500,
      category: 'Bills',
      date: '2026-05-10',
      description: 'Broadband Fiber Internet connection'
    },
    {
      id: 'exp_5',
      userId: DEFAULT_USER_ID,
      amount: 450,
      category: 'Entertainment',
      date: '2026-05-12',
      description: 'Netflix Premium monthly plan',
      autoCategorized: true
    },
    {
      id: 'exp_6',
      userId: DEFAULT_USER_ID,
      amount: 850,
      category: 'Travel',
      date: '2026-05-18',
      description: 'Uber premium ride to office',
      autoCategorized: true
    },
    {
      id: 'exp_7',
      userId: DEFAULT_USER_ID,
      amount: 2500,
      category: 'Shopping',
      date: '2026-05-22',
      description: 'Zara brand cotton shirt',
      autoCategorized: true
    },
    {
      id: 'exp_8',
      userId: DEFAULT_USER_ID,
      amount: 3500,
      category: 'Investment',
      date: '2026-05-25',
      description: 'Monthly Index Fund SIP'
    },
    {
      id: 'exp_9',
      userId: DEFAULT_USER_ID,
      amount: 600,
      category: 'Food',
      date: '2026-05-28',
      description: 'Delicious lunch thali at Royal Cafe'
    },
    {
      id: 'exp_10',
      userId: DEFAULT_USER_ID,
      amount: 1800,
      category: 'Health',
      date: '2026-05-29',
      description: 'Multivitamins & health supplements'
    }
  ],
  goals: [
    {
      id: 'goal_1',
      userId: DEFAULT_USER_ID,
      name: 'MacBook Pro M4',
      targetAmount: 180000,
      currentAmount: 75000,
      category: 'Laptop',
      date: '2026-12-15',
      suggestion: 'Save ₹15,000 per month for the remaining 7 months to afford.'
    },
    {
      id: 'goal_2',
      userId: DEFAULT_USER_ID,
      name: 'Java Adventure Bike',
      targetAmount: 140000,
      currentAmount: 50000,
      category: 'Bike',
      date: '2026-10-01',
      suggestion: 'Set aside key bonuses of freelancer projects to accelerate progress.'
    },
    {
      id: 'goal_3',
      userId: DEFAULT_USER_ID,
      name: 'Emergency Fund',
      targetAmount: 100000,
      currentAmount: 85000,
      category: 'Savings',
      date: '2026-08-31',
      suggestion: 'Almost completed! Keep savings on high-yield accounts.'
    }
  ],
  bills: [
    {
      id: 'bill_1',
      userId: DEFAULT_USER_ID,
      name: 'Apartment Electricity Bill',
      amount: 3200,
      dueDate: '2026-06-05',
      recurring: true,
      reminderPreference: '2-days-before',
      paidHistory: ['2026-05-02']
    },
    {
      id: 'bill_2',
      userId: DEFAULT_USER_ID,
      name: 'Airtel Broadband Internet',
      amount: 1199,
      dueDate: '2026-06-12',
      recurring: true,
      reminderPreference: '1-day-before',
      paidHistory: ['2026-05-10']
    },
    {
      id: 'bill_3',
      userId: DEFAULT_USER_ID,
      name: 'AWS Cloud Server Hosting',
      amount: 4500,
      dueDate: '2026-06-02',
      recurring: true,
      reminderPreference: '2-days-before',
      paidHistory: []
    }
  ],
  chats: [
    {
      id: 'chat_init',
      userId: DEFAULT_USER_ID,
      role: 'assistant',
      content: 'Hello Prince! I am your AI Finance Assistant. Ask me anything about your current expenses, savings progress, budgets, or get customized plans!',
      timestamp: '2026-05-31T06:00:00Z'
    }
  ]
};

// --- FILE DB SYSTEM ---
function readStore(): Schema {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2), 'utf-8');
      return DEFAULT_STORE;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading JSON DB store. Resetting to default.', err);
    return DEFAULT_STORE;
  }
}

function writeStore(data: Schema): void {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing JSON DB store.', err);
  }
}

// --- POSTGRES GRAPHQL / SCHEMA MAPPERS ---
function mapUser(row: any): User & { passwordHash: string } {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatar: row.avatar,
    monthlyBudget: parseFloat(row.monthly_budget || 25000),
    passwordHash: row.password_hash
  };
}

function mapIncome(row: any): Income {
  return {
    id: row.id,
    userId: row.user_id,
    amount: parseFloat(row.amount),
    category: row.category,
    date: row.date,
    description: row.description || ''
  };
}

function mapExpense(row: any): Expense {
  return {
    id: row.id,
    userId: row.user_id,
    amount: parseFloat(row.amount),
    category: row.category,
    date: row.date,
    description: row.description || '',
    autoCategorized: !!row.auto_categorized
  };
}

function mapGoal(row: any): SavingsGoal {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    targetAmount: parseFloat(row.target_amount),
    currentAmount: parseFloat(row.current_amount || 0),
    category: row.category || 'General',
    date: row.date,
    suggestion: row.suggestion || ''
  };
}

function mapBill(row: any): Bill {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    amount: parseFloat(row.amount),
    dueDate: row.due_date,
    recurring: !!row.recurring,
    reminderPreference: row.reminder_preference || '1-day-before',
    paidHistory: row.paid_history || []
  };
}

function mapChat(row: any): ChatMessage {
  return {
    id: row.id,
    userId: row.user_id,
    role: row.role,
    content: row.content,
    timestamp: row.timestamp
  };
}

// Safe SQL Query Helper that fails gracefully and executes fallback in case of connection / schema missing
async function runQuery<T>(
  pgFn: (pool: Pool) => Promise<T>,
  fallbackFn: () => T
): Promise<T> {
  if (isPostgresActive && pgPool) {
    try {
      return await pgFn(pgPool);
    } catch (err: any) {
      console.error('[DATABASE CONNECTIVITY ERROR / WARNING]: Falling back to local db_store.json file parser.');
      if (err.code === '42P01') {
        console.warn('CRITICAL WARNING: Database and tables are missing! Please log into the Supabase workspace and seed the database using /supabase_schema.sql query.');
      } else {
        console.warn('Database error reason:', err.message);
      }
      return fallbackFn();
    }
  }
  return fallbackFn();
}

// --- MAIN DATABASE EXPORTS ---
export const db = {
  // Users
  getUserByEmail: async (email: string): Promise<(User & { passwordHash: string }) | undefined> => {
    return runQuery(
      async (pool) => {
        const res = await pool.query('SELECT * FROM users WHERE LOWER(email) = LOWER($1)', [email]);
        if (res.rows.length === 0) return undefined;
        return mapUser(res.rows[0]);
      },
      () => {
        const store = readStore();
        return Object.values(store.users).find((u) => u.email.toLowerCase() === email.toLowerCase());
      }
    );
  },

  getUserById: async (id: string): Promise<User | undefined> => {
    return runQuery(
      async (pool) => {
        const res = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
        if (res.rows.length === 0) return undefined;
        const { passwordHash, ...rest } = mapUser(res.rows[0]);
        return rest;
      },
      () => {
        const store = readStore();
        const user = store.users[id];
        if (!user) return undefined;
        const { passwordHash, ...rest } = user;
        return rest;
      }
    );
  },

  createUser: async (user: User, passwordHash: string): Promise<User> => {
    return runQuery(
      async (pool) => {
        await pool.query(
          'INSERT INTO users (id, name, email, avatar, monthly_budget, password_hash) VALUES ($1, $2, $3, $4, $5, $6)',
          [user.id, user.name, user.email, user.avatar, user.monthlyBudget, passwordHash]
        );
        return user;
      },
      () => {
        const store = readStore();
        store.users[user.id] = { ...user, passwordHash };
        writeStore(store);
        return user;
      }
    );
  },

  updateUser: async (id: string, updates: Partial<User>): Promise<User> => {
    return runQuery(
      async (pool) => {
        const fields: string[] = [];
        const values: any[] = [];
        let idx = 1;
        if (updates.name !== undefined) {
          fields.push(`name = $${idx++}`);
          values.push(updates.name);
        }
        if (updates.email !== undefined) {
          fields.push(`email = $${idx++}`);
          values.push(updates.email);
        }
        if (updates.avatar !== undefined) {
          fields.push(`avatar = $${idx++}`);
          values.push(updates.avatar);
        }
        if (updates.monthlyBudget !== undefined) {
          fields.push(`monthly_budget = $${idx++}`);
          values.push(updates.monthlyBudget);
        }
        
        if (fields.length > 0) {
          values.push(id);
          await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = $${idx}`, values);
        }
        
        const res = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
        const { passwordHash, ...rest } = mapUser(res.rows[0]);
        return rest;
      },
      () => {
        const store = readStore();
        if (store.users[id]) {
          store.users[id] = { ...store.users[id], ...updates };
          writeStore(store);
        }
        const { passwordHash, ...rest } = store.users[id];
        return rest;
      }
    );
  },

  // Incomes
  getIncomes: async (userId: string): Promise<Income[]> => {
    return runQuery(
      async (pool) => {
        const res = await pool.query('SELECT * FROM incomes WHERE user_id = $1 ORDER BY date DESC', [userId]);
        return res.rows.map(mapIncome);
      },
      () => {
        const store = readStore();
        return store.incomes.filter((inc) => inc.userId === userId);
      }
    );
  },

  addIncome: async (income: Income): Promise<Income> => {
    return runQuery(
      async (pool) => {
        await pool.query(
          'INSERT INTO incomes (id, user_id, amount, category, date, description) VALUES ($1, $2, $3, $4, $5, $6)',
          [income.id, income.userId, income.amount, income.category, income.date, income.description]
        );
        return income;
      },
      () => {
        const store = readStore();
        store.incomes.push(income);
        writeStore(store);
        return income;
      }
    );
  },

  updateIncome: async (id: string, updates: Partial<Income>): Promise<Income | null> => {
    return runQuery(
      async (pool) => {
        const fields: string[] = [];
        const values: any[] = [];
        let idx = 1;
        if (updates.amount !== undefined) {
          fields.push(`amount = $${idx++}`);
          values.push(updates.amount);
        }
        if (updates.category !== undefined) {
          fields.push(`category = $${idx++}`);
          values.push(updates.category);
        }
        if (updates.date !== undefined) {
          fields.push(`date = $${idx++}`);
          values.push(updates.date);
        }
        if (updates.description !== undefined) {
          fields.push(`description = $${idx++}`);
          values.push(updates.description);
        }

        if (fields.length > 0) {
          values.push(id);
          await pool.query(`UPDATE incomes SET ${fields.join(', ')} WHERE id = $${idx}`, values);
        }

        const res = await pool.query('SELECT * FROM incomes WHERE id = $1', [id]);
        if (res.rows.length === 0) return null;
        return mapIncome(res.rows[0]);
      },
      () => {
        const store = readStore();
        const idx = store.incomes.findIndex((inc) => inc.id === id);
        if (idx === -1) return null;
        store.incomes[idx] = { ...store.incomes[idx], ...updates };
        writeStore(store);
        return store.incomes[idx];
      }
    );
  },

  deleteIncome: async (id: string): Promise<boolean> => {
    return runQuery(
      async (pool) => {
        const res = await pool.query('DELETE FROM incomes WHERE id = $1 RETURNING *', [id]);
        return res.rowCount !== null && res.rowCount > 0;
      },
      () => {
        const store = readStore();
        const initialLen = store.incomes.length;
        store.incomes = store.incomes.filter((inc) => inc.id !== id);
        writeStore(store);
        return store.incomes.length < initialLen;
      }
    );
  },

  // Expenses
  getExpenses: async (userId: string): Promise<Expense[]> => {
    return runQuery(
      async (pool) => {
        const res = await pool.query('SELECT * FROM expenses WHERE user_id = $1 ORDER BY date DESC', [userId]);
        return res.rows.map(mapExpense);
      },
      () => {
        const store = readStore();
        return store.expenses.filter((exp) => exp.userId === userId);
      }
    );
  },

  addExpense: async (expense: Expense): Promise<Expense> => {
    return runQuery(
      async (pool) => {
        await pool.query(
          'INSERT INTO expenses (id, user_id, amount, category, date, description, auto_categorized) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [expense.id, expense.userId, expense.amount, expense.category, expense.date, expense.description, expense.autoCategorized]
        );
        return expense;
      },
      () => {
        const store = readStore();
        store.expenses.push(expense);
        writeStore(store);
        return expense;
      }
    );
  },

  updateExpense: async (id: string, updates: Partial<Expense>): Promise<Expense | null> => {
    return runQuery(
      async (pool) => {
        const fields: string[] = [];
        const values: any[] = [];
        let idx = 1;
        if (updates.amount !== undefined) {
          fields.push(`amount = $${idx++}`);
          values.push(updates.amount);
        }
        if (updates.category !== undefined) {
          fields.push(`category = $${idx++}`);
          values.push(updates.category);
        }
        if (updates.date !== undefined) {
          fields.push(`date = $${idx++}`);
          values.push(updates.date);
        }
        if (updates.description !== undefined) {
          fields.push(`description = $${idx++}`);
          values.push(updates.description);
        }
        if (updates.autoCategorized !== undefined) {
          fields.push(`auto_categorized = $${idx++}`);
          values.push(updates.autoCategorized);
        }

        if (fields.length > 0) {
          values.push(id);
          await pool.query(`UPDATE expenses SET ${fields.join(', ')} WHERE id = $${idx}`, values);
        }

        const res = await pool.query('SELECT * FROM expenses WHERE id = $1', [id]);
        if (res.rows.length === 0) return null;
        return mapExpense(res.rows[0]);
      },
      () => {
        const store = readStore();
        const idx = store.expenses.findIndex((exp) => exp.id === id);
        if (idx === -1) return null;
        store.expenses[idx] = { ...store.expenses[idx], ...updates };
        writeStore(store);
        return store.expenses[idx];
      }
    );
  },

  deleteExpense: async (id: string): Promise<boolean> => {
    return runQuery(
      async (pool) => {
        const res = await pool.query('DELETE FROM expenses WHERE id = $1 RETURNING *', [id]);
        return res.rowCount !== null && res.rowCount > 0;
      },
      () => {
        const store = readStore();
        const initialLen = store.expenses.length;
        store.expenses = store.expenses.filter((exp) => exp.id !== id);
        writeStore(store);
        return store.expenses.length < initialLen;
      }
    );
  },

  // Savings Goals
  getGoals: async (userId: string): Promise<SavingsGoal[]> => {
    return runQuery(
      async (pool) => {
        const res = await pool.query('SELECT * FROM goals WHERE user_id = $1 ORDER BY date ASC', [userId]);
        return res.rows.map(mapGoal);
      },
      () => {
        const store = readStore();
        return store.goals.filter((g) => g.userId === userId);
      }
    );
  },

  addGoal: async (goal: SavingsGoal): Promise<SavingsGoal> => {
    return runQuery(
      async (pool) => {
        await pool.query(
          'INSERT INTO goals (id, user_id, name, target_amount, current_amount, category, date, suggestion) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [goal.id, goal.userId, goal.name, goal.targetAmount, goal.currentAmount, goal.category, goal.date, goal.suggestion]
        );
        return goal;
      },
      () => {
        const store = readStore();
        store.goals.push(goal);
        writeStore(store);
        return goal;
      }
    );
  },

  updateGoal: async (id: string, updates: Partial<SavingsGoal>): Promise<SavingsGoal | null> => {
    return runQuery(
      async (pool) => {
        const fields: string[] = [];
        const values: any[] = [];
        let idx = 1;
        if (updates.name !== undefined) {
          fields.push(`name = $${idx++}`);
          values.push(updates.name);
        }
        if (updates.targetAmount !== undefined) {
          fields.push(`target_amount = $${idx++}`);
          values.push(updates.targetAmount);
        }
        if (updates.currentAmount !== undefined) {
          fields.push(`current_amount = $${idx++}`);
          values.push(updates.currentAmount);
        }
        if (updates.category !== undefined) {
          fields.push(`category = $${idx++}`);
          values.push(updates.category);
        }
        if (updates.date !== undefined) {
          fields.push(`date = $${idx++}`);
          values.push(updates.date);
        }
        if (updates.suggestion !== undefined) {
          fields.push(`suggestion = $${idx++}`);
          values.push(updates.suggestion);
        }

        if (fields.length > 0) {
          values.push(id);
          await pool.query(`UPDATE goals SET ${fields.join(', ')} WHERE id = $${idx}`, values);
        }

        const res = await pool.query('SELECT * FROM goals WHERE id = $1', [id]);
        if (res.rows.length === 0) return null;
        return mapGoal(res.rows[0]);
      },
      () => {
        const store = readStore();
        const idx = store.goals.findIndex((g) => g.id === id);
        if (idx === -1) return null;
        store.goals[idx] = { ...store.goals[idx], ...updates };
        writeStore(store);
        return store.goals[idx];
      }
    );
  },

  deleteGoal: async (id: string): Promise<boolean> => {
    return runQuery(
      async (pool) => {
        const res = await pool.query('DELETE FROM goals WHERE id = $1 RETURNING *', [id]);
        return res.rowCount !== null && res.rowCount > 0;
      },
      () => {
        const store = readStore();
        const initialLen = store.goals.length;
        store.goals = store.goals.filter((g) => g.id !== id);
        writeStore(store);
        return store.goals.length < initialLen;
      }
    );
  },

  // Bills
  getBills: async (userId: string): Promise<Bill[]> => {
    return runQuery(
      async (pool) => {
        const res = await pool.query('SELECT * FROM bills WHERE user_id = $1 ORDER BY due_date ASC', [userId]);
        return res.rows.map(mapBill);
      },
      () => {
        const store = readStore();
        return store.bills.filter((b) => b.userId === userId);
      }
    );
  },

  addBill: async (bill: Bill): Promise<Bill> => {
    return runQuery(
      async (pool) => {
        await pool.query(
          'INSERT INTO bills (id, user_id, name, amount, due_date, recurring, reminder_preference, paid_history) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::text[])',
          [bill.id, bill.userId, bill.name, bill.amount, bill.dueDate, bill.recurring, bill.reminderPreference, bill.paidHistory]
        );
        return bill;
      },
      () => {
        const store = readStore();
        store.bills.push(bill);
        writeStore(store);
        return bill;
      }
    );
  },

  updateBill: async (id: string, updates: Partial<Bill>): Promise<Bill | null> => {
    return runQuery(
      async (pool) => {
        const fields: string[] = [];
        const values: any[] = [];
        let idx = 1;
        if (updates.name !== undefined) {
          fields.push(`name = $${idx++}`);
          values.push(updates.name);
        }
        if (updates.amount !== undefined) {
          fields.push(`amount = $${idx++}`);
          values.push(updates.amount);
        }
        if (updates.dueDate !== undefined) {
          fields.push(`due_date = $${idx++}`);
          values.push(updates.dueDate);
        }
        if (updates.recurring !== undefined) {
          fields.push(`recurring = $${idx++}`);
          values.push(updates.recurring);
        }
        if (updates.reminderPreference !== undefined) {
          fields.push(`reminder_preference = $${idx++}`);
          values.push(updates.reminderPreference);
        }
        if (updates.paidHistory !== undefined) {
          fields.push(`paid_history = $${idx++}::text[]`);
          values.push(updates.paidHistory);
        }

        if (fields.length > 0) {
          values.push(id);
          await pool.query(`UPDATE bills SET ${fields.join(', ')} WHERE id = $${idx}`, values);
        }

        const res = await pool.query('SELECT * FROM bills WHERE id = $1', [id]);
        if (res.rows.length === 0) return null;
        return mapBill(res.rows[0]);
      },
      () => {
        const store = readStore();
        const idx = store.bills.findIndex((b) => b.id === id);
        if (idx === -1) return null;
        store.bills[idx] = { ...store.bills[idx], ...updates };
        writeStore(store);
        return store.bills[idx];
      }
    );
  },

  payBill: async (id: string, payDate: string): Promise<Bill | null> => {
    return runQuery(
      async (pool) => {
        const fetchRes = await pool.query('SELECT * FROM bills WHERE id = $1', [id]);
        if (fetchRes.rows.length === 0) return null;
        const bill = mapBill(fetchRes.rows[0]);

        if (!bill.paidHistory.includes(payDate)) {
          // Add to paid history array in Postgres using array_append
          await pool.query(`UPDATE bills SET paid_history = array_append(paid_history, $2) WHERE id = $1`, [id, payDate]);
          bill.paidHistory.push(payDate);

          // Add to expenses
          const expenseId = 'exp_auto_' + Math.random().toString(36).substr(2, 9);
          await pool.query(
            'INSERT INTO expenses (id, user_id, amount, category, date, description, auto_categorized) VALUES ($1, $2, $3, $4, $5, $6, TRUE)',
            [expenseId, bill.userId, bill.amount, 'Bills', payDate, `Payment for ${bill.name}`]
          );
        }

        return bill;
      },
      () => {
        const store = readStore();
        const idx = store.bills.findIndex((b) => b.id === id);
        if (idx === -1) return null;
        const bill = store.bills[idx];
        if (!bill.paidHistory.includes(payDate)) {
          bill.paidHistory.push(payDate);
          
          const expenseId = 'exp_auto_' + Math.random().toString(36).substr(2, 9);
          const newExpense: Expense = {
            id: expenseId,
            userId: bill.userId,
            amount: bill.amount,
            category: 'Bills',
            date: payDate,
            description: `Payment for ${bill.name}`,
            autoCategorized: true
          };
          store.expenses.push(newExpense);
        }
        writeStore(store);
        return bill;
      }
    );
  },

  deleteBill: async (id: string): Promise<boolean> => {
    return runQuery(
      async (pool) => {
        const res = await pool.query('DELETE FROM bills WHERE id = $1 RETURNING *', [id]);
        return res.rowCount !== null && res.rowCount > 0;
      },
      () => {
        const store = readStore();
        const initialLen = store.bills.length;
        store.bills = store.bills.filter((b) => b.id !== id);
        writeStore(store);
        return store.bills.length < initialLen;
      }
    );
  },

  // Chats
  getChats: async (userId: string): Promise<ChatMessage[]> => {
    return runQuery(
      async (pool) => {
        const res = await pool.query('SELECT * FROM chats WHERE user_id = $1 ORDER BY timestamp ASC', [userId]);
        return res.rows.map(mapChat);
      },
      () => {
        const store = readStore();
        return store.chats.filter((c) => c.userId === userId);
      }
    );
  },

  addChatMessage: async (msg: ChatMessage): Promise<ChatMessage> => {
    return runQuery(
      async (pool) => {
        await pool.query(
          'INSERT INTO chats (id, user_id, role, content, timestamp) VALUES ($1, $2, $3, $4, $5)',
          [msg.id, msg.userId, msg.role, msg.content, msg.timestamp]
        );
        return msg;
      },
      () => {
        const store = readStore();
        store.chats.push(msg);
        writeStore(store);
        return msg;
      }
    );
  },

  clearChats: async (userId: string): Promise<void> => {
    return runQuery(
      async (pool) => {
        await pool.query('DELETE FROM chats WHERE user_id = $1', [userId]);
      },
      () => {
        const store = readStore();
        store.chats = store.chats.filter((c) => c.userId !== userId);
        writeStore(store);
      }
    );
  }
};
