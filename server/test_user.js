const mongoose = require('mongoose');
require('dotenv').config();

async function test() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const User = require('./src/models/User');
        const user = await User.findOne({ email: 'saketaditya72@gmail.com' });
        console.log('USER_EXISTS:', !!user);
    } catch (e) {
        console.error('Error:', e);
    } finally {
        process.exit(0);
    }
}
test();
