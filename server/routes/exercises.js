const express = require("express");
const Exercise = require("../models/Exercise");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
const FREE_EXERCISE_API_URL = "https://oss.exercisedb.dev/api/v1/exercises";

// Normalize third-party ExerciseDB data into the shape our own app expects.
function mapExercise(item) {
  return {
    externalId: String(item.exerciseId || ""),
    name: item.name || "",
    muscleGroup:
      Array.isArray(item.targetMuscles) && item.targetMuscles.length
        ? item.targetMuscles.join(" / ")
        : Array.isArray(item.bodyParts) && item.bodyParts.length
          ? item.bodyParts.join(" / ")
          : "",
    equipment:
      Array.isArray(item.equipments) && item.equipments.length
        ? item.equipments.join(", ")
        : "",
    instructions: Array.isArray(item.instructions) ? item.instructions : [],
    imageUrl: item.gifUrl || ""
  };
}

// List exercises already stored in our database.
router.get("/", requireAuth, async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 100);
    const search = req.query.search || "";
    const muscleGroup = req.query.muscleGroup;

    const filter = { owner: req.user._id };

    if (search) {
      filter.name = new RegExp(search, "i");
    }

    if (muscleGroup) {
      filter.muscleGroup = muscleGroup;
    }

    let total = await Exercise.countDocuments(filter);

    const exercises = await Exercise.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.json({
      page,
      limit,
      total,
      exercises
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// Import exercise results from the free ExerciseDB endpoint, or fall back to seed data if the API is unavailable.
router.get("/import", requireAuth, async (req, res) => {
  try {
    const search = req.query.search;

    if (!search) {
      return res.status(400).json({ error: "search query is required" });
    }

    const pattern = new RegExp(search, "i");

    try {
      const response = await fetch(FREE_EXERCISE_API_URL);

      if (!response.ok) {
        throw new Error(`ExerciseDB responded with status ${response.status}`);
      }

      const data = await response.json();
      const rawExercises = Array.isArray(data)
        ? data
        : Array.isArray(data.data)
          ? data.data
          : Array.isArray(data.exercises)
            ? data.exercises
            : [];

      const list = rawExercises.filter((item) =>
        pattern.test(item.name || "") ||
        (Array.isArray(item.targetMuscles) &&
          item.targetMuscles.some((value) => pattern.test(value || ""))) ||
        (Array.isArray(item.bodyParts) &&
          item.bodyParts.some((value) => pattern.test(value || ""))) ||
        (Array.isArray(item.equipments) &&
          item.equipments.some((value) => pattern.test(value || "")))
      );

      const mapped = [];

      for (const item of list.slice(0, 10)) {
        const exercise = mapExercise(item);
        const saved = await Exercise.findOneAndUpdate(
          { owner: req.user._id, externalId: exercise.externalId },
          { ...exercise, owner: req.user._id },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        mapped.push(saved);
      }

      return res.json({
        source: "exercisedb-free",
        exercises: mapped
      });
    } catch (error) {
      console.error("ExerciseDB fetch failed:", error);

      return res.status(502).json({
        error: "ExerciseDB could not be reached."
      });
    }
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;