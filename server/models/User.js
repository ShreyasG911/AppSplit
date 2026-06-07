import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: [true, 'Please add a name'],
    trim: true,
    maxlength: [50, 'Name cannot be more than 50 characters']
  },
  username: { 
    type: String, 
    unique: true, 
    sparse: true, // Allows null/undefined if registered via phone only
    trim: true 
  },
  phoneNumber: { 
    type: String, 
    unique: true,
    sparse: true, // Allows null/undefined if registered via username only
    match: [/^\+?\d{10,15}$/, 'Please add a valid phone number'],
    index: true 
  },
  password: { 
    type: String,
    // Not required because users can login via OTP
  },
  profilePicture: { 
    type: String, 
    default: '' 
  },
  groups: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Group' 
  }],
  friends: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { 
  timestamps: true 
});

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false; // Account created via OTP doesn't have a password initially
  return await bcrypt.compare(enteredPassword, this.password);
};

// Encrypt password using bcrypt
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

const User = mongoose.model('User', userSchema);
export default User;
