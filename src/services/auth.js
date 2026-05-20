const User = require('../models/User');
const bcrypt = require('bcrypt');

const registerUser = async (username, email, password) => {
    try {
        const existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if (existingUser) return { error: "User already exists!" };

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ username, email, password: hashedPassword });
        await newUser.save();
        return { success: true, message: "User registered successfully!" };
    } catch (err) {
        return { error: err.message };
    }
};

const loginUser = async (username, password) => {
    try {
        const user = await User.findOne({ username });
        if (!user) return { error: "User not found!" };

        if (user.isBlocked) return { error: "Account blocked. Contact admin." };

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return { error: "Invalid credentials!" };

        return { 
            success: true, 
            user: { id: user._id.toString(), username: user.username, email: user.email } 
        };
    } catch (err) {
        return { error: err.message };
    }
};

module.exports = { registerUser, loginUser };
