const mongoose = require('mongoose');
const { Schema } = mongoose;

const InterviewSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, required: true },
    experienceLevel: { type: String, required: true },
    resumeProfileId: { type: Schema.Types.ObjectId, ref: 'ResumeProfile' }, // Link to the heavy parsed profile

    // SaaS Settings
    mode: { type: String, enum: ['Technical', 'HR'], default: 'Technical' },
    stressSimulation: { type: Boolean, default: false },
    jobDescription: { type: String }, // Optionally uploaded JD text
    matchPercentage: { type: Number }, // Generated vs JD

    questions: [{ type: Schema.Types.ObjectId, ref: 'Question' }],

    // Analytics
    overallScore: { type: Number },
    metrics: {
        technical: { type: Number },
        communication: { type: Number },
        consistency: { type: Number },
        timeEfficiency: { type: Number }
    },
    overallFeedback: { type: String },

    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Interview', InterviewSchema);
