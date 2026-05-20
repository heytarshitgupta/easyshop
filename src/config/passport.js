const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcrypt');
const User = require('../models/User');

// Defines HOW to authenticate a user (using username + password from our MongoDB)
passport.use(new LocalStrategy(
    { usernameField: 'username' },
    async (username, password, done) => {
        try {
            // Step 1: Find user by username in MongoDB
            const user = await User.findOne({ username });
            if (!user) return done(null, false, { message: 'User not found' });

            // Step 2: Compare submitted password with hashed password in DB
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) return done(null, false, { message: 'Incorrect password' });

            // Step 3: Success - return the user object
            return done(null, user);
        } catch (err) {
            return done(err);
        }
    }
));

// SERIALIZE: What to store in session (just the user ID)
// Called once after successful login
passport.serializeUser((user, done) => {
    done(null, user._id.toString());
});

// DESERIALIZE: How to get user back from session ID on each request
// Called on every request that has a session
passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id).lean();
        done(null, user);
    } catch (err) {
        done(err);
    }
});

module.exports = passport;
