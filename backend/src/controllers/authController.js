const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Post = require('../models/Post');
const ApiError = require('../utils/ApiError');
const { uploadBufferToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { isValidObjectId, validateSignup, validateLogin } = require('../utils/validators');
const { pickAvatarColor } = require('../utils/avatarColors');

const POINTS_PER_UNIT = 100; // 100 Pts = ₹10.00 (1 Pt = ₹0.10)
const RUPEES_PER_UNIT = 10;

const CONVERSION_SLABS = new Map([
  [500, { points: 500, walletPercent: 60, walletInr: 30, bonusPoints: 200, totalInr: 50 }],
  [2500, { points: 2500, walletPercent: 70, walletInr: 175, bonusPoints: 750, totalInr: 250 }],
  [10000, { points: 10000, walletPercent: 80, walletInr: 800, bonusPoints: 2000, totalInr: 1000 }],
  [100000, { points: 100000, walletPercent: 90, walletInr: 9000, bonusPoints: 10000, totalInr: 10000 }],
  [500000, { points: 500000, walletPercent: 100, walletInr: 50000, bonusPoints: 0, totalInr: 50000 }],
]);

/**
 * Sign a JWT token for the authenticated user.
 */
function signToken(userId) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new ApiError(500, 'JWT_SECRET is not configured on the server.');
  }

  return jwt.sign({ sub: userId.toString() }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

/**
 * POST /api/auth/signup
 * Register a new user account with hashed password and return a JWT.
 */
async function signup(req, res, next) {
  try {
    const { errors, data } = validateSignup(req.body);
    if (errors.length > 0) {
      return next(new ApiError(400, errors[0], errors));
    }

    const existingEmail = await User.findOne({ email: data.email });
    if (existingEmail) {
      return next(new ApiError(409, 'An account with this email already exists.'));
    }

    const existingUsername = await User.findOne({ username: data.username }).collation({
      locale: 'en',
      strength: 2,
    });
    if (existingUsername) {
      return next(new ApiError(409, 'This username is already taken.'));
    }

    const user = await User.create({
      username: data.username,
      email: data.email,
      password: data.password,
      avatarColor: pickAvatarColor(data.username),
      points: 50,
      totalPointsEarned: 50,
      pointHistory: [
        {
          type: 'register',
          label: 'Welcome bonus',
          amount: 50,
          createdAt: new Date(),
        },
      ],
    });

    const token = signToken(user._id);

    return res.status(201).json({
      success: true,
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/auth/login
 * Authenticate an existing user by email and password.
 */
async function login(req, res, next) {
  try {
    const { errors, data } = validateLogin(req.body);
    if (errors.length > 0) {
      return next(new ApiError(400, errors[0], errors));
    }

    const user = await User.findOne({ email: data.email }).select('+password');
    if (!user) {
      return next(new ApiError(401, 'Invalid email or password.'));
    }

    const isPasswordMatch = await user.comparePassword(data.password);
    if (!isPasswordMatch) {
      return next(new ApiError(401, 'Invalid email or password.'));
    }

    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/me
 * Return the currently authenticated user profile.
 */
async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  });
}

/**
 * PATCH /api/auth/avatar
 * Upload or replace the authenticated user's profile picture via Cloudinary.
 */
async function uploadAvatar(req, res, next) {
  let uploadedPublicId = null;

  try {
    if (!req.file) {
      return next(new ApiError(400, 'Please select an image file to upload.'));
    }

    const folder = `${process.env.CLOUDINARY_FOLDER || 'perkpost'}/avatars`;
    const result = await uploadBufferToCloudinary(req.file.buffer, folder);
    uploadedPublicId = result.public_id;

    const oldPublicId = req.user.avatarPublicId;
    req.user.avatarUrl = result.secure_url;
    req.user.avatarPublicId = result.public_id;

    let avatarBonusAwarded = 0;
    if (!req.user.avatarBonusClaimed) {
      avatarBonusAwarded = 25;
      req.user.avatarBonusClaimed = true;
      req.user.points = (req.user.points || 0) + avatarBonusAwarded;
      req.user.totalPointsEarned = (req.user.totalPointsEarned || 0) + avatarBonusAwarded;
      req.user.pointHistory = [
        {
          type: 'profile',
          label: 'Added profile photo',
          amount: avatarBonusAwarded,
          createdAt: new Date(),
        },
        ...(req.user.pointHistory || []),
      ].slice(0, 200);
    }

    await req.user.save();

    if (oldPublicId && oldPublicId !== result.public_id) {
      await deleteFromCloudinary(oldPublicId);
    }

    return res.status(200).json({
      success: true,
      user: req.user.toSafeObject(),
      avatarBonusAwarded,
    });
  } catch (error) {
    if (uploadedPublicId) {
      await deleteFromCloudinary(uploadedPublicId);
    }
    return next(error);
  }
}

/**
 * DELETE /api/auth/avatar
 * Remove the authenticated user's profile picture and revert to initials.
 */
async function removeAvatar(req, res, next) {
  try {
    const oldPublicId = req.user.avatarPublicId;
    req.user.avatarUrl = null;
    req.user.avatarPublicId = null;
    await req.user.save();

    if (oldPublicId) {
      await deleteFromCloudinary(oldPublicId);
    }

    return res.status(200).json({
      success: true,
      user: req.user.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/auth/convert-points
 * Convert reward points into wallet balance.
 * Supports either slab conversion ({ slabPoints }) or legacy multiple-of-100 ({ points }).
 */
async function convertPoints(req, res, next) {
  try {
    const rawSlab = Number.parseInt(req.body?.slabPoints, 10);

    if (Number.isFinite(rawSlab)) {
      const slab = CONVERSION_SLABS.get(rawSlab);
      if (!slab) {
        return next(new ApiError(400, 'Please select a valid conversion slab.'));
      }

      // User must hold full slab.points; net deduction keeps slab.bonusPoints
      const netPointsDeducted = slab.points - slab.bonusPoints;
      const label =
        slab.bonusPoints > 0
          ? `Converted ${slab.points.toLocaleString('en-IN')} pts (${slab.walletPercent}% → ₹${slab.walletInr.toFixed(2)}, +${slab.bonusPoints} bonus pts kept)`
          : `Converted ${slab.points.toLocaleString('en-IN')} pts → ₹${slab.walletInr.toFixed(2)}`;

      const updatedUser = await User.findOneAndUpdate(
        { _id: req.user._id, points: { $gte: slab.points } },
        {
          $inc: {
            points: -netPointsDeducted,
            walletBalance: slab.walletInr,
          },
          $push: {
            pointHistory: {
              $each: [
                {
                  type: 'redeem',
                  label,
                  amount: -netPointsDeducted,
                  createdAt: new Date(),
                },
              ],
              $position: 0,
              $slice: 200,
            },
          },
        },
        { new: true }
      );

      if (!updatedUser) {
        return next(
          new ApiError(
            400,
            `You need at least ${slab.points.toLocaleString('en-IN')} points for this slab.`
          )
        );
      }

      return res.status(200).json({
        success: true,
        message: `Converted ${slab.points.toLocaleString('en-IN')} pts → ₹${slab.walletInr.toFixed(2)} wallet balance!`,
        user: updatedUser.toSafeObject(),
      });
    }

    const rawPoints = Number.parseInt(req.body?.points, 10);

    if (!Number.isFinite(rawPoints) || rawPoints < POINTS_PER_UNIT) {
      return next(
        new ApiError(400, `Please convert at least ${POINTS_PER_UNIT} points at a time.`)
      );
    }

    if (rawPoints % POINTS_PER_UNIT !== 0) {
      return next(
        new ApiError(400, `Points must be in multiples of ${POINTS_PER_UNIT}.`)
      );
    }

    const rupeesEarned = Number(((rawPoints / POINTS_PER_UNIT) * RUPEES_PER_UNIT).toFixed(2));

    // Atomic deduction ensures balance cannot go negative under concurrent requests
    const updatedUser = await User.findOneAndUpdate(
      { _id: req.user._id, points: { $gte: rawPoints } },
      {
        $inc: {
          points: -rawPoints,
          walletBalance: rupeesEarned,
        },
        $push: {
          pointHistory: {
            $each: [
              {
                type: 'redeem',
                label: `Redeemed to wallet (₹${rupeesEarned.toFixed(2)})`,
                amount: -rawPoints,
                createdAt: new Date(),
              },
            ],
            $position: 0,
            $slice: 200,
          },
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return next(new ApiError(400, 'Insufficient points for this conversion.'));
    }

    return res.status(200).json({
      success: true,
      message: `Converted ${rawPoints} pts to ₹${rupeesEarned.toFixed(2)}.`,
      user: updatedUser.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/auth/convert-inr
 * Convert wallet INR balance back into reward points (₹10.00 = 100 points).
 */
async function convertInrToPoints(req, res, next) {
  try {
    const rawRupees = Number.parseInt(req.body?.amount, 10);

    if (!Number.isFinite(rawRupees) || rawRupees < RUPEES_PER_UNIT) {
      return next(
        new ApiError(400, `Please convert at least ₹${RUPEES_PER_UNIT} at a time.`)
      );
    }

    if (rawRupees % RUPEES_PER_UNIT !== 0) {
      return next(
        new ApiError(400, `Amount must be in multiples of ₹${RUPEES_PER_UNIT}.`)
      );
    }

    const pointsEarned = (rawRupees / RUPEES_PER_UNIT) * POINTS_PER_UNIT;

    const updatedUser = await User.findOneAndUpdate(
      { _id: req.user._id, walletBalance: { $gte: rawRupees } },
      {
        $inc: {
          walletBalance: -rawRupees,
          points: pointsEarned,
        },
        $push: {
          pointHistory: {
            $each: [
              {
                type: 'redeem',
                label: `Converted ₹${rawRupees.toFixed(2)} to points`,
                amount: pointsEarned,
                createdAt: new Date(),
              },
            ],
            $position: 0,
            $slice: 200,
          },
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return next(new ApiError(400, 'Insufficient wallet balance for this conversion.'));
    }

    return res.status(200).json({
      success: true,
      message: `Converted ₹${rawRupees.toFixed(2)} to ${pointsEarned} pts.`,
      user: updatedUser.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/points
 * Return the authenticated user's points overview and filtered point history.
 * Supports ?filter=all|earned|deducted|register|post|like|comment|redeem
 */
async function getPointsOverview(req, res, next) {
  try {
    const rawFilter = typeof req.query.filter === 'string' ? req.query.filter.trim().toLowerCase() : 'all';
    const user = await User.findById(req.user._id).select(
      'username points totalPointsEarned walletBalance pointHistory'
    );

    if (!user) {
      return next(new ApiError(404, 'User not found.'));
    }

    const rawHistory = Array.isArray(user.pointHistory) ? [...user.pointHistory] : [];
    // Sort newest first
    rawHistory.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const filteredHistory = rawHistory.filter((item) => {
      if (rawFilter === 'all') return true;
      if (rawFilter === 'earned') return item.amount > 0;
      if (rawFilter === 'deducted') return item.amount < 0;
      return item.type === rawFilter;
    });

    const points = typeof user.points === 'number' ? user.points : 0;
    const totalPointsEarned =
      typeof user.totalPointsEarned === 'number' ? user.totalPointsEarned : points;
    const walletBalance =
      typeof user.walletBalance === 'number' ? Number(user.walletBalance.toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      points,
      totalPointsEarned,
      walletBalance,
      history: filteredHistory,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/profile
 * Return full profile overview: safe user, real engagement stats,
 * and posts grouped into myPosts, likedPosts, and commentedPosts.
 */
async function getFullProfile(req, res, next) {
  try {
    const userId = req.user._id;
    const userIdStr = userId.toString();

    const [myDocs, likedDocs, commentedDocs] = await Promise.all([
      Post.find({ 'author.userId': userId }).sort({ createdAt: -1, _id: -1 }),
      Post.find({ 'likes.userId': userId }).sort({ createdAt: -1, _id: -1 }),
      Post.find({ 'comments.userId': userId }).sort({ createdAt: -1, _id: -1 }),
    ]);

    const format = (doc) => {
      const p = doc.toObject();
      let formattedPoll = null;
      if (p.poll && p.poll.question) {
        let totalVotes = 0;
        let userVotedOptionId = null;
        const options = (p.poll.options || []).map((opt) => {
          const votes = Array.isArray(opt.votes) ? opt.votes : [];
          totalVotes += votes.length;
          if (votes.some((v) => v.toString() === userIdStr)) {
            userVotedOptionId = opt._id.toString();
          }
          return { _id: opt._id, text: opt.text, votesCount: votes.length };
        });
        formattedPoll = {
          question: p.poll.question,
          durationHours: p.poll.durationHours,
          expiresAt: p.poll.expiresAt,
          isExpired: p.poll.expiresAt ? new Date(p.poll.expiresAt).getTime() <= Date.now() : false,
          totalVotes,
          userVotedOptionId,
          options,
        };
      }
      return {
        _id: p._id,
        postType: p.postType || 'post',
        author: p.author,
        text: p.text,
        imageUrl: p.imageUrl,
        poll: formattedPoll,
        promotion: p.promotion || null,
        likes: p.likes,
        comments: p.comments,
        likesCount: p.likesCount,
        commentsCount: p.commentsCount,
        sharesCount: p.sharesCount || 0,
        isLikedByMe: p.likes.some((like) => like.userId.toString() === userIdStr),
        editedAt: p.editedAt || null,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      };
    };

    const allFormatted = [...myDocs, ...likedDocs, ...commentedDocs].map(format);
    const authorIds = new Set();
    for (const p of allFormatted) {
      if (p.author?.userId) authorIds.add(p.author.userId.toString());
      for (const c of p.comments || []) {
        if (c.userId) authorIds.add(c.userId.toString());
      }
    }

    const users =
      authorIds.size > 0
        ? await User.find({ _id: { $in: Array.from(authorIds) } })
            .select('_id avatarUrl avatarColor')
            .lean()
        : [];
    const avatarMap = new Map(
      users.map((u) => [
        u._id.toString(),
        { avatarUrl: u.avatarUrl || null, avatarColor: u.avatarColor },
      ])
    );

    const enrich = (doc) => {
      const p = format(doc);
      const authorMeta = avatarMap.get(p.author?.userId?.toString());
      return {
        ...p,
        author: {
          ...p.author,
          avatarUrl: authorMeta ? authorMeta.avatarUrl : p.author?.avatarUrl || null,
          avatarColor: authorMeta?.avatarColor || p.author?.avatarColor || '#1D6BFF',
        },
        comments: (p.comments || []).map((c) => {
          const cMeta = avatarMap.get(c.userId?.toString());
          return {
            ...c,
            avatarUrl: cMeta ? cMeta.avatarUrl : c.avatarUrl || null,
            avatarColor: cMeta?.avatarColor || c.avatarColor || '#1D6BFF',
          };
        }),
      };
    };

    const myPosts = myDocs.map(enrich);
    const likedPosts = likedDocs.map(enrich);
    const commentedPosts = commentedDocs.map(enrich);

    return res.status(200).json({
      success: true,
      user: req.user.toSafeObject(),
      stats: {
        postsCount: myPosts.length,
        likedCount: likedPosts.length,
        commentedCount: commentedPosts.length,
      },
      myPosts,
      likedPosts,
      commentedPosts,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Compute consecutive active days streak ending today or yesterday (UTC dates).
 */
function computeStreakDays(history = [], todayKey) {
  const activeDates = new Set();
  for (const item of history) {
    if (item && item.amount > 0 && item.createdAt) {
      const key = new Date(item.createdAt).toISOString().slice(0, 10);
      activeDates.add(key);
    }
  }
  if (activeDates.size === 0) return 0;

  const cursor = new Date(`${todayKey}T00:00:00.000Z`);
  if (!activeDates.has(todayKey)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!activeDates.has(cursor.toISOString().slice(0, 10))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeDates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

/**
 * GET /api/auth/daily-rewards
 * Return real-time daily social reward progress, streak, and points left.
 */
async function getDailyRewards(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select(
      'points lastDailyPostDate avatarUrl avatarBonusClaimed pointHistory'
    );
    if (!user) {
      return next(new ApiError(404, 'User not found.'));
    }

    const todayKey = new Date().toISOString().slice(0, 10);
    const history = Array.isArray(user.pointHistory) ? user.pointHistory : [];

    const firstPostDone = user.lastDailyPostDate === todayKey;

    const engagementGoal = 15;
    const engagementPointsPerAction = 5;
    const rawEngagementToday = history.filter((item) => {
      if (!item || item.amount <= 0) return false;
      if (item.type !== 'like' && item.type !== 'comment') return false;
      return new Date(item.createdAt).toISOString().slice(0, 10) === todayKey;
    }).length;
    const engagementDone = Math.min(engagementGoal, rawEngagementToday);

    const avatarDone = Boolean(user.avatarUrl || user.avatarBonusClaimed);
    const streakDays = computeStreakDays(history, todayKey);

    const pointsLeft =
      (firstPostDone ? 0 : 100) +
      Math.max(0, engagementGoal - engagementDone) * engagementPointsPerAction +
      (avatarDone ? 0 : 25);

    const completedTasks =
      (firstPostDone ? 1 : 0) +
      (engagementDone >= engagementGoal ? 1 : 0) +
      (avatarDone ? 1 : 0);

    return res.status(200).json({
      success: true,
      rewards: {
        firstPostDone,
        firstPostPoints: 100,
        engagementDone,
        engagementGoal,
        engagementPointsPerAction,
        avatarDone,
        avatarPoints: 25,
        streakDays,
        pointsLeft,
        pointsLeftInr: Number((pointsLeft * 0.1).toFixed(2)),
        completedTasks,
        totalTasks: 3,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/auth/users/:userId/follow
 * Follow another user (atomic $addToSet on both documents).
 */
async function followUser(req, res, next) {
  try {
    const targetId = req.params.userId;
    if (!isValidObjectId(targetId)) {
      return next(new ApiError(400, 'Invalid user ID.'));
    }
    if (targetId === req.user._id.toString()) {
      return next(new ApiError(400, 'You cannot follow yourself.'));
    }

    const targetUser = await User.findById(targetId).select('_id username');
    if (!targetUser) {
      return next(new ApiError(404, 'User not found.'));
    }

    const [updatedMe] = await Promise.all([
      User.findByIdAndUpdate(
        req.user._id,
        { $addToSet: { following: targetUser._id } },
        { new: true }
      ),
      User.findByIdAndUpdate(targetUser._id, {
        $addToSet: { followers: req.user._id },
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: `Now following @${targetUser.username}.`,
      user: updatedMe.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/auth/users/:userId/follow
 * Unfollow a user (atomic $pull on both documents).
 */
async function unfollowUser(req, res, next) {
  try {
    const targetId = req.params.userId;
    if (!isValidObjectId(targetId)) {
      return next(new ApiError(400, 'Invalid user ID.'));
    }

    const [updatedMe] = await Promise.all([
      User.findByIdAndUpdate(
        req.user._id,
        { $pull: { following: targetId } },
        { new: true }
      ),
      User.findByIdAndUpdate(targetId, {
        $pull: { followers: req.user._id },
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Unfollowed user.',
      user: updatedMe.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/leaderboard
 * Return top users ranked by totalPointsEarned (no private fields exposed).
 */
async function getLeaderboard(req, res, next) {
  try {
    const users = await User.find({})
      .select('_id username avatarColor avatarUrl points totalPointsEarned followers createdAt')
      .sort({ totalPointsEarned: -1, points: -1, createdAt: 1 })
      .limit(50)
      .lean();

    const userIds = users.map((u) => u._id);
    const postCountsAgg =
      userIds.length > 0
        ? await Post.aggregate([
            { $match: { 'author.userId': { $in: userIds } } },
            { $group: { _id: '$author.userId', count: { $sum: 1 } } },
          ])
        : [];
    const postCountMap = new Map(postCountsAgg.map((row) => [row._id.toString(), row.count]));

    const currentUserIdStr = req.user ? req.user._id.toString() : null;
    let myRank = null;

    const leaderboard = users.map((u, idx) => {
      const rank = idx + 1;
      const idStr = u._id.toString();
      const isMe = Boolean(currentUserIdStr && idStr === currentUserIdStr);
      if (isMe) myRank = rank;

      const pts = typeof u.points === 'number' ? u.points : 0;
      return {
        rank,
        _id: u._id,
        username: u.username,
        avatarColor: u.avatarColor || '#1D6BFF',
        avatarUrl: u.avatarUrl || null,
        points: pts,
        totalPointsEarned: typeof u.totalPointsEarned === 'number' ? u.totalPointsEarned : pts,
        followersCount: Array.isArray(u.followers) ? u.followers.length : 0,
        postsCount: postCountMap.get(idStr) || 0,
        isMe,
      };
    });

    return res.status(200).json({
      success: true,
      leaderboard,
      myRank,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  signup,
  login,
  getMe,
  uploadAvatar,
  removeAvatar,
  convertPoints,
  convertInrToPoints,
  getPointsOverview,
  getFullProfile,
  getDailyRewards,
  followUser,
  unfollowUser,
  getLeaderboard,
};
