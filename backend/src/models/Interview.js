/**
 * Interview Model
 * 
 * Manages the interview lifecycle:
 * - Session tracking
 * - Generated questions
 * - User answers
 * - Evaluation results
 * - Interview summary and readiness assessment
 */

const mongoose = require('mongoose');

// Schema for individual question
const questionSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true,
    },
    questionText: {
        type: String,
        required: true,
    },
    category: {
        type: String,
        enum: ['behavioral', 'technical', 'situational', 'project_discussion', 'system_design', 'coding_explanation', 'hr'],
        required: true,
    },
    difficulty: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', 'easy', 'medium', 'hard'],
        default: 'intermediate',
    },
    expectedKeywords: [{ type: String }],
    expectedConcepts: [{ type: String }],
    evaluationCriteria: { type: mongoose.Schema.Types.Mixed, default: {} },
    relatedSkill: { type: String, default: null },
    isFollowUp: { type: Boolean, default: false },
    parentQuestionId: { type: String, default: null },
    resumeContext: { type: String, default: null }, // what resume data triggered this question
}, { _id: false });

// Schema for answer with detailed evaluation
// Evidence item for a single answer
const answerEvidenceSchema = new mongoose.Schema({
    claim: { type: String },       // what we observed
    proof: { type: String },       // quote from answer
    verdict: { type: String, enum: ['positive', 'negative', 'neutral'], default: 'neutral' }
}, { _id: false });

const answerSchema = new mongoose.Schema({
    questionId: { type: String, required: true },
    questionText: { type: String, required: true },
    category: {
        type: String,
        enum: ['behavioral', 'technical', 'situational', 'project_discussion', 'system_design', 'coding_explanation', 'hr'],
        required: true,
    },
    answerText: { type: String, required: true },
    isFollowUp: { type: Boolean, default: false },
    answeredAt: { type: Date, default: Date.now },

    // Multi-dimensional AI evaluation
    scores: {
        overall: { type: Number, min: 0, max: 100, default: null },
        technical: { type: Number, min: 0, max: 100, default: null },
        communication: { type: Number, min: 0, max: 100, default: null },
        confidence: { type: Number, min: 0, max: 100, default: null },
        problemSolving: { type: Number, min: 0, max: 100, default: null },
        clarity: { type: Number, min: 0, max: 100, default: null },
    },
    feedback: { type: String, default: null },
    strengths: [{ type: String }],
    improvements: [{ type: String }],
    keywordsFound: [{ type: String }],
    keywordsMissed: [{ type: String }],
    evidence: [answerEvidenceSchema],
    fillerWordCount: { type: Number, default: 0 },
    wordCount: { type: Number, default: 0 },

    // Backward compat
    score: { type: Number, min: 0, max: 100, default: null },
}, { _id: false });

// Schema for interview summary
const summarySchema = new mongoose.Schema({
    overallScore: { type: Number, min: 0, max: 100, default: null },
    readinessLevel: { type: String, enum: ['Low', 'Medium', 'High'], default: null },
    strongAreas: [{ type: String }],
    weakAreas: [{ type: String }],
    weakTopics: [{ type: String }],
    commonMistakes: [{ type: String }],
    // Multi-dimensional aggregate scores
    dimensionScores: {
        technical: { type: Number, default: null },
        communication: { type: Number, default: null },
        confidence: { type: Number, default: null },
        problemSolving: { type: Number, default: null },
        clarity: { type: Number, default: null },
    },
    // Category aggregate scores (backward compat)
    categoryScores: {
        behavioral: { type: Number, default: null },
        technical: { type: Number, default: null },
        situational: { type: Number, default: null },
        project_discussion: { type: Number, default: null },
        system_design: { type: Number, default: null },
        hr: { type: Number, default: null },
    },
    recommendations: [{ type: String }],
    improvementPlan: [{ type: String }],
    feedbackSummary: { type: String, default: null },
    // Evidence items for the recruiter report
    evidenceItems: [{
        dimension: String,
        observation: String,
        quote: String,
        positive: Boolean
    }],
    readinessImpactDelta: { type: Number, default: 0 }, // how many points interview changed readiness
}, { _id: false });

const interviewSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        resume: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Resume',
            default: null, // Optional for classic, required for 4-round-mock
        },

        // Interview Type (for 4-round mock interview feature)
        interviewType: {
            type: String,
            enum: ['classic', '4-round-mock', 'claim-verification'],
            default: 'classic',
        },

        // For claim-verification type: references to the claims being tested
        claimIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Claim' }],
        verificationSessionRef: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'VerificationSession',
            default: null,
        },

        // Interview Category (Sprint 3)
        interviewCategory: {
            type: String,
            enum: ['hr', 'technical', 'project_discussion', 'system_design', 'coding_explanation', 'behavioral'],
            default: 'technical',
        },

        // Job Context
        jobRole: {
            type: String,
            required: [true, 'Job role is required'],
            trim: true,
        },
        jobDescription: { type: String, default: '' },

        // Interview difficulty
        difficulty: {
            type: String,
            enum: ['beginner', 'intermediate', 'advanced', 'easy', 'medium', 'hard'],
            default: 'intermediate',
        },

        // Extracted from JD / resume context
        extractedSkills: [{ type: String }],
        candidateProjects: [{ type: mongoose.Schema.Types.Mixed }], // from parsedResume

        // Session State
        status: {
            type: String,
            enum: ['in_progress', 'completed', 'abandoned'],
            default: 'in_progress',
        },
        currentQuestionIndex: { type: Number, default: 0 },
        totalQuestions: { type: Number, default: 0 },
        durationSeconds: { type: Number, default: 0 }, // filled on complete

        // Placement Readiness impact (filled after feedbackService runs)
        readinessImpact: {
            previousScore: { type: Number, default: null },
            newScore: { type: Number, default: null },
            delta: { type: Number, default: 0 },
        },

        // Session State
        status: {
            type: String,
            enum: ['in_progress', 'completed'],
            default: 'in_progress',
        },
        currentQuestionIndex: {
            type: Number,
            default: 0,
        },
        totalQuestions: {
            type: Number,
            default: 0,
        },

        // 4-Round Mock Interview Fields
        currentRound: {
            type: Number,
            min: 1,
            max: 4,
            default: 1,
        },
        rounds: [{
            roundNumber: {
                type: Number,
                min: 1,
                max: 4,
            },
            roundName: {
                type: String,
                enum: ['Introduction', 'Resume Deep Dive', 'Technical', 'Behavioral'],
            },
            status: {
                type: String,
                enum: ['not_started', 'in_progress', 'completed'],
                default: 'not_started',
            },
            startedAt: {
                type: Date,
                default: null,
            },
            completedAt: {
                type: Date,
                default: null,
            },
            roundScore: {
                type: Number,
                min: 0,
                max: 100,
                default: null,
            },
            roundFeedback: {
                type: String,
                default: null,
            },
            conversationHistory: [{
                questionText: String,
                answerText: String,
                score: Number,
                feedback: String,
                strengths: [String],
                improvements: [String],
                isFollowUp: Boolean,
                timestamp: {
                    type: Date,
                    default: Date.now,
                },
            }],
            metadata: {
                type: mongoose.Schema.Types.Mixed,
                default: {},
            },
        }],

        // Resume context for Round 2 personalization (4-round-mock only)
        resumeContext: {
            projects: [{
                name: String,
                technologies: [String],
                description: String,
            }],
            skills: [String],
            achievements: [String],
        },

        // Adaptive interview tracking (4-round-mock only)
        interviewContext: {
            userStrengths: [String],
            userWeaknesses: [String],
        },

        // Questions and Answers
        questions: [questionSchema],
        answers: [answerSchema],

        // Final Summary (populated on completion)
        summary: {
            type: summarySchema,
            default: null,
        },

        // Timestamps
        startedAt: {
            type: Date,
            default: Date.now,
        },
        completedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// Virtual for progress percentage
interviewSchema.virtual('progress').get(function() {
    if (this.totalQuestions === 0) return 0;
    return Math.round((this.answers.length / this.totalQuestions) * 100);
});

// Method to check if all questions are answered
interviewSchema.methods.isAllQuestionsAnswered = function() {
    return this.answers.length >= this.questions.length;
};

// Method to get next unanswered question
interviewSchema.methods.getNextQuestion = function() {
    if (this.currentQuestionIndex >= this.questions.length) {
        return null;
    }
    return this.questions[this.currentQuestionIndex];
};

// Ensure virtuals are included in JSON
interviewSchema.set('toJSON', { virtuals: true });
interviewSchema.set('toObject', { virtuals: true });

// Indexes
interviewSchema.index({ user: 1, createdAt: -1 });
interviewSchema.index({ user: 1, status: 1 });
interviewSchema.index({ user: 1, interviewType: 1, createdAt: -1 });

const Interview = mongoose.model('Interview', interviewSchema);

module.exports = Interview;
