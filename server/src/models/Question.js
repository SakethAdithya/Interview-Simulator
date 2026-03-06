const mongoose = require('mongoose');
const { Schema } = mongoose;

const QuestionSchema = new Schema({
    interviewId: { type: Schema.Types.ObjectId, ref: 'Interview', required: true },
    category: { type: String, enum: ['Project', 'Scenario', 'HR', 'System Design', 'Follow-up', 'General'], default: 'General' },
    parentQuestionId: { type: Schema.Types.ObjectId, ref: 'Question' }, // For dynamic follow-up chains

    questionText: { type: String, required: true },

    userAnswerTranscript: { type: String },
    aiFeedbackText: { type: String },

    // Detailed Analytics
    score: { type: Number }, // Technical Accuracy
    confidenceScore: { type: Number }, // Pace/Tone
    structureScore: { type: Number }, // e.g. Used STAR method
    fillerWordsDetected: { type: Number, default: 0 },
    speakingSpeedWPM: { type: Number }

});

module.exports = mongoose.model('Question', QuestionSchema);
