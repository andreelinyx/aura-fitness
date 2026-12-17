require('dotenv').config();

const mongoose = require('mongoose');
const User = require('../models/User');

async function seedUsers() {
  await mongoose.connect(process.env.MONGO_URI);

  for (let i = 1; i <= 5000; i++) {
    const number = String(i).padStart(4, '0');

    const user = new User({
      username: `demo${number}`,
      email: `demo${number}@example.com`,
      fullName: `Demo User ${number}`,
      password: 'password123',
      role: 'user',
      auraPoints: Math.floor(Math.random() * 3000),
      isEnabled: true,
      age: 18 + (i % 30),
      sex: i % 2 === 0 ? 'Female' : 'Male',
      heightCm: 150 + (i % 40),
      weightKg: 50 + (i % 45),
      goalWeightKg: 48 + (i % 35),
      unitSystem: 'metric',
      profileVisibility: 'public',
      profileImageUrl: ''
    });

    const exists = await User.findOne({
      $or: [
        { username: user.username },
        { email: user.email }
      ]
    });

    if (!exists) {
      await user.save();
    }
  }

  console.log('5000 users seeded');
  await mongoose.disconnect();
}

seedUsers().catch((error) => {
  console.error(error);
  process.exit(1);
});
