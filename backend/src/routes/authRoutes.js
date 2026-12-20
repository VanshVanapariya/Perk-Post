const express = require('express');
const {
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
} = require('../controllers/authController');
const { protect, optionalAuth } = require('../middleware/auth');
const { handleImageUpload } = require('../middleware/upload');

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', protect, getMe);
router.get('/profile', protect, getFullProfile);
router.get('/points', protect, getPointsOverview);
router.get('/daily-rewards', protect, getDailyRewards);
router.get('/leaderboard', optionalAuth, getLeaderboard);
router.post('/users/:userId/follow', protect, followUser);
router.delete('/users/:userId/follow', protect, unfollowUser);
router.patch('/avatar', protect, handleImageUpload, uploadAvatar);
router.delete('/avatar', protect, removeAvatar);
router.post('/convert-points', protect, convertPoints);
router.post('/convert-inr', protect, convertInrToPoints);

module.exports = router;
