const mongoose = require('mongoose');
const { Schema } = mongoose;

const UserSchema = new Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },

    // Global Platform Analytics
    globalReadinessScore: { type: Number, default: 0 },
    weakAreas: [{
        topic: { type: String },
        frequency: { type: Number, default: 1 } // How many times they struggled with this
    }],

    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', UserSchema);
