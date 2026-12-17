const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Exercise = require('../models/Exercise');
const FREE_EXERCISE_API_URL = 'https://oss.exercisedb.dev/api/v1/exercises';

const DEFAULT_SEARCHES = [
  'curl',
  'push up',
  'squat',
  'lunge',
  'press',
  'row',
  'deadlift',
  'plank',
  'bridge',
  'raise',
  'pull',
  'crunch'
];

function loadEnv() {
  const envPath = path.join(__dirname, '..', '.env');

  if (!fs.existsSync(envPath)) {
    return;
  }

  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);

    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
    }
  }
}

function mapExercise(item) {
  return {
    externalId: String(item.id),
    name: item.name || '',
    muscleGroup: item.target || item.bodyPart || '',
    equipment: item.equipment || '',
    instructions: Array.isArray(item.instructions) ? item.instructions : [],
    imageUrl: item.gifUrl || ''
  };
}

async function fetchExercises(search) {
  const response = await fetch(FREE_EXERCISE_API_URL);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`ExerciseDB ${response.status} for "${search}": ${body}`);
  }

  const data = await response.json();
  const pattern = new RegExp(search, 'i');
  return Array.isArray(data)
    ? data.filter((item) =>
        pattern.test(item.name || '') ||
        pattern.test(item.target || '') ||
        pattern.test(item.bodyPart || '') ||
        pattern.test(item.equipment || '')
      )
    : [];
}

async function main() {
  loadEnv();

  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/aura';
  const searches = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_SEARCHES;

  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);

  const savedIds = new Set();

  for (const search of searches) {
    console.log(`Fetching ExerciseDB results for "${search}"...`);
    const list = await fetchExercises(search);

    for (const item of list) {
      const exercise = mapExercise(item);

      if (!exercise.externalId || !exercise.name) {
        continue;
      }

      const saved = await Exercise.findOneAndUpdate(
        { externalId: exercise.externalId },
        exercise,
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );

      savedIds.add(String(saved._id));
    }
  }

  console.log(`Imported or updated ${savedIds.size} unique exercises.`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error.message);

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  process.exit(1);
});
