/**
 * Feedback Service
 * 
 * Post-interview analysis pipeline:
 * 1. Aggregate per-dimension scores across all answers
 * 2. Identify weak topics + common mistakes
 * 3. Generate evidence trail (what was said → what it proved)
 * 4. Update PlacementReadiness with interview signal (20% weight)
 * 5. Add to HistoryTimeline
 */

const PlacementReadiness = require('../models/PlacementReadiness');
const HistoryTimeline = require('../models/HistoryTimeline');

// ─── Score aggregation ────────────────────────────────────────────────────────

/**
 * Aggregate dimension scores from all answers in a session
 * @param {Array} answers - answered questions with scores
 * @returns {Object} aggregate dimension scores
 */
const aggregateDimensionScores = (answers) => {
    if (!answers || answers.length === 0) {
        return { technical: 0, communication: 0, confidence: 0, problemSolving: 0, clarity: 0, overall: 0 };
    }

    const validAnswers = answers.filter(a => a.scores && a.scores.overall != null);
    if (validAnswers.length === 0) return { technical: 0, communication: 0, confidence: 0, problemSolving: 0, clarity: 0, overall: 0 };

    const avg = (field) => {
        const vals = validAnswers.map(a => a.scores?.[field] ?? 0);
        return Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
    };

    return {
        technical: avg('technical'),
        communication: avg('communication'),
        confidence: avg('confidence'),
        problemSolving: avg('problemSolving'),
        clarity: avg('clarity'),
        overall: avg('overall'),
    };
};

/**
 * Identify consistently weak topics based on missed keywords
 * @param {Array} answers
 * @returns {string[]} weak topic list
 */
const identifyWeakTopics = (answers) => {
    const missedCounts = {};
    answers.forEach(a => {
        (a.keywordsMissed || []).forEach(kw => {
            missedCounts[kw] = (missedCounts[kw] || 0) + 1;
        });
    });
    return Object.entries(missedCounts)
        .filter(([, count]) => count >= 2)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 6)
        .map(([kw]) => kw);
};

/**
 * Identify common mistakes from improvements across all answers
 * @param {Array} answers
 * @returns {string[]} common mistake list
 */
const identifyCommonMistakes = (answers) => {
    const improvementFreq = {};
    answers.forEach(a => {
        (a.improvements || []).forEach(imp => {
            const key = imp.slice(0, 50);
            improvementFreq[key] = (improvementFreq[key] || 0) + 1;
        });
    });
    return Object.entries(improvementFreq)
        .filter(([, count]) => count >= 2)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 4)
        .map(([imp]) => imp);
};

/**
 * Build category score map (behavioral/technical/hr etc.)
 * @param {Array} answers
 * @returns {Object}
 */
const buildCategoryScores = (answers) => {
    const catGroups = {};
    answers.forEach(a => {
        const cat = a.category || 'technical';
        if (!catGroups[cat]) catGroups[cat] = [];
        if (a.scores?.overall != null) catGroups[cat].push(a.scores.overall);
    });

    const result = {};
    Object.entries(catGroups).forEach(([cat, scores]) => {
        result[cat] = Math.round(scores.reduce((s, v) => s + v, 0) / scores.length);
    });
    return result;
};

/**
 * Collect top evidence items from all answers
 * @param {Array} answers
 * @param {number} limit
 * @returns {Object[]} evidence items
 */
const collectEvidenceItems = (answers, limit = 10) => {
    const items = [];
    answers.forEach(a => {
        (a.evidence || []).forEach(ev => {
            items.push({
                dimension: a.category,
                observation: ev.claim,
                quote: ev.proof || '',
                positive: ev.verdict === 'positive',
            });
        });
    });
    // Prefer evidence with quotes
    return items
        .sort((a, b) => (b.quote.length - a.quote.length))
        .slice(0, limit);
};

/**
 * Determine overall readiness level from score
 */
const scoreToReadinessLevel = (score) => {
    if (score >= 75) return 'High';
    if (score >= 50) return 'Medium';
    return 'Low';
};

/**
 * Generate improvement plan from weak topics and common mistakes
 */
const generateImprovementPlan = (weakTopics, commonMistakes, dimensionScores) => {
    const plan = [];

    if (dimensionScores.technical < 60) {
        plan.push(`Study these core concepts: ${weakTopics.slice(0, 3).join(', ') || 'fundamentals for your target role'}`);
    }
    if (dimensionScores.communication < 60) {
        plan.push('Practice STAR-format answers: Situation → Task → Action → Result');
    }
    if (dimensionScores.confidence < 60) {
        plan.push('Record yourself answering questions to reduce filler words and hedging language');
    }
    if (dimensionScores.problemSolving < 60) {
        plan.push('Practice system design and trade-off discussion on LeetCode, Pramp, or Interviewing.io');
    }
    if (commonMistakes.some(m => m.includes('STAR'))) {
        plan.push('Focus on ending every behavioral answer with a measurable result or outcome');
    }

    plan.push('Review one technical question per day and write a full answer before checking solutions');
    return plan.slice(0, 5);
};

// ─── Placement Readiness Update ───────────────────────────────────────────────

// Scoring weights (total = 100%)
const READINESS_WEIGHTS = {
    technicalSkills: 0.20,
    resumeQuality: 0.15,
    projects: 0.15,
    github: 0.15,
    interview: 0.20,    // Sprint 3 — interview is now 20%
    experience: 0.10,
    consistency: 0.05,
};

/**
 * Recalculate placement readiness score including interview signal
 * @param {Object} existingScores - existing categoryScores from PlacementReadiness
 * @param {number} interviewOverallScore - 0-100 overall interview score
 * @returns {{ newScore: number, updatedCategoryScores: Object }}
 */
const calculateUpdatedReadiness = (existingScores = {}, interviewOverallScore) => {
    const updatedCategoryScores = {
        technicalSkills: existingScores.technicalSkills || 0,
        resumeQuality: existingScores.resumeQuality || 0,
        projects: existingScores.projects || 0,
        github: existingScores.github || 0,
        experience: existingScores.experience || 0,
        consistency: existingScores.consistency || 0,
        interview: interviewOverallScore,
    };

    const newScore = Math.round(
        updatedCategoryScores.technicalSkills * READINESS_WEIGHTS.technicalSkills +
        updatedCategoryScores.resumeQuality * READINESS_WEIGHTS.resumeQuality +
        updatedCategoryScores.projects * READINESS_WEIGHTS.projects +
        updatedCategoryScores.github * READINESS_WEIGHTS.github +
        updatedCategoryScores.interview * READINESS_WEIGHTS.interview +
        updatedCategoryScores.experience * READINESS_WEIGHTS.experience +
        updatedCategoryScores.consistency * READINESS_WEIGHTS.consistency
    );

    return { newScore: Math.min(100, Math.max(0, newScore)), updatedCategoryScores };
};

// ─── Main pipeline function ───────────────────────────────────────────────────

/**
 * Run the full post-interview feedback pipeline:
 * 1. Build summary from answers
 * 2. Update PlacementReadiness
 * 3. Add timeline event
 * 
 * @param {Object} params
 * @param {Object} interviewDoc - The Interview mongoose document
 * @param {Array} answers - array of answer objects with scores
 * @param {string} userId - user ObjectId string
 * @returns {Promise<Object>} { summary, readinessImpact }
 */
const runFeedbackPipeline = async ({ interviewDoc, answers, userId }) => {
    const dimensionScores = aggregateDimensionScores(answers);
    const weakTopics = identifyWeakTopics(answers);
    const commonMistakes = identifyCommonMistakes(answers);
    const categoryScores = buildCategoryScores(answers);
    const evidenceItems = collectEvidenceItems(answers);
    const improvementPlan = generateImprovementPlan(weakTopics, commonMistakes, dimensionScores);

    const overallScore = dimensionScores.overall;
    const readinessLevel = scoreToReadinessLevel(overallScore);

    const strongAreas = [];
    const weakAreas = [];
    Object.entries(dimensionScores).forEach(([dim, score]) => {
        if (dim === 'overall') return;
        if (score >= 70) strongAreas.push(dim);
        else if (score < 55) weakAreas.push(dim);
    });

    const recommendations = [
        ...weakTopics.slice(0, 2).map(t => `Strengthen your knowledge of ${t}`),
        ...improvementPlan.slice(0, 3),
    ];

    const summary = {
        overallScore,
        readinessLevel,
        strongAreas,
        weakAreas,
        weakTopics,
        commonMistakes,
        dimensionScores,
        categoryScores,
        recommendations,
        improvementPlan,
        feedbackSummary: `You scored ${overallScore}/100 overall. ${readinessLevel === 'High' ? 'You demonstrated strong preparation.' : readinessLevel === 'Medium' ? 'There is room for improvement in key areas.' : 'Significant preparation is recommended before interviews.'}`,
        evidenceItems,
        readinessImpactDelta: 0, // filled below
    };

    // ── Update PlacementReadiness ──
    let readinessImpact = { previousScore: null, newScore: null, delta: 0 };
    try {
        const placement = await PlacementReadiness.findOne({ user: userId }).sort({ createdAt: -1 });
        if (placement) {
            const previousScore = placement.readinessScore;
            const { newScore, updatedCategoryScores } = calculateUpdatedReadiness(placement.categoryScores, overallScore);

            placement.categoryScores = updatedCategoryScores;
            placement.readinessScore = newScore;
            placement.lastInterviewId = interviewDoc._id;
            await placement.save();

            readinessImpact = { previousScore, newScore, delta: newScore - previousScore };
            summary.readinessImpactDelta = readinessImpact.delta;
        }
    } catch (err) {
        console.error('FeedbackService: Failed to update PlacementReadiness', err.message);
    }

    // ── Add to HistoryTimeline ──
    try {
        // HistoryTimeline uses a score-snapshot per user (upsert pattern)
        if (readinessImpact.newScore !== null) {
            await HistoryTimeline.findOneAndUpdate(
                { user: userId },
                {
                    $push: {
                        scores: {
                            readinessScore: readinessImpact.newScore,
                            atsScore: 0,
                            githubScore: 0,
                            projectsScore: 0,
                            timestamp: new Date(),
                        }
                    }
                },
                { upsert: true, new: true }
            );
        }
    } catch (err) {
        console.error('FeedbackService: Failed to add to HistoryTimeline', err.message);
    }

    return { summary, readinessImpact };
};

module.exports = {
    runFeedbackPipeline,
    aggregateDimensionScores,
    calculateUpdatedReadiness,
    identifyWeakTopics,
    identifyCommonMistakes,
    buildCategoryScores,
    READINESS_WEIGHTS,
};
