/**
 * Core Algorithm for SplitEase
 * Calculates net balances and simplifies debts between users based on a list of expenses and settlements.
 * 
 * @param {Array} expenses - Array of expense objects from MongoDB
 * @param {Array} settlements - Array of settlement objects from MongoDB
 * @returns {Array} - Array of simplified transactions { from, to, amount }
 */
export const calculateSimplifiedDebts = (expenses, settlements = []) => {
  // 1. Calculate Net Balances for each user
  const balances = {}; // { userId: netAmount }

  expenses.forEach(expense => {
    const amount = expense.amount;
    
    // Support either populated ObjectIds or raw strings
    const paidBy = expense.paidBy._id ? expense.paidBy._id.toString() : expense.paidBy.toString();

    // The person who paid gets the full amount added to their balance
    balances[paidBy] = (balances[paidBy] || 0) + amount;

    if (expense.splitType === 'exact' && expense.splits && expense.splits.length > 0) {
      expense.splits.forEach(split => {
        const participantId = split.user._id ? split.user._id.toString() : split.user.toString();
        balances[participantId] = (balances[participantId] || 0) - split.amount;
      });
    } else {
      // Fallback for Equal Splits
      const participants = expense.participants.map(p => p._id ? p._id.toString() : p.toString());
      const splitAmount = amount / participants.length;

      participants.forEach(participantId => {
        balances[participantId] = (balances[participantId] || 0) - splitAmount;
      });
    }
  });

  // 1.5 Apply Settlements to offset balances
  settlements.forEach(settlement => {
    const amount = settlement.amount;
    const fromUser = settlement.fromUser._id ? settlement.fromUser._id.toString() : settlement.fromUser.toString();
    const toUser = settlement.toUser._id ? settlement.toUser._id.toString() : settlement.toUser.toString();

    // fromUser paid the debt, so their balance goes up
    balances[fromUser] = (balances[fromUser] || 0) + amount;
    // toUser received the payment, so their balance goes down
    balances[toUser] = (balances[toUser] || 0) - amount;
  });

  // 2. Separate into Debtors and Creditors
  const debtors = [];
  const creditors = [];

  for (const [userId, balance] of Object.entries(balances)) {
    // Round to 2 decimal places to prevent floating point inaccuracies
    const roundedBalance = Math.round(balance * 100) / 100;
    
    if (roundedBalance < 0) {
      debtors.push({ userId, amount: Math.abs(roundedBalance) });
    } else if (roundedBalance > 0) {
      creditors.push({ userId, amount: roundedBalance });
    }
  }

  // Sort descending by amount to minimize transactions (greedy algorithm approach)
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  // 3. Simplify Debts
  const transactions = [];
  let d = 0; // Debtor pointer
  let c = 0; // Creditor pointer

  while (d < debtors.length && c < creditors.length) {
    const debtor = debtors[d];
    const creditor = creditors[c];

    // Find the maximum amount we can settle between these two
    const settledAmount = Math.min(debtor.amount, creditor.amount);
    const finalAmount = Math.round(settledAmount * 100) / 100;

    if (finalAmount > 0) {
      transactions.push({
        from: debtor.userId,
        to: creditor.userId,
        amount: finalAmount
      });
    }

    // Deduct the settled amount
    debtor.amount -= settledAmount;
    creditor.amount -= settledAmount;

    // Move pointers if a user's debt/credit is fully resolved (within 1 cent margin of error)
    if (Math.abs(debtor.amount) < 0.01) d++;
    if (Math.abs(creditor.amount) < 0.01) c++;
  }

  return transactions;
};
