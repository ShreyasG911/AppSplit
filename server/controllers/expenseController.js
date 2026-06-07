import asyncHandler from 'express-async-handler';
import Expense from '../models/Expense.js';
import Group from '../models/Group.js';

// @desc    Add a new expense
// @route   POST /api/expenses
// @access  Private
const addExpense = asyncHandler(async (req, res) => {
  const { title, amount, paidBy, participants, groupId, date, splitType, splits } = req.body;

  if (!title || !amount || !paidBy || !participants || !groupId) {
    res.status(400);
    throw new Error('Please provide all required fields');
  }

  // Check if group exists
  const group = await Group.findById(groupId);
  if (!group) {
    res.status(404);
    throw new Error('Group not found');
  }

  // Check if user is a member of the group
  if (!group.members.includes(req.user._id)) {
    res.status(401);
    throw new Error('Not authorized to add expense to this group');
  }

  if (splitType === 'exact') {
    if (!splits || splits.length === 0) {
      res.status(400);
      throw new Error('Exact splits require a splits array');
    }
    
    // Calculate total of custom amounts and ensure it matches the expense amount exactly
    const totalSplitAmount = splits.reduce((sum, split) => sum + Number(split.amount), 0);
    if (Math.abs(totalSplitAmount - amount) > 0.01) {
      res.status(400);
      throw new Error(`The exact amounts (₹${totalSplitAmount.toFixed(2)}) must perfectly match the total expense amount (₹${amount.toFixed(2)})`);
    }
  }

  // Create expense
  const expense = await Expense.create({
    title,
    amount,
    paidBy,
    participants,
    splitType: splitType || 'equal',
    splits: splits || [],
    groupId,
    date: date || Date.now()
  });

  const populatedExpense = await Expense.findById(expense._id)
    .populate('paidBy', 'name profilePicture')
    .populate('participants', 'name profilePicture');

  res.status(201).json(populatedExpense);
});

// @desc    Get all expenses for a group
// @route   GET /api/expenses/group/:groupId
// @access  Private
const getGroupExpenses = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  // Check if group exists and user is a member
  const group = await Group.findById(groupId);
  if (!group) {
    res.status(404);
    throw new Error('Group not found');
  }

  if (!group.members.includes(req.user._id)) {
    res.status(401);
    throw new Error('Not authorized to view expenses for this group');
  }

  const expenses = await Expense.find({ groupId })
    .populate('paidBy', 'name profilePicture')
    .populate('participants', 'name profilePicture')
    .sort({ date: -1, createdAt: -1 });

  res.json(expenses);
});

// @desc    Edit an expense
// @route   PUT /api/expenses/:id
// @access  Private
const editExpense = asyncHandler(async (req, res) => {
  const { title, amount, paidBy, participants, date } = req.body;
  const expenseId = req.params.id;

  const expense = await Expense.findById(expenseId);

  if (!expense) {
    res.status(404);
    throw new Error('Expense not found');
  }

  // Check if user is the one who paid or part of the group (simplifying auth logic here: only paidBy or group creator should edit, but allowing any participant for MVP)
  const group = await Group.findById(expense.groupId);
  if (!group.members.includes(req.user._id)) {
    res.status(401);
    throw new Error('Not authorized to edit this expense');
  }

  // Update expense
  expense.title = title || expense.title;
  expense.amount = amount || expense.amount;
  expense.paidBy = paidBy || expense.paidBy;
  expense.participants = participants || expense.participants;
  if (date) expense.date = date;

  const updatedExpense = await expense.save();

  const populatedExpense = await Expense.findById(updatedExpense._id)
    .populate('paidBy', 'name profilePicture')
    .populate('participants', 'name profilePicture');

  res.json(populatedExpense);
});

// @desc    Delete an expense
// @route   DELETE /api/expenses/:id
// @access  Private
const deleteExpense = asyncHandler(async (req, res) => {
  const expenseId = req.params.id;

  const expense = await Expense.findById(expenseId);

  if (!expense) {
    res.status(404);
    throw new Error('Expense not found');
  }

  // Check authorization - must be the person who paid it, or group creator
  const group = await Group.findById(expense.groupId);
  if (expense.paidBy.toString() !== req.user._id.toString() && group.createdBy.toString() !== req.user._id.toString()) {
    res.status(401);
    throw new Error('Not authorized to delete this expense');
  }

  await Expense.findByIdAndDelete(expenseId);

  res.json({ message: 'Expense removed successfully' });
});

export {
  addExpense,
  getGroupExpenses,
  editExpense,
  deleteExpense
};
