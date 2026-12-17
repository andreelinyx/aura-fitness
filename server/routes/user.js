const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const UPLOAD_ROOT = path.resolve(__dirname, '../../../profile-uploads');

fs.mkdirSync(UPLOAD_ROOT, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_ROOT);
  },
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    cb(null, `profile-${req.user._id}-${Date.now()}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new Error('Only image files can be uploaded'));
      return;
    }

    cb(null, true);
  }
});

// Keep one shared "safe user shape" so different routes send consistent user data back to Angular.
function serializeUser(user) {
  return {
    id: user._id,
    username: user.username,
    email: user.email,
    fullName: user.fullName || '',
    role: user.role,
    auraPoints: user.auraPoints,
    isEnabled: user.isEnabled,
    heightCm: user.heightCm,
    weightKg: user.weightKg,
    goalWeightKg: user.goalWeightKg,
    unitSystem: user.unitSystem || 'metric',
    age: user.age,
    sex: user.sex,
    profileImageUrl: user.profileImageUrl || '',
    profileVisibility: user.profileVisibility
  };
}

// The leaderboard only includes enabled users who chose to be public.
// To keep the page manageable, we only expose the top 100 users.
router.get('/leaderboard', requireAuth, async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 25);
    const skip = (page - 1) * limit;
    const maxLeaderboardUsers = 100;

    const filter = {
      isEnabled: true,
      profileVisibility: 'public'
    };

    const totalMatchingUsers = await User.countDocuments(filter);
    const total = Math.min(totalMatchingUsers, maxLeaderboardUsers);

    if (skip >= total) {
      return res.json({
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        users: []
      });
    }

    const users = await User.find(filter)
      .sort({ auraPoints: -1, createdAt: 1 })
      .skip(skip)
      .limit(Math.min(limit, total - skip))
      .select('username fullName auraPoints profileImageUrl');

    return res.json({
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      users
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// Upload a profile image using multipart/form-data and return a public URL for it.
router.post('/profile-image', requireAuth, upload.single('profileImage'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Profile image file is required' });
    }

    return res.json({
      profileImageUrl: `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// Update the logged-in user's editable profile fields.
router.put('/profile', requireAuth, async (req, res) => {
  try {
    const editable = [
      'fullName',
      'heightCm',
      'weightKg',
      'goalWeightKg',
      'unitSystem',
      'age',
      'sex',
      'profileImageUrl',
      'profileVisibility'
    ];

    for (const field of editable) {
      if (req.body[field] !== undefined) {
        req.user[field] = req.body[field];
      }
    }

    await req.user.save();
    return res.json(serializeUser(req.user));
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;