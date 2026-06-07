import asyncHandler from 'express-async-handler';
import Group from '../models/Group.js';
import User from '../models/User.js';
import Expense from '../models/Expense.js';
import Settlement from '../models/Settlement.js';
import { calculateSimplifiedDebts } from '../utils/debtCalculator.js';

// @desc    Create a new group
// @route   POST /api/groups
// @access  Private
const createGroup = asyncHandler(async (req, res) => {
  const { name } = req.body;

  if (!name) {
    res.status(400);
    throw new Error('Please provide a group name');
  }

  const group = await Group.create({
    name,
    createdBy: req.user._id,
    members: [req.user._id]
  });

  // Add group to user's groups array
  await User.findByIdAndUpdate(req.user._id, { $push: { groups: group._id } });

  res.status(201).json(group);
});

// @desc    Get user's groups
// @route   GET /api/groups
// @access  Private
const getUserGroups = asyncHandler(async (req, res) => {
  const groups = await Group.find({ members: req.user._id })
    .populate('members', 'name phoneNumber profilePicture')
    .sort({ createdAt: -1 });

  res.json(groups);
});

// @desc    Get group details
// @route   GET /api/groups/:id
// @access  Private
const getGroupDetails = asyncHandler(async (req, res) => {
  const group = await Group.findById(req.params.id)
    .populate('members', 'name phoneNumber username profilePicture')
    .populate('createdBy', 'name');

  if (!group) {
    res.status(404);
    throw new Error('Group not found');
  }

  // Ensure user is part of the group
  if (!group.members.some(member => member._id.toString() === req.user._id.toString())) {
    res.status(401);
    throw new Error('Not authorized to view this group');
  }

  res.json(group);
});

// @desc    Add member to group
// @route   PUT /api/groups/:id/members
// @access  Private
const addMember = asyncHandler(async (req, res) => {
  const { phoneNumber, username } = req.body;
  const groupId = req.params.id;

  const group = await Group.findById(groupId);

  if (!group) {
    res.status(404);
    throw new Error('Group not found');
  }

  // Find user to add
  let userToAdd;
  if (phoneNumber) {
    userToAdd = await User.findOne({ phoneNumber });
  } else if (username) {
    userToAdd = await User.findOne({ username });
  }

  if (!userToAdd) {
    res.status(404);
    throw new Error('This user is not present on the app you can invite him');
  }

  // Check if already a member
  if (group.members.includes(userToAdd._id)) {
    res.status(400);
    throw new Error('User is already a member of this group');
  }

  // Add to group
  group.members.push(userToAdd._id);
  await group.save();

  // Add group to user
  if (!userToAdd.groups.includes(group._id)) {
    userToAdd.groups.push(group._id);
  }

  // Auto-add to explicit friend list (mutual)
  const currentUser = await User.findById(req.user._id);
  if (!currentUser.friends.includes(userToAdd._id) && currentUser._id.toString() !== userToAdd._id.toString()) {
    currentUser.friends.push(userToAdd._id);
    await currentUser.save();
  }
  if (!userToAdd.friends.includes(currentUser._id) && currentUser._id.toString() !== userToAdd._id.toString()) {
    userToAdd.friends.push(currentUser._id);
  }

  await userToAdd.save();

  const updatedGroup = await Group.findById(groupId).populate('members', 'name phoneNumber username profilePicture');
  res.json(updatedGroup);
});

// @desc    Remove member from group
// @route   DELETE /api/groups/:id/members/:userId
// @access  Private
const removeMember = asyncHandler(async (req, res) => {
  const groupId = req.params.id;
  const userIdToRemove = req.params.userId;

  const group = await Group.findById(groupId);

  if (!group) {
    res.status(404);
    throw new Error('Group not found');
  }

  // Only creator or the user themselves can remove
  if (group.createdBy.toString() !== req.user._id.toString() && req.user._id.toString() !== userIdToRemove) {
    res.status(401);
    throw new Error('Not authorized to remove this member');
  }

  // Cannot remove creator
  if (group.createdBy.toString() === userIdToRemove) {
    res.status(400);
    throw new Error('Cannot remove the creator of the group');
  }

  // Remove from group
  group.members = group.members.filter(id => id.toString() !== userIdToRemove);
  await group.save();

  // Remove group from user
  await User.findByIdAndUpdate(userIdToRemove, { $pull: { groups: groupId } });

  const updatedGroup = await Group.findById(groupId).populate('members', 'name phoneNumber username profilePicture');
  res.json(updatedGroup);
});

// @desc    Calculate simplified debts for a group
// @route   GET /api/groups/:id/balances
// @access  Private
const calculateGroupBalances = asyncHandler(async (req, res) => {
  const groupId = req.params.id;

  const group = await Group.findById(groupId);

  if (!group) {
    res.status(404);
    throw new Error('Group not found');
  }

  // Ensure user is part of the group
  if (!group.members.includes(req.user._id)) {
    res.status(401);
    throw new Error('Not authorized to view balances for this group');
  }

  // Fetch all expenses for the group
  const expenses = await Expense.find({ groupId });

  // Fetch all settlements for the group
  const settlements = await Settlement.find({ groupId });

  // Calculate transactions
  const transactions = calculateSimplifiedDebts(expenses, settlements);

  // Map user IDs to Names for a cleaner frontend response
  const users = await User.find({ _id: { $in: group.members } }).select('name profilePicture');
  const userMap = {};
  users.forEach(u => { userMap[u._id.toString()] = { name: u.name, profilePicture: u.profilePicture }; });

  const enrichedTransactions = transactions.map(t => ({
    from: t.from,
    fromName: userMap[t.from]?.name || 'Unknown',
    fromProfilePic: userMap[t.from]?.profilePicture || '',
    to: t.to,
    toName: userMap[t.to]?.name || 'Unknown',
    toProfilePic: userMap[t.to]?.profilePicture || '',
    amount: t.amount
  }));

  res.json(enrichedTransactions);
});

// @desc    Delete a group
// @route   DELETE /api/groups/:id
// @access  Private
const deleteGroup = asyncHandler(async (req, res) => {
  const groupId = req.params.id;
  const group = await Group.findById(groupId);

  if (!group) {
    res.status(404);
    throw new Error('Group not found');
  }

  // Only creator can delete
  if (group.createdBy.toString() !== req.user._id.toString()) {
    res.status(401);
    throw new Error('Only the group creator can delete this group');
  }

  // Fetch expenses and settlements
  const expenses = await Expense.find({ groupId });
  const settlements = await Settlement.find({ groupId });

  // Check if debts exist
  const transactions = calculateSimplifiedDebts(expenses, settlements);
  if (transactions.length > 0) {
    res.status(400);
    throw new Error('Cannot delete group. There are unsettled balances among members.');
  }

  // Cascade delete
  await Expense.deleteMany({ groupId });
  await Settlement.deleteMany({ groupId });
  
  // Remove group from all members
  await User.updateMany(
    { _id: { $in: group.members } },
    { $pull: { groups: groupId } }
  );

  await Group.findByIdAndDelete(groupId);

  res.json({ message: 'Group removed successfully' });
});

export {
  createGroup,
  getUserGroups,
  getGroupDetails,
  addMember,
  removeMember,
  calculateGroupBalances,
  deleteGroup
};
