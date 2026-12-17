const mongoose = require('mongoose');

const foodItemSchema = new mongoose.Schema(
    {
        externalId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        foodName: {
            type: String,
            required: true,
            trim: true
        },
        brandName: {
            type: String,
            default: ''
        },
        calories: {
            type: Number,
            default: 0
        },
        protein: {
            type: Number,
            default: 0
        }, 
        carbs: {
            type: Number,
            default: 0
        },
        fat: {
            type: Number,
            default: 0
        }
    },
    {timestamps: true}
);

module.exports = mongoose.model('FoodItem', foodItemSchema);