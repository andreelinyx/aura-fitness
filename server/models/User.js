/*
citation: angular-to-do example code (angular-to-do/server/models/User.js)
*/

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      maxlength: 100
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
    },
    fullName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters']
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },
    auraPoints: {
      type: Number,
      default: 0
    },
    isEnabled: {
      type: Boolean,
      default: true
    },
    heightCm: Number,
    weightKg: Number,
    goalWeightKg: Number,
    unitSystem:{
      type: String,
      enum: ['metric', 'imperial'],
      default: 'metric'
    },
    age: Number,
    sex: String,
    profileImageUrl: {
      type: String,
      default: ''
    }, 
    profileVisibility: {
      type: String,
      enum: ['private', 'public'],
      default: 'private'
    }
  },
  { timestamps: true }
);

// ---------------------------------------------------------------------------
// Hash password before save
// ---------------------------------------------------------------------------
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  if (!String(this.password).startsWith('$2')) {
    this.password = await bcrypt.hash(String(this.password), SALT_ROUNDS);
  }
});

// ---------------------------------------------------------------------------
// Instance method – compare candidate password with hash
// ---------------------------------------------------------------------------
userSchema.methods.comparePassword = async function (candidatePassword) {
  const storedPassword = String(this.password || '');

  return bcrypt.compare(String(candidatePassword || ''), storedPassword);
};

// ---------------------------------------------------------------------------
// Set plain password and let pre-save hook hash it later **
// ---------------------------------------------------------------------------
userSchema.methods.setPassword = function (plainPassword) {
  this.password = plainPassword;
};

// ---------------------------------------------------------------------------
// Strip password from JSON output
// ---------------------------------------------------------------------------
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};


module.exports = mongoose.model('User', userSchema);