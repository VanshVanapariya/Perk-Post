const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    likedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const commentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    avatarColor: {
      type: String,
      default: '#3B5BDB',
    },
    avatarUrl: {
      type: String,
      default: null,
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      maxlength: [500, 'Comment cannot exceed 500 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const pollOptionSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: [100, 'Poll option cannot exceed 100 characters'],
    },
    votes: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
  },
  { _id: true }
);

const pollSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: [300, 'Poll question cannot exceed 300 characters'],
    },
    options: {
      type: [pollOptionSchema],
      default: [],
    },
    durationHours: {
      type: Number,
      enum: [24, 72, 168],
      default: 24,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const promotionSchema = new mongoose.Schema(
  {
    appName: {
      type: String,
      required: true,
      trim: true,
      maxlength: [80, 'App/Website name cannot exceed 80 characters'],
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: [120, 'Promotion title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: [600, 'Promotion description cannot exceed 600 characters'],
    },
    buttonText: {
      type: String,
      required: true,
      trim: true,
      maxlength: [40, 'Button text cannot exceed 40 characters'],
    },
    buttonLink: {
      type: String,
      required: true,
      trim: true,
      maxlength: [500, 'Button link cannot exceed 500 characters'],
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: [40, 'Category cannot exceed 40 characters'],
    },
  },
  { _id: false }
);

const REPORT_REASONS = [
  'Spam',
  'Non Relevant Post',
  'Abuse',
  'Adult Content',
  'Scam',
  'Fake Promotion',
  'Hate Speech',
];

const reportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      enum: REPORT_REASONS,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    postType: {
      type: String,
      enum: ['post', 'poll', 'promotion'],
      default: 'post',
    },
    author: {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      username: {
        type: String,
        required: true,
        trim: true,
      },
      avatarColor: {
        type: String,
        default: '#3B5BDB',
      },
      avatarUrl: {
        type: String,
        default: null,
      },
    },
    text: {
      type: String,
      trim: true,
      maxlength: [2000, 'Post text cannot exceed 2000 characters'],
      default: '',
    },
    imageUrl: {
      type: String,
      default: null,
    },
    imagePublicId: {
      type: String,
      default: null,
    },
    poll: {
      type: pollSchema,
      default: null,
    },
    promotion: {
      type: promotionSchema,
      default: null,
    },
    // Embedded likes and comments keep the database strictly to 2 collections (users & posts)
    likes: {
      type: [likeSchema],
      default: [],
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    commentsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    sharesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    reports: {
      type: [reportSchema],
      default: [],
    },
    editedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'posts', // Explicitly pinned to keep strictly 2 collections
    timestamps: true,
  }
);

// Enforce valid content depending on postType
postSchema.pre('validate', function requireValidContent(next) {
  if (this.postType === 'poll') {
    const hasQuestion =
      this.poll && typeof this.poll.question === 'string' && this.poll.question.trim().length > 0;
    const validOptions =
      this.poll && Array.isArray(this.poll.options) ? this.poll.options.length >= 2 : false;
    if (!hasQuestion || !validOptions) {
      this.invalidate('poll', 'A poll requires a question and at least 2 options.');
    }
    return next();
  }

  if (this.postType === 'promotion') {
    if (!this.promotion || !this.promotion.title || !this.promotion.appName) {
      this.invalidate('promotion', 'Please complete the promotion fields.');
    }
    return next();
  }

  const hasText = typeof this.text === 'string' && this.text.trim().length > 0;
  const hasImage = typeof this.imageUrl === 'string' && this.imageUrl.trim().length > 0;

  if (!hasText && !hasImage) {
    this.invalidate('text', 'A post must contain text, an image, or both.');
  }
  return next();
});

// Compound indexes for fast cursor pagination and "My Posts" filtering
postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ 'author.userId': 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
module.exports.REPORT_REASONS = REPORT_REASONS;
