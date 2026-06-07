import asyncHandler from 'express-async-handler';
import User from '../models/User.js';

// @desc    Add a new friend
// @route   POST /api/users/friends
// @access  Private
const addFriend = asyncHandler(async (req, res) => {
  const { identifier } = req.body; // Can be username or phoneNumber

  if (!identifier) {
    res.status(400);
    throw new Error('Please provide a username or phone number');
  }

  // Find friend to add
  const friendToAdd = await User.findOne({
    $or: [{ username: identifier }, { phoneNumber: identifier }]
  });

  if (!friendToAdd) {
    res.status(404);
    throw new Error('This user is not present on the app, you can invite him');
  }

  // Check if trying to add self
  if (friendToAdd._id.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error('You cannot add yourself as a friend');
  }

  const currentUser = await User.findById(req.user._id);

  // Check if already friends
  if (currentUser.friends.includes(friendToAdd._id)) {
    res.status(400);
    throw new Error('User is already in your friends list');
  }

  // Add friend mutually (two-way connection)
  currentUser.friends.push(friendToAdd._id);
  await currentUser.save();

  if (!friendToAdd.friends.includes(currentUser._id)) {
    friendToAdd.friends.push(currentUser._id);
    await friendToAdd.save();
  }

  res.status(200).json({ message: 'Friend added successfully', friend: { _id: friendToAdd._id, name: friendToAdd.name, username: friendToAdd.username } });
});

// @desc    Get user's friends
// @route   GET /api/users/friends
// @access  Private
const getFriends = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('friends', 'name username phoneNumber profilePicture');
  
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  res.json(user.friends);
});

export {
  addFriend,
  getFriends
};
