import express from 'express';
const router = express.Router();
import {
  addExpense,
  getGroupExpenses,
  editExpense,
  deleteExpense
} from '../controllers/expenseController.js';
import { protect } from '../middleware/authMiddleware.js';

router.route('/')
  .post(protect, addExpense);

router.route('/group/:groupId')
  .get(protect, getGroupExpenses);

router.route('/:id')
  .put(protect, editExpense)
  .delete(protect, deleteExpense);

export default router;
