const mongoose = require('mongoose');

const exerciseSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    externalId: {
      type: String,
      sparse: true
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 200
    },
    muscleGroup: {
      type: String,
      default: '',
      trim: true
    },
    equipment: {
      type: String,
      default: '',
      trim: true
    },
    instructions: {
      type: [String],
      default: []
    },
    imageUrl: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

exerciseSchema.index(
  { owner: 1, externalId: 1 },
  { unique: true, sparse: true }
);

module.exports = mongoose.model('Exercise', exerciseSchema);