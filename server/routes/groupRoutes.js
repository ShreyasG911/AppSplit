import express from 'express';
const router = express.Router();
import {
  createGroup,
  getUserGroups,
  getGroupDetails,
  addMember,
  removeMember,
  calculateGroupBalances,
  deleteGroup
} from '../controllers/groupController.js';
import { protect } from '../middleware/authMiddleware.js';

router.route('/')
  .post(protect, createGroup)
  .get(protect, getUserGroups);

router.route('/:id')
  .get(protect, getGroupDetails)
  .delete(protect, deleteGroup);

router.route('/:id/balances')
  .get(protect, calculateGroupBalances);

router.route('/:id/members')
  .put(protect, addMember);

router.route('/:id/members/:userId')
  .delete(protect, removeMember);

export default router;
