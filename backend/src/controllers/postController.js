const mongoose = require('mongoose');
const Post = require('../models/Post');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { uploadBufferToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');
const { isValidObjectId, validateComment } = require('../utils/validators');

const DEFAULT_PAGE_LIMIT = 10;
const MAX_PAGE_LIMIT = 30;
const VALID_SORTS = new Set(['latest', 'for_you', 'most_liked', 'most_commented', 'most_shared']);

const DAILY_FIRST_POST_POINTS = 100;
const ADDITIONAL_POST_POINTS = 10;
const LIKE_POINTS = 5;
const COMMENT_POINTS = 5;

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Atomically add/subtract reward points on a user (never dropping below 0),
 * increment totalPointsEarned on gains, and record an embedded pointHistory entry.
 */
async function adjustUserPoints(userId, delta, type, label) {
  const historyEntry = {
    type,
    label,
    amount: delta,
    createdAt: new Date(),
  };

  const updated = await User.findByIdAndUpdate(
    userId,
    [
      {
        $set: {
          points: {
            $max: [0, { $add: [{ $ifNull: ['$points', 0] }, delta] }],
          },
          totalPointsEarned: {
            $add: [
              { $ifNull: ['$totalPointsEarned', 0] },
              delta > 0 ? delta : 0,
            ],
          },
          pointHistory: {
            $slice: [
              { $concatArrays: [[historyEntry], { $ifNull: ['$pointHistory', []] }] },
              200,
            ],
          },
        },
      },
    ],
    { new: true }
  ).select('points totalPointsEarned');

  return updated ? updated.points : 0;
}

/**
 * Enrich formatted posts and embedded comments with users' latest avatarUrl values
 * using a single indexed lookup (keeps strictly 2 MongoDB collections).
 */
async function attachLatestAvatars(posts) {
  if (!Array.isArray(posts) || posts.length === 0) return posts;

  const userIds = new Set();
  for (const post of posts) {
    if (post.author?.userId) userIds.add(post.author.userId.toString());
    if (Array.isArray(post.comments)) {
      for (const comment of post.comments) {
        if (comment.userId) userIds.add(comment.userId.toString());
      }
    }
  }

  if (userIds.size === 0) return posts;

  const users = await User.find({ _id: { $in: Array.from(userIds) } })
    .select('_id avatarUrl avatarColor')
    .lean();

  const avatarMap = new Map(
    users.map((u) => [u._id.toString(), { avatarUrl: u.avatarUrl || null, avatarColor: u.avatarColor }])
  );

  return posts.map((post) => {
    const authorMeta = avatarMap.get(post.author?.userId?.toString());
    return {
      ...post,
      author: {
        ...post.author,
        avatarUrl: authorMeta ? authorMeta.avatarUrl : post.author?.avatarUrl || null,
        avatarColor: authorMeta?.avatarColor || post.author?.avatarColor || '#1D6BFF',
      },
      comments: Array.isArray(post.comments)
        ? post.comments.map((comment) => {
            const c = comment.toObject ? comment.toObject() : comment;
            const cMeta = avatarMap.get(c.userId?.toString());
            return {
              ...c,
              avatarUrl: cMeta ? cMeta.avatarUrl : c.avatarUrl || null,
              avatarColor: cMeta?.avatarColor || c.avatarColor || '#1D6BFF',
            };
          })
        : [],
    };
  });
}

/**
 * Escape special regex characters in user search input.
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const VALID_DURATION_HOURS = new Set([24, 72, 168]);

function isSafeHttpUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch (_err) {
    return false;
  }
}

/**
 * Format embedded poll data with vote counts, total votes, and user's vote.
 */
function formatPoll(poll, userIdStr) {
  if (!poll || !poll.question) return null;

  let totalVotes = 0;
  let userVotedOptionId = null;

  const options = (poll.options || []).map((opt) => {
    const votes = Array.isArray(opt.votes) ? opt.votes : [];
    const count = votes.length;
    totalVotes += count;
    const optIdStr = opt._id ? opt._id.toString() : '';

    if (userIdStr && votes.some((v) => v.toString() === userIdStr)) {
      userVotedOptionId = optIdStr;
    }

    return {
      _id: opt._id,
      text: opt.text,
      votesCount: count,
    };
  });

  const isExpired = poll.expiresAt ? new Date(poll.expiresAt).getTime() <= Date.now() : false;

  return {
    question: poll.question,
    durationHours: poll.durationHours,
    expiresAt: poll.expiresAt,
    isExpired,
    totalVotes,
    userVotedOptionId,
    options,
  };
}

/**
 * Format a post document for public API responses.
 * Adds `isLikedByMe` and hides internal Cloudinary public_id.
 */
function formatPost(postDoc, currentUserId = null) {
  const post = postDoc.toObject ? postDoc.toObject() : { ...postDoc };
  const userIdStr = currentUserId ? currentUserId.toString() : null;

  const isLikedByMe = userIdStr
    ? post.likes.some((like) => like.userId.toString() === userIdStr)
    : false;

  return {
    _id: post._id,
    postType: post.postType || 'post',
    author: post.author,
    text: post.text,
    imageUrl: post.imageUrl,
    poll: formatPoll(post.poll, userIdStr),
    promotion: post.promotion || null,
    likes: post.likes,
    comments: post.comments,
    likesCount: post.likesCount,
    commentsCount: post.commentsCount,
    sharesCount: post.sharesCount || 0,
    isLikedByMe,
    editedAt: post.editedAt || null,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

/**
 * Parse a pagination cursor formatted as "<ISO timestamp>_<ObjectId>".
 */
function parseCursor(cursorStr) {
  if (!cursorStr || typeof cursorStr !== 'string') return null;

  const separatorIndex = cursorStr.lastIndexOf('_');
  if (separatorIndex === -1) return null;

  const datePart = cursorStr.slice(0, separatorIndex);
  const idPart = cursorStr.slice(separatorIndex + 1);

  const date = new Date(datePart);
  if (Number.isNaN(date.getTime()) || !isValidObjectId(idPart)) {
    return null;
  }

  return { date, id: new mongoose.Types.ObjectId(idPart) };
}

/**
 * GET /api/posts
 * Public feed with cursor-based pagination (latest) and page-based sorting.
 * Supports optional query params:
 *   - sort: "latest" | "for_you" | "most_liked" | "most_commented" (default "latest")
 *   - search: case-insensitive match against post text or author username
 *   - cursor: "<createdAt>_<_id>" (used when sort="latest")
 *   - page: 1..N (used for sorted feeds)
 *   - limit: 1..30 (default 10)
 *   - author: "me" (requires valid token)
 */
async function getPosts(req, res, next) {
  try {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(rawLimit, 1), MAX_PAGE_LIMIT)
      : DEFAULT_PAGE_LIMIT;

    const requestedSort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'latest';
    const sortMode = VALID_SORTS.has(requestedSort) ? requestedSort : 'latest';

    const rawSearch = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const conditions = [];

    if (req.query.author === 'me') {
      if (!req.user) {
        return next(new ApiError(401, 'Please log in to view your posts.'));
      }
      conditions.push({ 'author.userId': req.user._id });
    }

    const rawPostType =
      typeof req.query.postType === 'string' ? req.query.postType.trim().toLowerCase() : '';
    if (rawPostType === 'promotion' || rawPostType === 'poll' || rawPostType === 'post') {
      conditions.push({ postType: rawPostType });
    }

    if (rawSearch) {
      const sanitized = rawSearch.slice(0, 100);
      const textRegex = new RegExp(escapeRegex(sanitized), 'i');
      const usernameQuery = sanitized.startsWith('@') ? sanitized.slice(1) : sanitized;
      const usernameRegex = usernameQuery ? new RegExp(escapeRegex(usernameQuery), 'i') : null;

      const orClauses = [
        { text: textRegex },
        { 'poll.question': textRegex },
        { 'promotion.title': textRegex },
        { 'promotion.appName': textRegex },
      ];
      if (usernameRegex) {
        orClauses.push({ 'author.username': usernameRegex });
      }
      conditions.push({ $or: orClauses });
    }

    const currentUserId = req.user ? req.user._id : null;

    // Default "latest" feed uses cursor pagination for stable infinite scrolling
    if (sortMode === 'latest') {
      if (req.query.cursor) {
        const parsed = parseCursor(req.query.cursor);
        if (!parsed) {
          return next(new ApiError(400, 'Invalid pagination cursor.'));
        }
        conditions.push({
          $or: [
            { createdAt: { $lt: parsed.date } },
            { createdAt: parsed.date, _id: { $lt: parsed.id } },
          ],
        });
      }

      const filter = conditions.length > 0 ? { $and: conditions } : {};

      const docs = await Post.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .limit(limit + 1);

      const hasMore = docs.length > limit;
      const pageDocs = hasMore ? docs.slice(0, limit) : docs;
      const lastDoc = pageDocs[pageDocs.length - 1];
      const nextCursor =
        hasMore && lastDoc ? `${lastDoc.createdAt.toISOString()}_${lastDoc._id}` : null;

      const formatted = await attachLatestAvatars(
        pageDocs.map((doc) => formatPost(doc, currentUserId))
      );

      return res.status(200).json({
        success: true,
        posts: formatted,
        nextCursor,
        nextPage: null,
        hasMore,
      });
    }

    // Sorted feeds ("for_you", "most_liked", "most_commented") use page pagination
    const rawPage = Number.parseInt(req.query.page, 10);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
    const skip = (page - 1) * limit;
    const matchFilter = conditions.length > 0 ? { $and: conditions } : {};

    let docs;
    if (sortMode === 'for_you') {
      // Rank posts using real engagement stored in Posts (likes + weighted comments) + recency
      docs = await Post.aggregate([
        { $match: matchFilter },
        {
          $addFields: {
            engagementScore: {
              $add: [{ $multiply: ['$likesCount', 2] }, { $multiply: ['$commentsCount', 3] }],
            },
          },
        },
        { $sort: { engagementScore: -1, createdAt: -1, _id: -1 } },
        { $skip: skip },
        { $limit: limit + 1 },
      ]);
    } else {
      const sortSpec =
        sortMode === 'most_liked'
          ? { likesCount: -1, createdAt: -1, _id: -1 }
          : sortMode === 'most_shared'
            ? { sharesCount: -1, createdAt: -1, _id: -1 }
            : { commentsCount: -1, createdAt: -1, _id: -1 };

      docs = await Post.find(matchFilter)
        .sort(sortSpec)
        .skip(skip)
        .limit(limit + 1);
    }

    const hasMore = docs.length > limit;
    const pageDocs = hasMore ? docs.slice(0, limit) : docs;

    const formatted = await attachLatestAvatars(
      pageDocs.map((doc) => formatPost(doc, currentUserId))
    );

    return res.status(200).json({
      success: true,
      posts: formatted,
      nextCursor: null,
      nextPage: hasMore ? page + 1 : null,
      hasMore,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/posts/:id
 * Retrieve a single post by ID.
 */
async function getPostById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new ApiError(400, 'Invalid post ID.'));
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return next(new ApiError(404, 'Post not found.'));
    }

    const [enrichedPost] = await attachLatestAvatars([
      formatPost(post, req.user ? req.user._id : null),
    ]);

    return res.status(200).json({
      success: true,
      post: enrichedPost,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/posts
 * Create a regular post (text/image/both), a poll, or a promotion.
 */
async function createPost(req, res, next) {
  let uploadedPublicId = null;

  try {
    const requestedType =
      typeof req.body.postType === 'string' ? req.body.postType.trim().toLowerCase() : 'post';
    const postType = ['post', 'poll', 'promotion'].includes(requestedType)
      ? requestedType
      : 'post';

    let text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    let imageUrl = null;
    let poll = null;
    let promotion = null;
    const hasFile = Boolean(req.file);

    if (postType === 'poll') {
      let parsedPoll = req.body.poll;
      if (typeof parsedPoll === 'string') {
        try {
          parsedPoll = JSON.parse(parsedPoll);
        } catch (_err) {
          return next(new ApiError(400, 'Invalid poll payload.'));
        }
      }

      const question = typeof parsedPoll?.question === 'string' ? parsedPoll.question.trim() : '';
      const rawOptions = Array.isArray(parsedPoll?.options) ? parsedPoll.options : [];
      const cleanedOptions = rawOptions
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter(Boolean)
        .slice(0, 6);

      if (!question) {
        return next(new ApiError(400, 'Please enter a poll question.'));
      }
      if (cleanedOptions.length < 2) {
        return next(new ApiError(400, 'Please provide at least 2 poll options.'));
      }

      const rawDuration = Number.parseInt(parsedPoll?.durationHours, 10);
      const durationHours = VALID_DURATION_HOURS.has(rawDuration) ? rawDuration : 24;
      const expiresAt = new Date(Date.now() + durationHours * 60 * 60 * 1000);

      poll = {
        question,
        options: cleanedOptions.map((optText) => ({ text: optText, votes: [] })),
        durationHours,
        expiresAt,
      };
      text = question;
    } else if (postType === 'promotion') {
      let parsedPromo = req.body.promotion;
      if (typeof parsedPromo === 'string') {
        try {
          parsedPromo = JSON.parse(parsedPromo);
        } catch (_err) {
          return next(new ApiError(400, 'Invalid promotion payload.'));
        }
      }

      const appName = typeof parsedPromo?.appName === 'string' ? parsedPromo.appName.trim() : '';
      const title = typeof parsedPromo?.title === 'string' ? parsedPromo.title.trim() : '';
      const description =
        typeof parsedPromo?.description === 'string' ? parsedPromo.description.trim() : '';
      const buttonText =
        typeof parsedPromo?.buttonText === 'string' ? parsedPromo.buttonText.trim() : '';
      const buttonLink =
        typeof parsedPromo?.buttonLink === 'string' ? parsedPromo.buttonLink.trim() : '';
      const category = typeof parsedPromo?.category === 'string' ? parsedPromo.category.trim() : '';

      if (!appName || !title || !description || !buttonText || !buttonLink || !category) {
        return next(new ApiError(400, 'Please fill in all promotion fields.'));
      }
      if (!isSafeHttpUrl(buttonLink)) {
        return next(new ApiError(400, 'Button link must be a valid http:// or https:// URL.'));
      }

      promotion = { appName, title, description, buttonText, buttonLink, category };
      text = title;
    } else {
      if (!text && !hasFile) {
        return next(new ApiError(400, 'Please provide text, an image, or both to create a post.'));
      }
      if (text.length > 2000) {
        return next(new ApiError(400, 'Post text cannot exceed 2000 characters.'));
      }
    }

    if (hasFile) {
      const uploadResult = await uploadBufferToCloudinary(req.file.buffer);
      imageUrl = uploadResult.secure_url;
      uploadedPublicId = uploadResult.public_id;
    }

    const post = await Post.create({
      postType,
      author: {
        userId: req.user._id,
        username: req.user.username,
        avatarColor: req.user.avatarColor,
        avatarUrl: req.user.avatarUrl || null,
      },
      text,
      imageUrl,
      imagePublicId: uploadedPublicId,
      poll,
      promotion,
    });

    // Award daily first-post bonus (+100 pts) or regular post reward (+10 pts)
    const todayKey = getTodayKey();
    const isFirstToday = req.user.lastDailyPostDate !== todayKey;
    const pointsDelta = isFirstToday ? DAILY_FIRST_POST_POINTS : ADDITIONAL_POST_POINTS;
    const postHistoryEntry = {
      type: 'post',
      label: isFirstToday ? 'First post of the day' : 'Published a post',
      amount: pointsDelta,
      createdAt: new Date(),
    };

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        $inc: { points: pointsDelta, totalPointsEarned: pointsDelta },
        $push: {
          pointHistory: {
            $each: [postHistoryEntry],
            $position: 0,
            $slice: 200,
          },
        },
        ...(isFirstToday ? { $set: { lastDailyPostDate: todayKey } } : {}),
      },
      { new: true }
    ).select('points');

    return res.status(201).json({
      success: true,
      post: formatPost(post, req.user._id),
      pointsDelta,
      rewardPoints: updatedUser ? updatedUser.points : req.user.points,
    });
  } catch (error) {
    // Clean up orphaned Cloudinary upload if DB save fails
    if (uploadedPublicId) {
      await deleteFromCloudinary(uploadedPublicId);
    }
    return next(error);
  }
}

/**
 * PATCH /api/posts/:id
 * Edit a post owned by the authenticated user.
 * Supports editing text (regular post), poll question, or promotion fields.
 */
async function updatePost(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new ApiError(400, 'Invalid post ID.'));
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return next(new ApiError(404, 'Post not found.'));
    }

    if (post.author.userId.toString() !== req.user._id.toString()) {
      return next(new ApiError(403, 'You are not authorized to edit this post.'));
    }

    if (post.postType === 'poll' && post.poll) {
      const nextQuestion = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!nextQuestion) {
        return next(new ApiError(400, 'Poll question cannot be empty.'));
      }
      if (nextQuestion.length > 300) {
        return next(new ApiError(400, 'Poll question cannot exceed 300 characters.'));
      }
      post.poll.question = nextQuestion;
      post.text = nextQuestion;
    } else if (post.postType === 'promotion' && post.promotion) {
      const promoInput = req.body?.promotion || {};
      const appName =
        typeof promoInput.appName === 'string' ? promoInput.appName.trim() : post.promotion.appName;
      const title =
        typeof promoInput.title === 'string' ? promoInput.title.trim() : post.promotion.title;
      const description =
        typeof promoInput.description === 'string'
          ? promoInput.description.trim()
          : post.promotion.description;
      const buttonText =
        typeof promoInput.buttonText === 'string'
          ? promoInput.buttonText.trim()
          : post.promotion.buttonText;
      const buttonLink =
        typeof promoInput.buttonLink === 'string'
          ? promoInput.buttonLink.trim()
          : post.promotion.buttonLink;
      const category =
        typeof promoInput.category === 'string'
          ? promoInput.category.trim()
          : post.promotion.category;

      if (!appName || !title || !description || !buttonText || !buttonLink || !category) {
        return next(new ApiError(400, 'Please fill in all promotion fields.'));
      }
      if (!isSafeHttpUrl(buttonLink)) {
        return next(new ApiError(400, 'Button link must be a valid http:// or https:// URL.'));
      }

      post.promotion = { appName, title, description, buttonText, buttonLink, category };
      post.text = title;
    } else {
      const nextText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!nextText && !post.imageUrl) {
        return next(new ApiError(400, 'Post text cannot be empty when there is no image.'));
      }
      if (nextText.length > 2000) {
        return next(new ApiError(400, 'Post text cannot exceed 2000 characters.'));
      }
      post.text = nextText;
    }

    post.editedAt = new Date();
    await post.save();

    const [enrichedPost] = await attachLatestAvatars([formatPost(post, req.user._id)]);

    return res.status(200).json({
      success: true,
      post: enrichedPost,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/posts/:id
 * Delete a post owned by the authenticated user.
 */
async function deletePost(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new ApiError(400, 'Invalid post ID.'));
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return next(new ApiError(404, 'Post not found.'));
    }

    if (post.author.userId.toString() !== req.user._id.toString()) {
      return next(new ApiError(403, 'You are not authorized to delete this post.'));
    }

    const publicId = post.imagePublicId;
    await post.deleteOne();

    if (publicId) {
      await deleteFromCloudinary(publicId);
    }

    return res.status(200).json({
      success: true,
      message: 'Post deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/posts/:id/like
 * Atomically like a post once per user. Rejects duplicate likes with 409 Conflict.
 */
async function likePost(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new ApiError(400, 'Invalid post ID.'));
    }

    const updated = await Post.findOneAndUpdate(
      {
        _id: req.params.id,
        'likes.userId': { $ne: req.user._id },
      },
      {
        $push: {
          likes: {
            userId: req.user._id,
            username: req.user.username,
            likedAt: new Date(),
          },
        },
        $inc: { likesCount: 1 },
      },
      { new: true }
    );

    if (!updated) {
      const existing = await Post.findById(req.params.id);
      if (!existing) {
        return next(new ApiError(404, 'Post not found.'));
      }
      return res.status(409).json({
        success: false,
        message: 'You have already liked this post.',
        likesCount: existing.likesCount,
        likes: existing.likes,
        isLikedByMe: true,
      });
    }

    const rewardPoints = await adjustUserPoints(req.user._id, LIKE_POINTS, 'like', 'Liked a post');

    return res.status(200).json({
      success: true,
      likesCount: updated.likesCount,
      likes: updated.likes,
      isLikedByMe: true,
      pointsDelta: LIKE_POINTS,
      rewardPoints,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/posts/:id/like
 * Atomically unlike a previously liked post.
 */
async function unlikePost(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new ApiError(400, 'Invalid post ID.'));
    }

    const updated = await Post.findOneAndUpdate(
      {
        _id: req.params.id,
        'likes.userId': req.user._id,
      },
      {
        $pull: { likes: { userId: req.user._id } },
        $inc: { likesCount: -1 },
      },
      { new: true }
    );

    if (!updated) {
      const existing = await Post.findById(req.params.id);
      if (!existing) {
        return next(new ApiError(404, 'Post not found.'));
      }
      return res.status(400).json({
        success: false,
        message: 'You have not liked this post yet.',
        likesCount: existing.likesCount,
        likes: existing.likes,
        isLikedByMe: false,
      });
    }

    const rewardPoints = await adjustUserPoints(
      req.user._id,
      -LIKE_POINTS,
      'like',
      'Unliked a post'
    );

    return res.status(200).json({
      success: true,
      likesCount: updated.likesCount,
      likes: updated.likes,
      isLikedByMe: false,
      pointsDelta: -LIKE_POINTS,
      rewardPoints,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/posts/:id/comments
 * Add an embedded comment to a post (saving commenter's username).
 */
async function addComment(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new ApiError(400, 'Invalid post ID.'));
    }

    const { errors, data } = validateComment(req.body);
    if (errors.length > 0) {
      return next(new ApiError(400, errors[0], errors));
    }

    const newComment = {
      userId: req.user._id,
      username: req.user.username,
      avatarColor: req.user.avatarColor,
      avatarUrl: req.user.avatarUrl || null,
      text: data.text,
      createdAt: new Date(),
    };

    const updated = await Post.findByIdAndUpdate(
      req.params.id,
      {
        $push: { comments: newComment },
        $inc: { commentsCount: 1 },
      },
      { new: true }
    );

    if (!updated) {
      return next(new ApiError(404, 'Post not found.'));
    }

    const rewardPoints = await adjustUserPoints(
      req.user._id,
      COMMENT_POINTS,
      'comment',
      'Commented on a post'
    );
    const createdComment = updated.comments[updated.comments.length - 1];

    return res.status(201).json({
      success: true,
      comment: createdComment,
      commentsCount: updated.commentsCount,
      comments: updated.comments,
      pointsDelta: COMMENT_POINTS,
      rewardPoints,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/posts/:id/comments/:commentId
 * Delete a comment (permitted for comment author or post author).
 */
async function deleteComment(req, res, next) {
  try {
    const { id, commentId } = req.params;

    if (!isValidObjectId(id) || !isValidObjectId(commentId)) {
      return next(new ApiError(400, 'Invalid post or comment ID.'));
    }

    const post = await Post.findById(id);
    if (!post) {
      return next(new ApiError(404, 'Post not found.'));
    }

    const comment = post.comments.id(commentId);
    if (!comment) {
      return next(new ApiError(404, 'Comment not found.'));
    }

    const userIdStr = req.user._id.toString();
    const isCommentOwner = comment.userId.toString() === userIdStr;
    const isPostOwner = post.author.userId.toString() === userIdStr;

    if (!isCommentOwner && !isPostOwner) {
      return next(new ApiError(403, 'You are not authorized to delete this comment.'));
    }

    const updated = await Post.findOneAndUpdate(
      { _id: id, 'comments._id': commentId },
      {
        $pull: { comments: { _id: commentId } },
        $inc: { commentsCount: -1 },
      },
      { new: true }
    );

    const updatedCommenterPoints = await adjustUserPoints(
      comment.userId,
      -COMMENT_POINTS,
      'comment',
      'Comment removed'
    );
    const rewardPoints = isCommentOwner ? updatedCommenterPoints : req.user.points;

    return res.status(200).json({
      success: true,
      message: 'Comment deleted successfully.',
      commentsCount: updated ? updated.commentsCount : Math.max(0, post.commentsCount - 1),
      comments: updated ? updated.comments : [],
      rewardPoints,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/posts/:id/vote
 * Cast a single vote on a poll post (one vote per user, atomic check).
 */
async function votePoll(req, res, next) {
  try {
    const { id } = req.params;
    const { optionId } = req.body || {};

    if (!isValidObjectId(id) || !isValidObjectId(optionId)) {
      return next(new ApiError(400, 'Invalid post or option ID.'));
    }

    const post = await Post.findById(id);
    if (!post || post.postType !== 'poll' || !post.poll) {
      return next(new ApiError(404, 'Poll not found.'));
    }

    if (post.poll.expiresAt && new Date(post.poll.expiresAt).getTime() <= Date.now()) {
      return next(new ApiError(400, 'This poll has ended.'));
    }

    const userIdStr = req.user._id.toString();
    const alreadyVoted = post.poll.options.some((opt) =>
      (opt.votes || []).some((v) => v.toString() === userIdStr)
    );
    if (alreadyVoted) {
      return next(new ApiError(409, 'You have already voted in this poll.'));
    }

    const optionExists = post.poll.options.id(optionId);
    if (!optionExists) {
      return next(new ApiError(404, 'Poll option not found.'));
    }

    const updated = await Post.findOneAndUpdate(
      {
        _id: id,
        'poll.options._id': optionId,
        'poll.options.votes': { $ne: req.user._id },
      },
      {
        $push: { 'poll.options.$.votes': req.user._id },
      },
      { new: true }
    );

    if (!updated) {
      return next(new ApiError(409, 'You have already voted in this poll.'));
    }

    const [enrichedPost] = await attachLatestAvatars([formatPost(updated, req.user._id)]);

    return res.status(200).json({
      success: true,
      post: enrichedPost,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/posts/:id/share
 * Increment the share counter for a post when shared or copied.
 */
async function sharePost(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new ApiError(400, 'Invalid post ID.'));
    }

    const updated = await Post.findByIdAndUpdate(
      req.params.id,
      { $inc: { sharesCount: 1 } },
      { new: true }
    ).select('sharesCount');

    if (!updated) {
      return next(new ApiError(404, 'Post not found.'));
    }

    return res.status(200).json({
      success: true,
      sharesCount: updated.sharesCount,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/posts/:id/report
 * Report a post with one of the predefined reasons (once per user per post).
 */
async function reportPost(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return next(new ApiError(400, 'Invalid post ID.'));
    }

    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    const allowedReasons = Post.REPORT_REASONS || [];
    if (!allowedReasons.includes(reason)) {
      return next(new ApiError(400, 'Please select a valid report reason.'));
    }

    const updated = await Post.findOneAndUpdate(
      {
        _id: req.params.id,
        'reports.userId': { $ne: req.user._id },
      },
      {
        $push: {
          reports: {
            userId: req.user._id,
            reason,
            createdAt: new Date(),
          },
        },
      },
      { new: true }
    );

    if (!updated) {
      const existing = await Post.findById(req.params.id).select('_id');
      if (!existing) {
        return next(new ApiError(404, 'Post not found.'));
      }
      return next(new ApiError(409, 'You have already reported this post.'));
    }

    return res.status(200).json({
      success: true,
      message: 'Report submitted. Thank you for helping keep PerkPost safe.',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
  addComment,
  deleteComment,
  votePoll,
  sharePost,
  reportPost,
};
