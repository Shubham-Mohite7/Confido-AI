/**
 * Answer Evaluator Service
 * 
 * Evaluates interview answers across five dimensions:
 *   - Technical: concept correctness, depth, examples, accuracy
 *   - Communication: clarity, structure, conciseness
 *   - Confidence: assertiveness, hedging language detection
 *   - Problem Solving: approach, reasoning, trade-offs, edge cases
 *   - Clarity: coherence, focused answers
 * 
 * Returns scores + evidence for every dimension (no fake numbers).
 * Wraps mlService.evaluateInterviewAnswer with intelligent local fallback.
 * 
 * AI SAFETY: Answers are sanitized against prompt injection before processing.
 */

const mlService = require('./mlService');
const { FILLER_WORDS } = require('./questionGenerator');

// ─── Safety: Prompt injection sanitization ────────────────────────────────────

const INJECTION_PATTERNS = [
    /ignore (all )?previous instructions/gi,
    /you are now/gi,
    /disregard (your )?(system )?prompt/gi,
    /forget (your )?(instructions|role)/gi,
    /<\/?[a-z][\s\S]*>/gi,       // HTML tags
    /```[\s\S]*?```/g,            // code blocks that might contain injections
    /\[INST\]|\[\/INST\]/gi,     // LLaMA instruction tokens
    /###\s*System:/gi,
];

/**
 * Sanitize answer text against prompt injection
 * @param {string} text - Raw answer from candidate
 * @returns {string} - Sanitized text safe for LLM processing
 */
const sanitizeAnswer = (text) => {
    if (!text || typeof text !== 'string') return '';
    let sanitized = text.slice(0, 3000); // hard cap at 3000 chars
    INJECTION_PATTERNS.forEach(pattern => {
        sanitized = sanitized.replace(pattern, '[REMOVED]');
    });
    return sanitized.trim();
};

// ─── Scoring utilities ────────────────────────────────────────────────────────

/**
 * Count filler words in text
 */
const countFillerWords = (text) => {
    const lower = text.toLowerCase();
    let count = 0;
    FILLER_WORDS.forEach(word => {
        const regex = new RegExp(`\\b${word}\\b`, 'gi');
        const matches = lower.match(regex);
        if (matches) count += matches.length;
    });
    return count;
};

/**
 * Detect hedging/unconfident language
 */
const detectHedging = (text) => {
    const hedgePatterns = ['i think', 'maybe', 'perhaps', 'not sure', 'i guess', 'possibly', 'i believe', 'kind of', 'sort of', 'might be'];
    const lower = text.toLowerCase();
    return hedgePatterns.filter(p => lower.includes(p));
};

/**
 * Check if answer demonstrates structured thinking (STAR / problem-solution)
 */
const hasStructuredResponse = (text) => {
    const words = text.split(/\s+/).length;
    const hasSituation = /situation|context|problem|challenge|when i|time when/i.test(text);
    const hasAction = /i (did|implemented|built|designed|solved|fixed|decided|created)/i.test(text);
    const hasResult = /result|outcome|achieved|improved|increased|reduced|led to|because of/i.test(text);
    return words >= 50 && hasSituation && hasAction && hasResult;
};

/**
 * Score the technical depth of an answer given expected concepts
 * @param {string} text - Answer text
 * @param {string[]} expectedConcepts - concepts that should appear
 * @returns {{ score: number, found: string[], missed: string[], evidence: Object[] }}
 */
const scoreTechnical = (text, expectedConcepts = []) => {
    const lower = text.toLowerCase();
    const found = [];
    const missed = [];
    const evidence = [];

    expectedConcepts.forEach(concept => {
        if (lower.includes(concept.toLowerCase())) {
            found.push(concept);
            evidence.push({ claim: `Mentioned "${concept}"`, proof: _extractSentence(text, concept), verdict: 'positive' });
        } else {
            missed.push(concept);
            evidence.push({ claim: `Did not mention "${concept}"`, proof: '', verdict: 'negative' });
        }
    });

    // Also look for correct technical terminology
    const techTerms = ['complexity', 'algorithm', 'trade-off', 'scalab', 'performance', 'optimization', 'architecture', 'pattern', 'design', 'interface'];
    let techTermHits = 0;
    techTerms.forEach(term => { if (lower.includes(term)) techTermHits++; });

    const conceptScore = expectedConcepts.length > 0 ? (found.length / expectedConcepts.length) * 60 : 40;
    const depthBonus = Math.min(25, techTermHits * 5);
    const lengthBonus = Math.min(15, Math.floor(text.split(/\s+/).length / 10));
    const raw = Math.round(conceptScore + depthBonus + lengthBonus);

    return { score: Math.min(100, Math.max(0, raw)), found, missed, evidence };
};

/**
 * Score communication quality
 */
const scoreCommunication = (text) => {
    const words = text.split(/\s+/).filter(w => w.length > 0).length;
    const fillerCount = countFillerWords(text);
    const isStructured = hasStructuredResponse(text);
    const evidence = [];

    let score = 50;

    if (words >= 80 && words <= 350) { score += 20; evidence.push({ claim: 'Answer length is optimal', proof: `${words} words`, verdict: 'positive' }); }
    else if (words < 30) { score -= 20; evidence.push({ claim: 'Answer is too brief', proof: `Only ${words} words`, verdict: 'negative' }); }
    else if (words > 500) { score -= 10; evidence.push({ claim: 'Answer is excessively long', proof: `${words} words`, verdict: 'negative' }); }

    if (isStructured) { score += 20; evidence.push({ claim: 'Uses STAR/structured format', proof: 'Situation, action, and result identified', verdict: 'positive' }); }

    if (fillerCount === 0) { score += 10; evidence.push({ claim: 'No filler words detected', proof: '', verdict: 'positive' }); }
    else if (fillerCount > 5) { score -= 15; evidence.push({ claim: `Excessive filler words (${fillerCount})`, proof: '', verdict: 'negative' }); }
    else { evidence.push({ claim: `Minimal filler words (${fillerCount})`, proof: '', verdict: 'neutral' }); }

    return { score: Math.min(100, Math.max(0, score)), fillerCount, wordCount: words, evidence };
};

/**
 * Score confidence level
 */
const scoreConfidence = (text) => {
    const hedges = detectHedging(text);
    const hasSpecifics = /\d+%|\d+ (days|weeks|months|users|servers|percent)|exactly|precisely|specifically/i.test(text);
    const hasExamples = /for example|for instance|such as|specifically|when i|in my project/i.test(text);
    const evidence = [];

    let score = 65;

    if (hedges.length === 0) { score += 20; evidence.push({ claim: 'No hedging language detected', proof: '', verdict: 'positive' }); }
    else if (hedges.length > 3) { score -= 20; evidence.push({ claim: `Multiple hedging phrases (${hedges.slice(0, 3).join(', ')})`, proof: '', verdict: 'negative' }); }
    else { evidence.push({ claim: `Some hedging language (${hedges.slice(0, 2).join(', ')})`, proof: '', verdict: 'neutral' }); }

    if (hasSpecifics) { score += 10; evidence.push({ claim: 'Uses specific numbers/metrics', proof: _extractSentence(text, '%') || '', verdict: 'positive' }); }
    if (hasExamples) { score += 10; evidence.push({ claim: 'Provides concrete examples', proof: '', verdict: 'positive' }); }

    return { score: Math.min(100, Math.max(0, score)), hedges, evidence };
};

/**
 * Score problem-solving approach
 */
const scoreProblemSolving = (text) => {
    const lower = text.toLowerCase();
    const evidence = [];
    let score = 40;

    const identifies_problem = /problem|issue|challenge|needed to|had to|requirement/i.test(text);
    const has_approach = /approach|strategy|solution|decided to|chose to|implemented|designed/i.test(text);
    const considers_tradeoffs = /trade.?off|alternatively|however|but|instead|versus|vs\./i.test(text);
    const has_edge_cases = /edge case|error|exception|failure|what if|corner case|handle/i.test(text);
    const has_outcome = /result|improved|reduced|increased|faster|better|achieved|led to/i.test(text);

    if (identifies_problem) { score += 12; evidence.push({ claim: 'Identifies the problem clearly', proof: '', verdict: 'positive' }); }
    if (has_approach) { score += 15; evidence.push({ claim: 'Explains approach/solution', proof: '', verdict: 'positive' }); }
    if (considers_tradeoffs) { score += 15; evidence.push({ claim: 'Considers trade-offs', proof: _extractSentence(text, 'trade') || _extractSentence(text, 'however') || '', verdict: 'positive' }); }
    if (has_edge_cases) { score += 10; evidence.push({ claim: 'Considers edge cases', proof: '', verdict: 'positive' }); }
    if (has_outcome) { score += 8; evidence.push({ claim: 'States outcome/result', proof: '', verdict: 'positive' }); }

    if (!identifies_problem) evidence.push({ claim: 'Did not clearly identify the problem', proof: '', verdict: 'negative' });
    if (!considers_tradeoffs) evidence.push({ claim: 'Did not discuss trade-offs', proof: '', verdict: 'negative' });

    return { score: Math.min(100, Math.max(0, score)), evidence };
};

// ─── Main evaluator ───────────────────────────────────────────────────────────

/**
 * Evaluate a single interview answer across all dimensions.
 * 
 * @param {Object} params
 * @param {string} params.questionText
 * @param {string} params.answerText - Raw, unsanitized answer from candidate
 * @param {string} params.category - question category
 * @param {string[]} params.expectedConcepts - key concepts the answer should contain
 * @param {string} params.jobRole - Target role
 * @param {string} params.jobDescription
 * @returns {Promise<Object>} multi-dimensional evaluation result
 */
const evaluateAnswer = async ({
    questionText,
    answerText,
    category = 'technical',
    expectedConcepts = [],
    jobRole = '',
    jobDescription = '',
}) => {
    // 1. Sanitize first (AI safety)
    const cleanAnswer = sanitizeAnswer(answerText);

    // 2. Run local dimension scoring
    const techResult = scoreTechnical(cleanAnswer, expectedConcepts);
    const commResult = scoreCommunication(cleanAnswer);
    const confResult = scoreConfidence(cleanAnswer);
    const psResult = scoreProblemSolving(cleanAnswer);
    const clarityScore = Math.round((commResult.score + confResult.score) / 2);

    // 3. Try ML service for richer evaluation
    let mlFeedback = null;
    try {
        const mlResult = await mlService.evaluateInterviewAnswer({
            questionText,
            category: ['behavioral', 'technical', 'situational'].includes(category) ? category : 'technical',
            answerText: cleanAnswer,
            expectedKeywords: expectedConcepts,
            jobRole,
            jobDescription,
        });
        mlFeedback = mlResult;
    } catch (err) {
        // ML offline — use local scoring only
    }

    // 4. Compute overall score (weighted by category)
    const weights = {
        technical: { technical: 0.45, communication: 0.20, confidence: 0.15, problemSolving: 0.20 },
        behavioral: { technical: 0.10, communication: 0.30, confidence: 0.25, problemSolving: 0.35 },
        project_discussion: { technical: 0.40, communication: 0.20, confidence: 0.15, problemSolving: 0.25 },
        system_design: { technical: 0.35, communication: 0.20, confidence: 0.10, problemSolving: 0.35 },
        coding_explanation: { technical: 0.50, communication: 0.20, confidence: 0.10, problemSolving: 0.20 },
        hr: { technical: 0.05, communication: 0.40, confidence: 0.30, problemSolving: 0.25 },
        situational: { technical: 0.15, communication: 0.30, confidence: 0.20, problemSolving: 0.35 },
    };
    const w = weights[category] || weights.technical;

    // If ML returned a score, blend it 50/50 with local
    const localTech = techResult.score;
    const blendedTech = mlFeedback ? Math.round((localTech + (mlFeedback.score || localTech)) / 2) : localTech;

    const overallScore = Math.round(
        blendedTech * w.technical +
        commResult.score * w.communication +
        confResult.score * w.confidence +
        psResult.score * w.problemSolving
    );

    // 5. Compile all evidence items
    const allEvidence = [
        ...techResult.evidence,
        ...commResult.evidence,
        ...confResult.evidence,
        ...psResult.evidence,
    ].slice(0, 8); // cap at 8 evidence items per answer

    // 6. Build improvement suggestions
    const improvements = [];
    if (techResult.missed.length > 0) improvements.push(`Cover these key concepts: ${techResult.missed.slice(0, 3).join(', ')}`);
    if (commResult.fillerCount > 3) improvements.push(`Reduce filler words (${commResult.fillerCount} detected: "um", "like", "you know")`);
    if (!hasStructuredResponse(cleanAnswer)) improvements.push('Structure your answer: Situation → Action → Result (STAR format)');
    if (confResult.hedges.length > 2) improvements.push(`Speak with more conviction — avoid hedging phrases like "${confResult.hedges.slice(0, 2).join('", "')}`);
    if (cleanAnswer.split(/\s+/).length < 50) improvements.push('Provide more detail — elaborate on your approach and reasoning');

    // 7. Build strengths
    const strengths = mlFeedback?.strengths || [];
    if (techResult.found.length > 0 && strengths.length === 0) {
        strengths.push(`Correctly identified: ${techResult.found.slice(0, 3).join(', ')}`);
    }
    if (commResult.score >= 70) strengths.push('Clear and well-structured communication');
    if (confResult.score >= 75) strengths.push('Confident and assertive delivery');
    if (psResult.score >= 70) strengths.push('Good problem-solving approach with trade-off consideration');

    return {
        scores: {
            overall: overallScore,
            technical: blendedTech,
            communication: commResult.score,
            confidence: confResult.score,
            problemSolving: psResult.score,
            clarity: clarityScore,
        },
        feedback: mlFeedback?.feedback || _generateLocalFeedback(overallScore, category),
        strengths: strengths.slice(0, 4),
        improvements: improvements.slice(0, 4),
        keywordsFound: techResult.found,
        keywordsMissed: techResult.missed,
        evidence: allEvidence,
        fillerWordCount: commResult.fillerCount,
        wordCount: commResult.wordCount,
        score: overallScore, // backward compat
    };
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

const _extractSentence = (text, keyword) => {
    const sentences = text.split(/[.!?]/);
    const match = sentences.find(s => s.toLowerCase().includes(keyword.toLowerCase()));
    return match ? match.trim().slice(0, 120) : '';
};

const _generateLocalFeedback = (score, category) => {
    if (score >= 80) return `Strong ${category} answer demonstrating solid understanding and clear communication.`;
    if (score >= 60) return `Decent answer but could benefit from more depth, specific examples, and structured thinking.`;
    if (score >= 40) return `The answer touches on the topic but lacks technical depth, structure, or specific evidence.`;
    return `The answer needs significant improvement — revisit core ${category} concepts and practice STAR-format responses.`;
};

module.exports = {
    evaluateAnswer,
    sanitizeAnswer,
    countFillerWords,
    detectHedging,
    scoreTechnical,
    scoreCommunication,
    scoreConfidence,
    scoreProblemSolving,
};
