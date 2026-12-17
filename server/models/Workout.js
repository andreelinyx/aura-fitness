const mongoose = require('mongoose');

const workoutExerciseSchema = new mongoose.Schema(
  {
    exerciseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exercise'
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    sets: {
      type: Number,
      min: 0,
      default: 0
    },
    reps: {
      type: Number,
      min: 0,
      default: 0
    },
    weight: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  { _id: false }
);

const workoutSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Workout name is required'],
      trim: true,
      maxlength: 200
    },
    exercises: {
      type: [workoutExerciseSchema],
      default: []
    },
    duration: {
      type: Number,
      required: true,
      min: 0
    },
    caloriesBurned: {
      type: Number,
      required: true,
      min: 0
    },
    muscleGroup: {
      type: String,
      default: '',
      trim: true
    },
    isPublic: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Workout', workoutSchema);