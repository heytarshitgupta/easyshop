require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Admin = require('../src/models/Admin');

const seedAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Database connected for admin seeding...');

        const targetEmail = 'heytarshitgupta@gmail.com';
        const targetPassword = 'Admin@123';
        const targetName = 'Super Admin';

        const hashedPassword = await bcrypt.hash(targetPassword, 10);
        
        await Admin.findOneAndUpdate(
            { email: targetEmail.toLowerCase() },
            { 
                name: targetName,
                email: targetEmail.toLowerCase(), 
                password: hashedPassword 
            },
            { upsert: true, new: true }
        );

        console.log(`Admin (${targetEmail}) seeded/updated successfully! 🎉`);
        process.exit(0);
    } catch (err) {
        console.error('Seeding failed:', err);
        process.exit(1);
    }
};

seedAdmin();
