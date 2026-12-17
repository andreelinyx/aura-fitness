require('dotenv').config(); //load .env file

var createError = require('http-errors');     //helper for http errors
var express = require('express');             //express
var cookieParser = require('cookie-parser');  //middleware for cookies
var cors = require('cors');                   //cors - connects Angular frontend
var path = require('path');                   //path helper for safe filesystem paths
var session = require('express-session');     //session middleware to keep users logged in
var passport = require('passport');           //passport for authentication
var logger = require('morgan');               //morgan - logs requests in the terminal
var connectDB = require('./config/database'); //mongoDB connection

//Route files
var authRouter = require('./routes/auth');
var workoutsRouter = require('./routes/workouts');
var mealsRouter = require('./routes/meals');
var exercisesRouter = require('./routes/exercises');
var nutritionRouter = require('./routes/nutrition');
var usersRouter = require('./routes/user');
var adminRouter = require('./routes/admin');

var app = express();

// -----------------------------
// Database
// -----------------------------
connectDB();

// -----------------------------
// Passport
// -----------------------------
require('./config/passport')(passport);

// -----------------------------
// Middleware
// -----------------------------
app.use(logger('dev')); //morgan logging - every request gets logged in the terminal
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:4200',
    credentials: true
  })
);  //allows requests from Angular frontend
app.use(express.json());  //read JSON request bodies
app.use(express.urlencoded({ extended: false })); //read URL-encoded form data
app.use(cookieParser());  //read cookies
app.use(
  session({
    name: 'aura_sid',
    secret: process.env.SESSION_SECRET || 'aura-dev-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000 * 60 * 60 * 24 * 7
    }
  })
);  //creates session cookie and stores login session data
app.use(passport.initialize());   //turns Passport on
app.use(passport.session());      //restores logged-in user from session cookie
// Serve uploaded profile images from a folder outside the application source tree.
app.use('/uploads', express.static(path.resolve(__dirname, '../../profile-uploads')));

// -----------------------------
// Routes
// -----------------------------
app.use('/api/auth', authRouter);
app.use('/api/workouts', workoutsRouter);
app.use('/api/meals', mealsRouter);
app.use('/api/exercises', exercisesRouter);
app.use('/api/nutrition', nutritionRouter);
app.use('/api/users', usersRouter);
app.use('/api/admin', adminRouter);

// Health check - test endpoint to check if server is alive
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString()});
});


// -----------------------------
// Serve Angular frontend
// -----------------------------
// -----------------------------
// Serve Angular frontend
// -----------------------------
const clientDistPath = path.resolve(__dirname, '../client/dist/task-manager/browser');

app.use(express.static(clientDistPath));

app.get(/^\/(?!api|uploads).*/, function (req, res) {
  res.sendFile(path.join(clientDistPath, 'index.html'));
});

// -----------------------------
// Catch 404
// -----------------------------
app.use(function(req, res, next) {
  next(createError(404, 'Route not found'));
});

// -----------------------------
// Global error handler
// -----------------------------
app.use(function (err, req, res, next) {
  console.error('Unhandled error:', err);

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Uploaded image is too large. Please choose a smaller photo.'
    });
  }

  res.status(err.status || 500).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message
  });
});

module.exports = app;