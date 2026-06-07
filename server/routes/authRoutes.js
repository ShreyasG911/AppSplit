import express from 'express';
const router = express.Router();
import { registerUser, loginUser, firebaseAuth, resetPassword, getUserProfile, updateUserProfile } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/firebase', firebaseAuth);
router.put('/reset-password', resetPassword);
router.route('/profile').get(protect, getUserProfile).put(protect, updateUserProfile);

export default router;
