const express = require('express');
const {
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
} = require('../controllers/postController');
const { protect, optionalAuth } = require('../middleware/auth');
const { handleImageUpload } = require('../middleware/upload');

const router = express.Router();

// Public feed (attaches req.user when a valid Bearer token is provided)
router.get('/', optionalAuth, getPosts);
router.get('/:id', optionalAuth, getPostById);

// Protected post creation, editing & deletion
router.post('/', protect, handleImageUpload, createPost);
router.patch('/:id', protect, updatePost);
router.delete('/:id', protect, deletePost);

// Protected like / unlike actions
router.post('/:id/like', protect, likePost);
router.delete('/:id/like', protect, unlikePost);

// Protected comment actions
router.post('/:id/comments', protect, addComment);
router.delete('/:id/comments/:commentId', protect, deleteComment);

// Protected poll voting
router.post('/:id/vote', protect, votePoll);

// Share counter (works for guests and logged-in users)
router.post('/:id/share', sharePost);

// Protected post reporting
router.post('/:id/report', protect, reportPost);

module.exports = router;
