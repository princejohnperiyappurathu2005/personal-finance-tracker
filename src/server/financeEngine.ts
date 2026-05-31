import { Income, Expense, SavingsGoal, Bill, FinancialHealthScore, FinancialInsight } from '../types';

export function calculateFinancialHealth(
  incomes: Income[],
  expenses: Expense[],
  goals: SavingsGoal[],
  bills: Bill[],
  monthlyBudget: number = 25000
): FinancialHealthScore {
  const totalIncome = incomes.reduce((sum, inc) => sum + inc.amount, 0);
  const totalExpense = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;

  let score = 50; // Starting baseline
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const recommendations: string[] = [];

  // 1. Savings Rate Point system (Max 30 points)
  if (savingsRate >= 30) {
    score += 30;
    strengths.push(`Stellar savings rate! You are saving ${savingsRate.toFixed(0)}% of your income.`);
  } else if (savingsRate >= 15) {
    score += 15;
    strengths.push(`Healthy savings habits. Saving ${savingsRate.toFixed(0)}% of your income.`);
  } else if (savingsRate > 0) {
    score += 5;
    weaknesses.push(`Low savings rate (${savingsRate.toFixed(0)}%). Try saving at least 15%.`);
    recommendations.push('Create a dedicated savings transfer immediately upon receiving your salary.');
  } else {
    score -= 15;
    weaknesses.push('Negative cash flow (spending exceeds income). This leads to debt.');
    recommendations.push('Pause all discretionary shopping and entertainment expenses immediately.');
  }

  // 2. Spending Habits / Budget limits (Max 25 points)
  if (totalExpense <= monthlyBudget) {
    score += 25;
    strengths.push(`Great budget discipline. Total monthly spend is within your ₹${monthlyBudget} budget.`);
  } else {
    score -= 15;
    weaknesses.push(`Budget overrun. Overspent budget of ₹${monthlyBudget} by ₹${(totalExpense - monthlyBudget).toFixed(0)}.`);
    recommendations.push(`Reduce dining out and shopping to fit your ₹${monthlyBudget} monthly budget.`);
  }

  // 3. Category distribution (Max 20 points)
  const categoryMap: Record<string, number> = {};
  expenses.forEach(e => {
    categoryMap[e.category] = (categoryMap[e.category] || 0) + e.amount;
  });

  const shoppingAndEating = (categoryMap['Shopping'] || 0) + (categoryMap['Food'] || 0);
  const shoppingPercent = totalExpense > 0 ? ((categoryMap['Shopping'] || 0) / totalExpense) * 100 : 0;
  const foodPercent = totalExpense > 0 ? ((categoryMap['Food'] || 0) / totalExpense) * 100 : 0;

  if (shoppingPercent > 25) {
    score -= 10;
    weaknesses.push(`High non-essential shopping: ${shoppingPercent.toFixed(0)}% of all expenses.`);
    recommendations.push('Implement a 48-hour cool-down policy before checkout on Amazon/Zara.');
  }
  if (foodPercent > 20) {
    score -= 5;
    weaknesses.push(`High food budget: ${foodPercent.toFixed(0)}% of all expenses.`);
    recommendations.push('Prepare lunch at home at least 3 days a week.');
  }
  if (shoppingAndEating < totalExpense * 0.3) {
    score += 10;
    strengths.push('Excellent restraint on impulsive food and retail expenses.');
  }

  // 4. Bills payment and upcoming due dates (Max 15 points)
  const isOverdue = bills.some(b => {
    const isDuePassed = new Date(b.dueDate).getTime() < new Date().getTime();
    const currentMonth = new Date().toISOString().slice(0, 7); // e.g., '2026-05'
    const isPaidThisMonth = b.paidHistory.some(p => p.startsWith(currentMonth) || p === b.dueDate);
    return isDuePassed && !isPaidThisMonth;
  });

  if (isOverdue) {
    score -= 20;
    weaknesses.push('You have overdue upcoming bills. This damages your financial standing.');
    recommendations.push('Pay off due utility bills instantly to avoid penalty charges.');
  } else {
    score += 15;
    strengths.push('No overdue bills! Highly consistent payment history.');
  }

  // 5. Goal progress (Max 10 points)
  if (goals.length > 0) {
    const totalGoalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
    const totalGoalCurrent = goals.reduce((sum, g) => sum + g.currentAmount, 0);
    const overallProgress = totalGoalTarget > 0 ? (totalGoalCurrent / totalGoalTarget) : 0;
    
    if (overallProgress > 0.4) {
      score += 10;
      strengths.push(`Active savings goals are ${ (overallProgress * 100).toFixed(0) }% funded.`);
    } else {
      score += 5;
      recommendations.push('Set up automated auto-deposits to reach active savings targets faster.');
    }
  }

  // Bound score strictly between 0 and 100
  score = Math.max(0, Math.min(100, score));

  return {
    score,
    strengths: strengths.length > 0 ? strengths : ['Stable financial base'],
    weaknesses: weaknesses.length > 0 ? weaknesses : ['No major issues detected'],
    recommendations: recommendations.length > 0 ? recommendations : ['Continue maintaining your current saving and spending patterns.']
  };
}

export function generateInsights(
  incomes: Record<string, any>[],
  expenses: Record<string, any>[],
  goals: Record<string, any>[],
  bills: Record<string, any>[]
): FinancialInsight[] {
  const insights: FinancialInsight[] = [];
  const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);
  const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);

  // General Income vs Expense State
  if (totalExpense > totalIncome && totalIncome > 0) {
    insights.push({
      id: 'ins_1',
      type: 'warning',
      title: 'Deficit Alert',
      description: `Your spending this month (₹${totalExpense}) exceeds your earnings (₹${totalIncome}) by ₹${totalExpense - totalIncome}. Try cutting discretionary items.`
    });
  } else if (totalIncome > 0) {
    const pct = ((totalIncome - totalExpense) / totalIncome) * 100;
    if (pct > 30) {
      insights.push({
        id: 'ins_1',
        type: 'success',
        title: 'Outstanding Savings',
        description: `You saved a massive ₹${totalIncome - totalExpense} (${pct.toFixed(0)}%) of your earnings. You are in a secure position.`
      });
    } else {
      insights.push({
        id: 'ins_1',
        type: 'info',
        title: 'Steady Cashflow',
        description: `You have successfully saved ${pct.toFixed(0)}% of your earnings. Increase it to 20% to reach targets quicker.`
      });
    }
  }

  // Category specific warning
  const catSums: Record<string, number> = {};
  expenses.forEach(e => {
    catSums[e.category] = (catSums[e.category] || 0) + e.amount;
  });

  if (catSums['Food'] && totalExpense > 0 && catSums['Food'] > totalExpense * 0.25) {
    insights.push({
      id: 'ins_food',
      type: 'warning',
      title: 'Food budget warning',
      description: `KFC & dining expenses are high, representing ${(catSums['Food'] / totalExpense * 100).toFixed(0)}% of your total outlays. Try preparing standard meals at home.`
    });
  }

  if (catSums['Shopping'] && totalExpense > 0 && catSums['Shopping'] > totalExpense * 0.25) {
    insights.push({
      id: 'ins_shop',
      type: 'warning',
      title: 'Impulsive shopping alert',
      description: `Shopping represents ${(catSums['Shopping'] / totalExpense * 100).toFixed(0)}% of your budget. Try delaying purchases by 48 hours.`
    });
  }

  // Upcoming due dates
  const today = new Date();
  const next3Days = new Date();
  next3Days.setDate(today.getDate() + 3);

  bills.forEach(b => {
    const dueDate = new Date(b.dueDate);
    const currentMonth = today.toISOString().slice(0, 7);
    const isPaid = b.paidHistory.some((p: string) => p.startsWith(currentMonth) || p === b.dueDate);
    
    if (!isPaid && dueDate >= today && dueDate <= next3Days) {
      const diffTime = Math.abs(dueDate.getTime() - today.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      insights.push({
        id: `ins_bill_${b.id}`,
        type: 'warning',
        title: 'Upcoming Bill Due',
        description: `Your subscription or utility '${b.name}' for ₹${b.amount} is due in ${diffDays} day(s) on ${b.dueDate}.`
      });
    }
  });

  // Goal Progress
  goals.forEach(g => {
    const progress = g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0;
    if (progress >= 85 && progress < 100) {
      insights.push({
        id: `ins_goal_${g.id}`,
        type: 'success',
        title: 'Goal Near Completion!',
        description: `Your goal '${g.name}' is ${progress.toFixed(0)}% funded! You need only ₹${g.targetAmount - g.currentAmount} more.`
      });
    }
  });

  return insights;
}

export function offlineClassifyCategory(text: string): string {
  const t = text.toLowerCase();
  
  // Keyword mapping lookup
  if (t.includes('kfc') || t.includes('food') || t.includes('mcdonald') || t.includes('dinner') || t.includes('lunch') || t.includes('breakfast') || t.includes('restaurant') || t.includes('starbucks') || t.includes('swiggy') || t.includes('zomato') || t.includes('grocery') || t.includes('cafe')) {
    return 'Food';
  }
  if (t.includes('uber') || t.includes('ride') || t.includes('cab') || t.includes('travel') || t.includes('flight') || t.includes('ola') || t.includes('metro') || t.includes('train') || t.includes('fuel') || t.includes('petrol') || t.includes('bus') || t.includes('parking')) {
    return 'Travel';
  }
  if (t.includes('amazon') || t.includes('zara') || t.includes('shopping') || t.includes('myntra') || t.includes('flipkart') || t.includes('clother') || t.includes('shoes') || t.includes('shirt') || t.includes('jacket') || t.includes('mall')) {
    return 'Shopping';
  }
  if (t.includes('netflix') || t.includes('spotify') || t.includes('prime') || t.includes('disney') || t.includes('movie') || t.includes('game') || t.includes('entertainment') || t.includes('cinema') || t.includes('stream') || t.includes('ticket')) {
    return 'Entertainment';
  }
  if (t.includes('electricity') || t.includes('bill') || t.includes('utility') || t.includes('broadband') || t.includes('recharge') || t.includes('wifi') || t.includes('water') || t.includes('gas') || t.includes('invoice')) {
    return 'Bills';
  }
  if (t.includes('rent') || t.includes('landlord') || t.includes('maintenance') || t.includes('hostel') || t.includes('co-living') || t.includes('apartment')) {
    return 'Rent';
  }
  if (t.includes('college') || t.includes('tuition') || t.includes('books') || t.includes('education') || t.includes('school') || t.includes('course') || t.includes('udemy') || t.includes('coursera')) {
    return 'Education';
  }
  if (t.includes('health') || t.includes('doctor') || t.includes('pharmacy') || t.includes('medicine') || t.includes('clinic') || t.includes('hospital') || t.includes('vitamin') || t.includes('gym')) {
    return 'Health';
  }
  if (t.includes('investment') || t.includes('stock') || t.includes('mutual fund') || t.includes('sip') || t.includes('crypto' ) || t.includes('shares') || t.includes('gold')) {
    return 'Investment';
  }
  return 'Others';
}
