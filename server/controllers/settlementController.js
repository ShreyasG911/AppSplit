import asyncHandler from 'express-async-handler';
import Settlement from '../models/Settlement.js';
import Group from '../models/Group.js';

// @desc    Create a settlement (full or partial)
// @route   POST /api/settlements
// @access  Private
const createSettlement = asyncHandler(async (req, res) => {
  const { toUser, amount, groupId } = req.body;
  const fromUser = req.user._id;

  if (!toUser || !amount || !groupId) {
    res.status(400);
    throw new Error('Please provide all required fields');
  }

  const group = await Group.findById(groupId);
  if (!group || !group.members.includes(fromUser)) {
    res.status(401);
    throw new Error('Not authorized for this group');
  }

  const settlement = await Settlement.create({
    fromUser,
    toUser,
    amount,
    groupId
  });

  const populatedSettlement = await Settlement.findById(settlement._id)
    .populate('fromUser', 'name profilePicture')
    .populate('toUser', 'name profilePicture');

  res.status(201).json(populatedSettlement);
});

// @desc    Get group settlement history
// @route   GET /api/settlements/group/:groupId
// @access  Private
const getGroupSettlements = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  const group = await Group.findById(groupId);
  if (!group || !group.members.includes(req.user._id)) {
    res.status(401);
    throw new Error('Not authorized to view settlements for this group');
  }

  const settlements = await Settlement.find({ groupId })
    .populate('fromUser', 'name profilePicture')
    .populate('toUser', 'name profilePicture')
    .sort({ createdAt: -1 });

  res.json(settlements);
});

export { createSettlement, getGroupSettlements };
