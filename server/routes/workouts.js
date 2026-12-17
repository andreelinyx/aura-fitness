const express = require("express");
const Workout = require("../models/Workout");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// list workouts belonging to the currently logged-in user
router.get("/", requireAuth, async (req, res) => {
  try {
    // page = which results page to show
    const page = Math.max(Number(req.query.page) || 1, 1);

    // limit = how many workouts to return per page
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);

    // sort = which field to sort by
    const sortField = req.query.sort || "createdAt";

    // order = asc or desc
    const sortOrder = req.query.order === "asc" ? 1 : -1;

    // optional filters from the query string
    const muscleGroup = req.query.muscleGroup;
    const visibility = req.query.visibility;
    const search = req.query.search;

    // only return workouts that belong to the logged-in user
    const filter = {
      userId: req.user._id
    };

    // if the frontend asked for one muscle group, add that to the filter
    if (muscleGroup) {
      filter.muscleGroup = muscleGroup;
    }

    // allow filtering by only public or only private workouts
    if (visibility === "public") {
      filter.isPublic = true;
    } else if (visibility === "private") {
      filter.isPublic = false;
    }

    // search workout names with a case-insensitive regular expression
    if (search) {
      filter.name = new RegExp(search, "i");
    }

    // count all matching workouts first so the frontend knows the full result size
    const total = await Workout.countDocuments(filter);

    const workouts = await Workout.find(filter)
      // sort by whichever field/order the frontend requested
      .sort({ [sortField]: sortOrder })
      // skip earlier rows for pagination
      .skip((page - 1) * limit)
      // return only one page worth of results
      .limit(limit);

    return res.json({
      page,
      limit,
      total,
      workouts
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// read one workout by id, but only if it belongs to the current user
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const workout = await Workout.findById(req.params.id);

    if (!workout) {
      return res.status(404).json({ error: "Workout not found" });
    }

    if (String(workout.userId) !== String(req.user._id)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    return res.json(workout);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// create a new workout and award Aura points for logging it
router.post("/", requireAuth, async (req, res) => {
  try {
    if (!req.body.name) {
      return res.status(400).json({ error: "Workout name is required" });
    }

    const workout = new Workout({
      userId: req.user._id,
      name: req.body.name,
      exercises: Array.isArray(req.body.exercises) ? req.body.exercises : [],
      duration: Number(req.body.duration) || 0,
      caloriesBurned: Number(req.body.caloriesBurned) || 0,
      muscleGroup: req.body.muscleGroup || "",
      isPublic: Boolean(req.body.isPublic)
    });

    await workout.save();

    req.user.auraPoints += workout.isPublic ? 55 : 50;
    await req.user.save();

    return res.status(201).json(workout);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// update only the fields we consider editable from the frontend
router.put("/:id", requireAuth, async (req, res) => {
  try {
    const workout = await Workout.findById(req.params.id);

    if (!workout) {
      return res.status(404).json({ error: "Workout not found" });
    }

    if (String(workout.userId) !== String(req.user._id)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const editable = [
      "name",
      "exercises",
      "duration",
      "caloriesBurned",
      "muscleGroup",
      "isPublic"
    ];

    for (const field of editable) {
      if (req.body[field] !== undefined) {
        workout[field] = field === "duration" || field === "caloriesBurned"
          ? Number(req.body[field]) || 0
          : req.body[field];
      }
    }

    await workout.save();

    return res.json(workout);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// delete one workout belonging to the current user
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const workout = await Workout.findById(req.params.id);

    if (!workout) {
      return res.status(404).json({ error: "Workout not found" });
    }

    if (String(workout.userId) !== String(req.user._id)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await workout.deleteOne();

    return res.json({ message: "Workout deleted" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;
