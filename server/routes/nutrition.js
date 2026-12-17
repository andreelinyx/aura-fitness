const express = require('express');
const FoodItem = require('../models/FoodItem');
const { requireAuth } = require ("../middleware/auth");

const router = express.Router();
console.log('USDA KEY?', process.env.USDA_API_KEY ? 'loaded' : 'missing');

//USDA sends many nutrients in one array -- helper function to find specific nutrients
function getNutrientValue(foodNutrients, nutrientNames){
  const nutrient = (foodNutrients || []).find((item) =>
    nutrientNames.includes(item.nutrientName)
  );

  return nutrient ? Number (nutrient.value) || 0 : 0;
}

//search USDA API
router.get('/search', requireAuth, async (req, res) => {
  try{
    const query = req.query.q;

    if (!query){
      return res.status(400).json({ error: "query parameter q is required"});
    }

    if (!process.env.USDA_API_KEY) {
      return res.status(400).json({ error: "USDA_API_KEY is missing in .env" });
    }    

    const url =
      `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}` +
      `&pageSize=10&api_key=${process.env.USDA_API_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    const foods = (data.foods || []).map((food) => ({
      externalId: String(food.fdcId),
      foodName: food.description,
      brandName: food.brandOwner || "",
      calories: getNutrientValue(food.foodNutrients, ["Energy"]),
      protein: getNutrientValue(food.foodNutrients, ["Protein"]),
      carbs: getNutrientValue(food.foodNutrients, ["Carbohydrate, by difference"]),
      fat: getNutrientValue(food.foodNutrients, ["Total lipid (fat)"])
    }));

    for (const item of foods){
      await FoodItem.findOneAndUpdate(
        { externalId: item.externalId },
        item,
        { upsert: true, new: true, setDefaultsOnInsert: true}
      );
    }

    return res.json(foods);
  } catch (error){
    return res.status(500).json({error: error.message});
  }
})

//caching - fetch previously saved food results from database
router.get('/cached', requireAuth, async (req, res) => {
  try{
    const search = req.query.search || "";

    const filter = search
      ? {foodName: new RegExp(search, "i")}
      : {};

    const foods = await FoodItem.find(filter).sort({updatedAt: -1}).limit(50);
    return res.json(foods);
  } catch (error){
    return res.status(500).json({error: error.message});
  }
});

module.exports = router;