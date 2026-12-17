const express = require('express');
const User = require('../models/User');
const Workout = require('../models/Workout');
const Meal = require('../models/Meal');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Tiny dashboard for admin-only counts.
router.get('/summary', requireAdmin, async (_req, res) => {
  try {
    const [users, workouts, meals] = await Promise.all([
      User.countDocuments(),
      Workout.countDocuments(),
      Meal.countDocuments()
    ]);

    return res.json({ users, workouts, meals });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});


// Admin user list.
router.get('/users', requireAdmin, async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const skip = (page - 1) * limit;
    const search = String(req.query.search || '').trim();
    const filter = {};

    if (search) {
      const pattern = new RegExp(search, 'i');
      filter.$or = [
        { username: pattern },
        { fullName: pattern },
        { email: pattern }
      ];
    }

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit);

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

// Admin can partially update a user resource.
router.patch('/users/:id', requireAdmin, async (req, res) => {
  try {
    const editable = ['role', 'isEnabled', 'password'];
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    for (const field of editable) {
      if (req.body[field] === undefined) continue;

      if (field === 'password') {
        if (!req.body.password) {
          return res.status(400).json({ error: 'password is required' });
        }
        user.setPassword(req.body.password);
        continue;
      }

      user[field] = req.body[field];
    }

    await user.save();
    return res.json(user);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;
