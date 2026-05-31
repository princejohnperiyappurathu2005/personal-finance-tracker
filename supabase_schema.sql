-- SUPABASE POSTGRESQL SCHEMA FOR PERSONAL FINANCE MANAGER
-- Copy-paste this entire script into your Supabase SQL Editor (Dashboard > SQL Editor > New Query)
-- Then click "Run" to set up your tables and seed default data.

-- 1. Enable any required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Drop existing tables if they exist (for a clean reset)
DROP TABLE IF EXISTS chats CASCADE;
DROP TABLE IF EXISTS bills CASCADE;
DROP TABLE IF EXISTS goals CASCADE;
DROP TABLE IF EXISTS expenses CASCADE;
DROP TABLE IF EXISTS incomes CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 3. Create Users table
CREATE TABLE users (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  avatar TEXT,
  monthly_budget NUMERIC DEFAULT 25000,
  password_hash VARCHAR(255) NOT NULL
);

-- 4. Create Incomes table
CREATE TABLE incomes (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  category VARCHAR(100) NOT NULL,
  date VARCHAR(10) NOT NULL,  -- Format: YYYY-MM-DD
  description TEXT
);

-- 5. Create Expenses table
CREATE TABLE expenses (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  category VARCHAR(100) NOT NULL,
  date VARCHAR(10) NOT NULL,  -- Format: YYYY-MM-DD
  description TEXT,
  auto_categorized BOOLEAN DEFAULT FALSE
);

-- 6. Create Goals (Savings Goals) table
CREATE TABLE goals (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  target_amount NUMERIC NOT NULL,
  current_amount NUMERIC DEFAULT 0,
  category VARCHAR(100),
  date VARCHAR(10) NOT NULL,  -- Format: YYYY-MM-DD
  suggestion TEXT
);

-- 7. Create Bills table
CREATE TABLE bills (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  amount NUMERIC NOT NULL,
  due_date VARCHAR(10) NOT NULL,  -- Format: YYYY-MM-DD
  recurring BOOLEAN DEFAULT FALSE,
  reminder_preference VARCHAR(100) DEFAULT '1-day-before',
  paid_history TEXT[] DEFAULT '{}'::TEXT[]
);

-- 8. Create Chats (AI Chat conversations) table
CREATE TABLE chats (
  id VARCHAR(50) PRIMARY KEY,
  user_id VARCHAR(50) REFERENCES users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL,
  content TEXT NOT NULL,
  timestamp VARCHAR(30) NOT NULL
);

-- 9. Seed Default App Data (Matches the default demo account configuration)
-- Primary demo user: princejohnperiyappurathu2005@gmail.com
INSERT INTO users (id, name, email, avatar, monthly_budget, password_hash)
VALUES (
  'user_prince',
  'Prince John',
  'princejohnperiyappurathu2005@gmail.com',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
  25000,
  'e10adc3949ba59abbe56e057f20f883e' -- MD5 hash of '123456'
) ON CONFLICT (id) DO NOTHING;

-- Seed Incomes
INSERT INTO incomes (id, user_id, amount, category, date, description) VALUES
('inc_1', 'user_prince', 75000, 'Salary', '2026-05-01', 'Monthly Software Engineer Salary'),
('inc_2', 'user_prince', 12500, 'Freelance', '2026-05-15', 'Landing Page UI design project'),
('inc_3', 'user_prince', 2000, 'Investment', '2026-05-20', 'Mutual Fund dividend payout')
ON CONFLICT (id) DO NOTHING;

-- Seed Expenses
INSERT INTO expenses (id, user_id, amount, category, date, description, auto_categorized) VALUES
('exp_1', 'user_prince', 15400, 'Rent', '2026-05-02', 'Co-living apartment rent', FALSE),
('exp_2', 'user_prince', 1200, 'Food', '2026-05-05', 'KFC Dinner with team', TRUE),
('exp_3', 'user_prince', 3200, 'Shopping', '2026-05-08', 'Nike Air Max shoes purchase', TRUE),
('exp_4', 'user_prince', 1500, 'Bills', '2026-05-10', 'Broadband Fiber Internet connection', FALSE),
('exp_5', 'user_prince', 450, 'Entertainment', '2026-05-12', 'Netflix Premium monthly plan', TRUE),
('exp_6', 'user_prince', 850, 'Travel', '2026-05-18', 'Uber premium ride to office', TRUE),
('exp_7', 'user_prince', 2500, 'Shopping', '2026-05-22', 'Zara brand cotton shirt', TRUE),
('exp_8', 'user_prince', 3500, 'Investment', '2026-05-25', 'Monthly Index Fund SIP', FALSE),
('exp_9', 'user_prince', 600, 'Food', '2026-05-28', 'Delicious lunch thali at Royal Cafe', FALSE),
('exp_10', 'user_prince', 1800, 'Health', '2026-05-29', 'Multivitamins & health supplements', FALSE)
ON CONFLICT (id) DO NOTHING;

-- Seed Savings Goals
INSERT INTO goals (id, user_id, name, target_amount, current_amount, category, date, suggestion) VALUES
('goal_1', 'user_prince', 'MacBook Pro M4', 180000, 75000, 'Laptop', '2026-12-15', 'Save ₹15,000 per month for the remaining 7 months to afford.'),
('goal_2', 'user_prince', 'Java Adventure Bike', 140000, 50000, 'Bike', '2026-10-01', 'Set aside key bonuses of freelancer projects to accelerate progress.'),
('goal_3', 'user_prince', 'Emergency Fund', 100000, 85000, 'Savings', '2026-08-31', 'Almost completed! Keep savings on high-yield accounts.')
ON CONFLICT (id) DO NOTHING;

-- Seed bills
INSERT INTO bills (id, user_id, name, amount, due_date, recurring, reminder_preference, paid_history) VALUES
('bill_1', 'user_prince', 'Apartment Electricity Bill', 3200, '2026-06-05', TRUE, '2-days-before', ARRAY['2026-05-02']),
('bill_2', 'user_prince', 'Airtel Broadband Internet', 1199, '2026-06-12', TRUE, '1-day-before', ARRAY['2026-05-10']),
('bill_3', 'user_prince', 'AWS Cloud Server Hosting', 4500, '2026-06-02', TRUE, '2-days-before', ARRAY[]::TEXT[])
ON CONFLICT (id) DO NOTHING;

-- Seed initial chats greeting
INSERT INTO chats (id, user_id, role, content, timestamp) VALUES
('chat_init', 'user_prince', 'assistant', 'Hello Prince! I am your AI Finance Assistant. Ask me anything about your current expenses, savings progress, budgets, or get customized plans!', '2026-05-31T06:00:00Z')
ON CONFLICT (id) DO NOTHING;
