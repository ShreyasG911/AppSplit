import express from 'express';
const router = express.Router();
import { createSettlement, getGroupSettlements } from '../controllers/settlementController.js';
import { protect } from '../middleware/authMiddleware.js';

router.route('/')
  .post(protect, createSettlement);

router.route('/group/:groupId')
  .get(protect, getGroupSettlements);

export default router;
