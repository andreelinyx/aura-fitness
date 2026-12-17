const LocalStrategy = require("passport-local").Strategy; //passport local strategy - login with username/password
const User = require("../models/User");                   //user model from MongoDB

module.exports = function (passport) {
  // LocalStrategy = checks username and password during login
  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await User.findOne({ username }); //find user by username

        if (!user) {
          return done(null, false, { message: "Invalid username or password" });
        }

        // block disabled accounts from logging in
        if (!user.isEnabled) {
          return done(null, false, { message: "This account is disabled" });
        }

        const valid = await user.comparePassword(password || ""); //compare entered password with hashed password
        if (!valid) {
          return done(null, false, { message: "Invalid username or password" });
        }

        return done(null, user); //login success
      } catch (error) {
        return done(error); //something went wrong in login
      }
    })
  );

  // save user id into session after login
  passport.serializeUser((user, done) => {
    done(null, String(user._id));
  });

  // use saved user id from session cookie to rebuild req.user
  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id);
      done(null, user || false);
    } catch (error) {
      done(error);
    }
  });
};
