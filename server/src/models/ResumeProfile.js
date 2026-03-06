const mongoose = require('mongoose');
const { Schema } = mongoose;

const ResumeProfileSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },

    // Categorized Raw Skills
    skills: {
        frontend: [{ type: String }],
        backend: [{ type: String }],
        database: [{ type: String }],
        devops: [{ type: String }],
        other: [{ type: String }]
    },

    // Calculated Skill Strength (0-100) based on frequency and depth in projects
    skillScores: [{
        skillName: { type: String },
        score: { type: Number, default: 0 }
    }],

    projects: [{
        name: { type: String },
        techStack: [{ type: String }],
        descriptionDepth: { type: String } // High, Medium, Low
    }],

    experience: [{
        role: { type: String },
        company: { type: String },
        durationMonths: { type: Number }
    }],

    education: [{
        degree: { type: String },
        institution: { type: String }
    }],

    // AI Risk Detector Array (e.g. Buzzwords, Missing impact)
    risks: [{
        type: { type: String }, // e.g. "Buzzword", "Weak Impact"
        message: { type: String },
        suggestion: { type: String }
    }],

    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ResumeProfile', ResumeProfileSchema);
