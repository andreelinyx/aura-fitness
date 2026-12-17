/*
*citation: passport-demo/server.js
*/

const express = require("express");
const passport = require("passport");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

//create a new account
router.post("/register", async (req, res) => {
  try{
    const { username, email, password, fullName } = req.body;
  
    if (!username || !email || !password){
      return res.status(400).json({ error: "username, email, and password required" });
    }

    const existing = await User.findOne({
      $or: [{ username}, { email}]
    });

    if (existing){
      return res.status(400).json({ error: "username or email already exists" });
    }

    const user = new User({
      username,
      email,
      fullName
    });

    await user.setPassword(password);
    await user.save();

    return res.status(201).json({ message: "user registered successfully" });
  } catch (error){
    return res.status(500).json({ error: error.message });
  }
});

//login
router.post("/login", (req, res, next) => {
  passport.authenticate("local", (error, user, info) => {
    if (error) {
      return next(error);
    }

    if (!user) {
      return res.status(401).json({ error: info?.message || "Invalid username or password" });
    }

    // req.logIn is the Passport step that writes the user id into the session.
    req.logIn(user, (loginError) => {
      if (loginError) {
        return next(loginError);
      }

      return res.json({
        message: "Logged in",
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          fullName: user.fullName || "",
          role: user.role,
          auraPoints: user.auraPoints
        }
      });
    });
  })(req, res, next);
});

//destroy Passport session and clear browser cookie
router.post('/logout', (req, res, next) => {
  req.logout((error) => {
    if (error) {
      return next(error);
    }

    req.session.destroy((destroyError) => {
      if (destroyError){
        return next(destroyError);
      }

      res.clearCookie("aura_sid");
      return res.json({message: "you are logged out"});
    });
  });
});

//let logged in user change their own passport
router.post("/change-password", requireAuth, async(req, res) =>{
  try{
    const {oldPassword, newPassword} = req.body;
    
    if (!oldPassword || !newPassword){
      return res.status(400).json({ error: "old password and new password are required"});
    }

    const valid = await req.user.comparePassword(oldPassword);
    if (!valid){
      return res.status(401).json({ error: "old password is incorrect"});
    }

    req.user.setPassword(newPassword);
    await req.user.save();

    return res.json({message: "password changed"});
  } catch (error){
    return res.status(500).json({error: error.message});
  }
});

router.get('/api/me', (req, res) => {
  if (req.isAuthenticated()) {
    return res.json({ user: { id: req.user.id, username: req.user.username } });
  }
  res.status(401).json({ user: null });
});

//get user info
router.get("/me", requireAuth, (req, res) => {
  return res.json({
    id: req.user._id,
    username: req.user.username,
    email: req.user.email,
    fullName: req.user.fullName,
    role: req.user.role,
    auraPoints: req.user.auraPoints,
    isEnabled: req.user.isEnabled,
    heightCm: req.user.heightCm,
    weightKg: req.user.weightKg,
    goalWeightKg: req.user.goalWeightKg,
    unitSystem: req.user.unitSystem || 'metric',
    age: req.user.age,
    sex: req.user.sex,
    profileImageUrl: req.user.profileImageUrl,
    profileVisibility: req.user.profileVisibility
  })
});

module.exports = router;
