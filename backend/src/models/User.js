const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const pointHistoryItemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['register', 'post', 'like', 'comment', 'redeem', 'profile'],
      required: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    amount: {
      type: Number,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    avatarColor: {
      type: String,
      default: '#3B5BDB',
    },
    avatarUrl: {
      type: String,
      default: null,
    },
    avatarPublicId: {
      type: String,
      default: null,
    },
    points: {
      type: Number,
      default: 50,
      min: 0,
    },
    totalPointsEarned: {
      type: Number,
      default: 50,
      min: 0,
    },
    walletBalance: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastDailyPostDate: {
      type: String,
      default: null,
    },
    avatarBonusClaimed: {
      type: Boolean,
      default: false,
    },
    // Embedded point transaction log (keeps strictly 2 MongoDB collections: users & posts)
    pointHistory: {
      type: [pointHistoryItemSchema],
      default: [],
    },
    following: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    followers: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
  },
  {
    collection: 'users', // Explicitly pinned to keep strictly 2 collections
    timestamps: true,
  }
);

// Unique indexes (case-insensitive for username so "Alice" and "alice" cannot collide)
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

// Hash password before saving whenever it is new or modified
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

/**
 * Compare plaintext candidate password against stored bcrypt hash.
 * @param {string} candidatePassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Return a safe public user object without sensitive fields.
 */
userSchema.methods.toSafeObject = function toSafeObject() {
  const points = typeof this.points === 'number' ? this.points : 0;
  const following = Array.isArray(this.following) ? this.following.map((id) => id.toString()) : [];
  const followers = Array.isArray(this.followers) ? this.followers : [];
  return {
    _id: this._id,
    username: this.username,
    email: this.email,
    avatarColor: this.avatarColor,
    avatarUrl: this.avatarUrl || null,
    points,
    totalPointsEarned:
      typeof this.totalPointsEarned === 'number' ? this.totalPointsEarned : points,
    walletBalance: typeof this.walletBalance === 'number' ? Number(this.walletBalance.toFixed(2)) : 0,
    following,
    followingCount: following.length,
    followersCount: followers.length,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
