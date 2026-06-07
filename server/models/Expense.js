import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  groupId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Group', 
    required: true 
  },
  title: { 
    type: String, 
    required: true 
  },
  amount: { 
    type: Number, 
    required: true 
  },
  paidBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  participants: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }],
  splitType: {
    type: String,
    enum: ['equal', 'exact'],
    default: 'equal'
  },
  splits: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    amount: { type: Number }
  }],
  date: { 
    type: Date, 
    default: Date.now 
  }
}, { 
  timestamps: true 
});

const Expense = mongoose.model('Expense', expenseSchema);
export default Expense;
