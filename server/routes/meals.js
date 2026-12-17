const express = require("express");
const Meal = require("../models/Meal");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

//list meals belonging to the currently logged-in user
router.get("/", requireAuth, async (req, res) => {
  try{
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
    const sortField = req.query.sort || "loggedDate";
    const sortOrder = req.query.order === "asc" ? 1 : -1;
    const mealType = req.query.mealType;
    const foodName = req.query.foodName;

    const filter = {
      userId: req.user._id
    };

    //do i really need this?
    if (mealType){
      filter.mealType = mealType;
    }

    if (foodName){
      filter.foodName = new RegExp(foodName, "i");
    }

    const total = await Meal.countDocuments(filter);

    const meals = await Meal.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.json({
      page, limit, total, meals
    });
  } catch (error){
    return res.status(500).json({error: error.message});
  }
});

//read one saved meal belonging to the logged-in user
router.get("/:id", requireAuth, async (req, res) => {
  try{
    const meal = await Meal.findById(req.params.id);

    if (!meal){
      return res.status(404).json({ error: "meal not found"});
    }

    if (String(meal.userId) !== String(req.user._id)){
      return res.status(403).json({ error: "forbidden"});
    }

    return res.json(meal);
  }catch (error){
    return res.status(500).json({error: error.message});
  }
});

//create a new meal and award points
router.post("/", requireAuth, async (req, res) =>{
  try{
    if (!req.body.foodName){
      return res.status(400).json({error: "food name is required"});
    }

    const meal = new Meal({
      userId: req.user._id,
      mealType: req.body.mealType,
      foodName: req.body.foodName,
      calories: Number(req.body.calories) || 0,
      protein: Number(req.body.protein) || 0,
      carbs: Number(req.body.carbs) || 0,
      fat: Number(req.body.fat) || 0,
      loggedDate: req.body.loggedDate || new Date()
    });

    await meal.save();

    req.user.auraPoints += 10;
    await req.user.save();

    return res.status(201).json(meal);
  } catch (error){
    return res.status(500).json({ error: error.message});
  }
});

//update an existing meal
router.put("/:id", requireAuth, async (req, res) =>{
  try{
    const meal = await Meal.findById(req.params.id);

    if (!meal){
      return res.status(404).json({error: "meal not found"});
    }

    if (String(meal.userId) !== String(req.user._id)){
      return res.status(403).json({error: "forbidden"});
    }

    const editable = [
      "mealType",
      "foodName",
      "calories",
      "protein",
      "carbs",
      "fat",
      "loggedDate"
    ];

    for (const field of editable) {
      if (req.body[field] !== undefined) {
        meal[field] = ["calories", "protein", "carbs", "fat"].includes(field)
          ? Number(req.body[field]) || 0
          : req.body[field];
      }
    }

    await meal.save();
    return res.json(meal);
  } catch (error){
    return res.status(500).json({error: error.message});
  }
});

//delete a meal
router.delete("/:id", requireAuth, async(req, res) =>{
  try{
    const meal = await Meal.findById(req.params.id);

    if (!meal){
      return res.status(404).json({ error: "meal not found"});
    }

    if (String(meal.userId) !== String(req.user._id)){
      return res.status(403).json({error: "forbidden"});
    }

    await meal.deleteOne();

    return res.json({message: "meal deleted"});
  } catch (error){
    return res.status(500).json({error: error.message});
  }
});

module.exports = router;