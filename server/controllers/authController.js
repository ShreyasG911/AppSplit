import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import admin from '../config/firebase.js';

// Generate Custom JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'secret123', {
    expiresIn: '30d',
  });
};

// @desc    Register a new user with Password
// @route   POST /api/auth/register
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
  const { name, username, password, phoneNumber } = req.body;

  if (!name || !username || !password) {
    res.status(400);
    throw new Error('Please add required fields: name, username, password');
  }

  const userExists = await User.findOne({ username });
  if (userExists) {
    res.status(400);
    throw new Error('Username already exists');
  }

  const user = await User.create({
    name,
    username,
    password,
    phoneNumber
  });

  if (user) {
    res.status(201).json({
      _id: user.id,
      name: user.name,
      username: user.username,
      phoneNumber: user.phoneNumber,
      token: generateToken(user._id),
    });
  } else {
    res.status(400);
    throw new Error('Invalid user data');
  }
});

// @desc    Authenticate user with Password
// @route   POST /api/auth/login
// @access  Public
const loginUser = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    res.status(400);
    throw new Error('Please provide username/phone and password');
  }

  const user = await User.findOne({
    $or: [{ username: identifier }, { phoneNumber: identifier }]
  });

  if (user && (await user.matchPassword(password))) {
    res.json({
      _id: user.id,
      name: user.name,
      username: user.username,
      phoneNumber: user.phoneNumber,
      token: generateToken(user._id),
    });
  } else {
    res.status(401);
    throw new Error('Invalid credentials');
  }
});

// @desc    Authenticate user with Firebase OTP Token
// @route   POST /api/auth/firebase
// @access  Public
const firebaseAuth = asyncHandler(async (req, res) => {
  const { firebaseToken, name } = req.body;

  if (!firebaseToken) {
    res.status(400);
    throw new Error('Firebase token is required');
  }

  if (!admin.apps.length) {
    res.status(500);
    throw new Error('Firebase Admin not initialized on server');
  }

  try {
    // Verify the Firebase ID Token
    const decodedToken = await admin.auth().verifyIdToken(firebaseToken);
    const phoneNumber = decodedToken.phone_number;

    if (!phoneNumber) {
      res.status(400);
      throw new Error('Token does not contain a phone number');
    }

    // Check if user exists in DB
    let user = await User.findOne({ phoneNumber });

    // Auto-register if doesn't exist
    if (!user) {
      user = await User.create({
        name: name || `User_${phoneNumber.slice(-4)}`,
        phoneNumber,
      });
    }

    // Send back our custom JWT
    res.json({
      _id: user.id,
      name: user.name,
      username: user.username,
      phoneNumber: user.phoneNumber,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error('Firebase Auth Error:', error);
    res.status(401);
    throw new Error('Invalid Firebase token');
  }
});

// @desc    Reset password using username and phone number
// @route   PUT /api/auth/reset-password
// @access  Public
const resetPassword = asyncHandler(async (req, res) => {
  const { username, phoneNumber, newPassword } = req.body;

  if (!username || !phoneNumber || !newPassword) {
    res.status(400);
    throw new Error('Please provide username, phone number, and new password');
  }

  const user = await User.findOne({ username, phoneNumber });

  if (!user) {
    res.status(401);
    throw new Error('Verification failed. Invalid username or phone number.');
  }

  // Hash new password
  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(newPassword, salt);
  
  await user.save();

  res.status(200).json({ message: 'Password reset successful' });
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (user) {
    if (req.body.username && req.body.username !== user.username) {
      const usernameExists = await User.findOne({ username: req.body.username });
      if (usernameExists) {
        res.status(400);
        throw new Error('Username already taken');
      }
      user.username = req.body.username;
    }

    user.name = req.body.name || user.name;

    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(req.body.password, salt);
    }

    const updatedUser = await user.save();

    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      username: updatedUser.username,
      phoneNumber: updatedUser.phoneNumber,
      profilePicture: updatedUser.profilePicture,
      token: generateToken(updatedUser._id)
    });
  } else {
    res.status(404);
    throw new Error('User not found');
  }
});

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (user) {
    res.json({
      _id: user._id,
      name: user.name,
      username: user.username,
      phoneNumber: user.phoneNumber,
      profilePicture: user.profilePicture,
    });
  } else {
    res.status(404);
    throw new Error('User not found');
  }
});

export {
  registerUser,
  loginUser,
  firebaseAuth,
  resetPassword,
  updateUserProfile,
  getUserProfile
};
