import express from 'express';
import { addFriend, getFriends } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/friends').get(protect, getFriends).post(protect, addFriend);

export default router;
