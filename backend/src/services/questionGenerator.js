/**
 * Question Generator Service
 * 
 * Generates interview questions that are:
 * - Resume-aware (references candidate's actual projects/skills)
 * - Role + category specific (not generic)
 * - Adaptive difficulty (adjusts based on previous scores)
 * - Follow-up capable (probes deeper based on the answer given)
 * 
 * Wraps mlService.generateInterviewQuestion with rich local fallback.
 */

const mlService = require('./mlService');

// ─── Question bank per category ──────────────────────────────────────────────

const QUESTION_BANKS = {
    hr: {
        beginner: [
            { text: "Tell me about yourself and why you're interested in this role.", concepts: ['introduction', 'motivation', 'fit'] },
            { text: "Where do you see yourself in 5 years?", concepts: ['ambition', 'career plan', 'growth'] },
            { text: "What are your biggest strengths and weaknesses?", concepts: ['self-awareness', 'honesty', 'improvement'] },
            { text: "Why should we hire you over other candidates?", concepts: ['value proposition', 'differentiation'] },
            { text: "How do you handle stress and pressure?", concepts: ['resilience', 'coping', 'professionalism'] },
        ],
        intermediate: [
            { text: "Describe a situation where you had to work with a difficult team member.", concepts: ['conflict resolution', 'EQ', 'collaboration'] },
            { text: "Tell me about a time you failed. What did you learn?", concepts: ['failure', 'growth mindset', 'accountability'] },
            { text: "How do you prioritize tasks when you have multiple deadlines?", concepts: ['time management', 'prioritization', 'execution'] },
        ],
        advanced: [
            { text: "Describe your leadership style and give an example where it was effective.", concepts: ['leadership', 'influence', 'outcomes'] },
            { text: "How do you drive alignment when stakeholders have conflicting views?", concepts: ['negotiation', 'stakeholder management', 'decision making'] },
        ],
    },
    technical: {
        beginner: [
            { text: "Explain the difference between a stack and a queue.", concepts: ['data structures', 'LIFO', 'FIFO'] },
            { text: "What is the difference between GET and POST HTTP methods?", concepts: ['HTTP', 'REST', 'stateless'] },
            { text: "What is a RESTful API?", concepts: ['REST', 'API design', 'stateless', 'HTTP verbs'] },
            { text: "Explain Object-Oriented Programming concepts.", concepts: ['OOP', 'encapsulation', 'inheritance', 'polymorphism'] },
            { text: "What is the time complexity of binary search?", concepts: ['algorithms', 'O(log n)', 'divide and conquer'] },
        ],
        intermediate: [
            { text: "How does indexing work in a database, and when would you use it?", concepts: ['database', 'indexing', 'query optimization', 'B-tree'] },
            { text: "Explain the CAP theorem.", concepts: ['distributed systems', 'consistency', 'availability', 'partition tolerance'] },
            { text: "What is the difference between SQL and NoSQL databases?", concepts: ['database design', 'schema', 'scalability', 'use cases'] },
            { text: "How does JWT authentication work?", concepts: ['security', 'JWT', 'tokens', 'stateless auth'] },
            { text: "Explain the event loop in Node.js.", concepts: ['Node.js', 'async', 'non-blocking', 'event loop', 'call stack'] },
        ],
        advanced: [
            { text: "How would you design a rate limiting system for an API?", concepts: ['system design', 'rate limiting', 'token bucket', 'sliding window', 'redis'] },
            { text: "Explain how you would handle database migrations with zero downtime.", concepts: ['migrations', 'backward compatibility', 'blue-green', 'zero downtime'] },
            { text: "How does garbage collection work in modern languages?", concepts: ['memory management', 'GC', 'reference counting', 'mark and sweep'] },
        ],
    },
    behavioral: {
        beginner: [
            { text: "Tell me about a time you went above and beyond for a project.", concepts: ['initiative', 'ownership', 'quality'] },
            { text: "Describe a time you had to learn a new skill quickly.", concepts: ['learning agility', 'self-teaching', 'adaptability'] },
        ],
        intermediate: [
            { text: "Give me an example of when you had to make a decision without complete information.", concepts: ['decision making', 'ambiguity', 'risk assessment'] },
            { text: "Tell me about a project you're most proud of and why.", concepts: ['accomplishment', 'impact', 'technical depth'] },
            { text: "Describe a time when you disagreed with your team lead. How did you handle it?", concepts: ['professional disagreement', 'communication', 'respect'] },
        ],
        advanced: [
            { text: "Tell me about a time you drove a significant technical improvement in your organization.", concepts: ['technical leadership', 'impact', 'influence', 'change management'] },
        ],
    },
    project_discussion: {
        beginner: [
            { text: "Walk me through one of your projects from start to finish.", concepts: ['project lifecycle', 'planning', 'execution', 'outcome'] },
            { text: "What was the biggest technical challenge in your projects and how did you solve it?", concepts: ['problem solving', 'debugging', 'technical depth'] },
        ],
        intermediate: [
            { text: "How did you decide on the tech stack for your project?", concepts: ['decision making', 'trade-offs', 'requirements analysis'] },
            { text: "If you had to rebuild this project from scratch, what would you do differently?", concepts: ['reflection', 'lessons learned', 'technical maturity'] },
            { text: "How did you handle testing and quality assurance in your project?", concepts: ['testing', 'QA', 'TDD', 'code quality'] },
        ],
        advanced: [
            { text: "How did you ensure your project was scalable? What bottlenecks did you anticipate?", concepts: ['scalability', 'architecture', 'load testing', 'caching'] },
            { text: "Explain the data model design of your project and why you made those choices.", concepts: ['data modeling', 'schema design', 'normalization', 'relationships'] },
        ],
    },
    system_design: {
        beginner: [
            { text: "How would you design a URL shortener like bit.ly?", concepts: ['system design', 'hashing', 'database', 'scalability'] },
            { text: "Design a simple todo list application backend.", concepts: ['API design', 'CRUD', 'database schema'] },
        ],
        intermediate: [
            { text: "How would you design a notification system that can send 1 million notifications per day?", concepts: ['message queues', 'pub-sub', 'scalability', 'async processing'] },
            { text: "Design a caching layer for a high-traffic e-commerce product page.", concepts: ['caching', 'Redis', 'cache invalidation', 'CDN'] },
        ],
        advanced: [
            { text: "How would you design a distributed job scheduler?", concepts: ['distributed systems', 'scheduling', 'fault tolerance', 'coordination'] },
            { text: "Design a real-time collaborative document editing system like Google Docs.", concepts: ['operational transform', 'CRDTs', 'WebSockets', 'conflict resolution'] },
        ],
    },
    coding_explanation: {
        beginner: [
            { text: "Walk me through how you would reverse a string without using built-in reverse functions.", concepts: ['arrays', 'iteration', 'two pointers'] },
            { text: "How would you find duplicates in an array?", concepts: ['hash maps', 'sets', 'time/space trade-offs'] },
        ],
        intermediate: [
            { text: "Explain how you would implement a debounce function.", concepts: ['closures', 'timers', 'performance optimization'] },
            { text: "Walk me through implementing a binary search tree.", concepts: ['trees', 'recursion', 'BST properties', 'traversal'] },
        ],
        advanced: [
            { text: "Explain how you would implement an LRU cache.", concepts: ['doubly linked list', 'hash map', 'O(1) operations', 'cache eviction'] },
            { text: "How would you implement a concurrent task queue with limited workers?", concepts: ['concurrency', 'worker pools', 'promises', 'back pressure'] },
        ],
    },
};

// Common filler words to detect in answers
const FILLER_WORDS = ['um', 'uh', 'like', 'you know', 'basically', 'literally', 'sort of', 'kind of', 'right', 'so yeah'];

// ─── Difficulty adjuster ──────────────────────────────────────────────────────

/**
 * Determine difficulty tier based on previous answer scores
 * @param {number[]} previousScores - Scores from already-answered questions
 * @returns {'beginner'|'intermediate'|'advanced'}
 */
const determineDifficulty = (previousScores = []) => {
    if (previousScores.length === 0) return 'intermediate';
    const avg = previousScores.reduce((s, v) => s + v, 0) / previousScores.length;
    if (avg >= 80) return 'advanced';
    if (avg >= 55) return 'intermediate';
    return 'beginner';
};

// ─── Resume-aware question generation ────────────────────────────────────────

/**
 * Generate a project-specific question from candidate's resume project
 * @param {Object} project - project object { name, technologies, description }
 * @param {string} category - question category
 * @returns {Object} question object
 */
const generateProjectQuestion = (project, category = 'project_discussion') => {
    const techs = (project.technologies || []).join(', ') || 'the technologies used';
    const templates = [
        {
            text: `You mentioned building "${project.name}". Can you explain the architecture and key design decisions?`,
            concepts: ['architecture', 'design decisions', 'technical depth', 'trade-offs'],
        },
        {
            text: `In your project "${project.name}", you used ${techs}. Why did you choose these technologies?`,
            concepts: ['technology selection', 'trade-offs', 'requirements analysis'],
        },
        {
            text: `What was the most technically challenging part of "${project.name}" and how did you solve it?`,
            concepts: ['problem solving', 'technical depth', 'debugging', 'persistence'],
        },
        {
            text: `How would you improve "${project.name}" if you had more time?`,
            concepts: ['reflection', 'scalability', 'technical maturity', 'product thinking'],
        },
    ];
    const template = templates[Math.floor(Math.random() * templates.length)];
    return {
        text: template.text,
        category,
        concepts: template.concepts,
        resumeContext: `from project: ${project.name}`,
    };
};

// ─── Follow-up generation ─────────────────────────────────────────────────────

/**
 * Generate a probing follow-up question based on the student's answer
 * @param {string} questionText - Original question
 * @param {string} answerText - Student's answer
 * @param {string} category - Question category
 * @returns {Object} follow-up question object
 */
const generateFollowUpQuestion = (questionText, answerText, category) => {
    const answerLower = answerText.toLowerCase();
    const followUps = [];

    // Technology-specific follow-ups
    if (answerLower.includes('mongodb')) {
        followUps.push({ text: "Why did you choose MongoDB over a relational database like PostgreSQL?", concepts: ['database trade-offs', 'schema design', 'use case analysis'] });
    }
    if (answerLower.includes('react')) {
        followUps.push({ text: "How did you manage state in your React application — and why did you choose that approach?", concepts: ['state management', 'React patterns', 'Redux', 'Context API'] });
    }
    if (answerLower.includes('docker')) {
        followUps.push({ text: "Can you walk me through your Docker setup — how many containers, what's in each one?", concepts: ['containerization', 'services', 'networking', 'orchestration'] });
    }
    if (answerLower.includes('cache') || answerLower.includes('redis')) {
        followUps.push({ text: "How do you handle cache invalidation — what's your strategy when the underlying data changes?", concepts: ['cache invalidation', 'consistency', 'TTL', 'events'] });
    }
    if (answerLower.includes('api')) {
        followUps.push({ text: "How did you handle API authentication and authorization?", concepts: ['security', 'JWT', 'OAuth', 'middleware'] });
    }
    if (answerLower.includes('test') || answerLower.includes('testing')) {
        followUps.push({ text: "What was your testing strategy? What types of tests did you write?", concepts: ['unit tests', 'integration tests', 'coverage', 'TDD'] });
    }

    // Generic probe follow-ups
    const generic = [
        { text: "Can you explain that in more detail — specifically the implementation?", concepts: ['depth', 'technical specifics'] },
        { text: "What trade-offs did you consider when making that decision?", concepts: ['trade-offs', 'decision making', 'engineering judgment'] },
        { text: "How would this approach scale to 10x the current load?", concepts: ['scalability', 'performance', 'architecture'] },
        { text: "What would you do differently if you were starting this over today?", concepts: ['reflection', 'growth', 'technical maturity'] },
    ];

    const pool = followUps.length > 0 ? followUps : generic;
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    return {
        ...chosen,
        category,
        isFollowUp: true,
    };
};

// ─── Main generation function ─────────────────────────────────────────────────

/**
 * Generate the next interview question
 * 
 * @param {Object} params
 * @param {string} params.jobRole - Target role
 * @param {string} params.interviewCategory - Interview type/category
 * @param {Array}  params.previousScores - Scores from previous answers
 * @param {Array}  params.candidateProjects - From parsedResume.projects
 * @param {Array}  params.candidateSkills - From parsedResume.skills
 * @param {Array}  params.answeredQuestions - Already answered question texts (for dedup)
 * @param {Object} params.lastAnswer - { questionText, answerText } for follow-up logic
 * @param {boolean} params.shouldFollowUp - Force a follow-up question
 * @param {string} params.jobDescription - JD text for ML-enhanced generation
 * @returns {Promise<Object>} question object
 */
const generateNextQuestion = async ({
    jobRole,
    interviewCategory = 'technical',
    previousScores = [],
    candidateProjects = [],
    candidateSkills = [],
    answeredQuestions = [],
    lastAnswer = null,
    shouldFollowUp = false,
    jobDescription = '',
}) => {
    // 1. If follow-up is needed
    if (shouldFollowUp && lastAnswer?.answerText) {
        const followUp = generateFollowUpQuestion(
            lastAnswer.questionText,
            lastAnswer.answerText,
            interviewCategory
        );
        const questionId = `q_followup_${Date.now()}`;
        return {
            id: questionId,
            questionText: followUp.text,
            category: followUp.category || interviewCategory,
            difficulty: 'intermediate',
            expectedKeywords: followUp.concepts || [],
            expectedConcepts: followUp.concepts || [],
            isFollowUp: true,
            resumeContext: null,
        };
    }

    // 2. Try to use a candidate's project for project_discussion category
    if (interviewCategory === 'project_discussion' && candidateProjects.length > 0) {
        // Pick a project not yet asked about
        const askedContexts = answeredQuestions.map(q => q.resumeContext || '');
        const unusedProject = candidateProjects.find(p => !askedContexts.some(ctx => ctx.includes(p.name)));
        if (unusedProject) {
            const projQ = generateProjectQuestion(unusedProject, 'project_discussion');
            const questionId = `q_proj_${Date.now()}`;
            return {
                id: questionId,
                questionText: projQ.text,
                category: 'project_discussion',
                difficulty: 'intermediate',
                expectedKeywords: projQ.concepts,
                expectedConcepts: projQ.concepts,
                isFollowUp: false,
                resumeContext: projQ.resumeContext,
            };
        }
    }

    // 3. Try ML service for intelligent generation
    try {
        const mlQuestion = await mlService.generateInterviewQuestion({
            roundNumber: 2,
            jobRole,
            jobDescription,
            resumeContext: candidateProjects.length > 0 ? { projects: candidateProjects, skills: candidateSkills } : null,
            conversationHistory: [],
            questionIndex: answeredQuestions.length,
            previousScores,
        });
        const questionId = `q_ml_${Date.now()}`;
        return {
            id: questionId,
            questionText: mlQuestion.questionText,
            category: _mapCategory(mlQuestion.category, interviewCategory),
            difficulty: mlQuestion.difficulty || 'intermediate',
            expectedKeywords: mlQuestion.expectedKeywords || [],
            expectedConcepts: mlQuestion.expectedKeywords || [],
            isFollowUp: false,
            resumeContext: null,
        };
    } catch (err) {
        // ML offline — fall through to local bank
    }

    // 4. Local question bank fallback
    const difficulty = determineDifficulty(previousScores);
    const bank = QUESTION_BANKS[interviewCategory] || QUESTION_BANKS.technical;
    const pool = bank[difficulty] || bank.intermediate || bank.beginner || [];

    // Filter out already asked questions
    const available = pool.filter(q => !answeredQuestions.some(asked => asked.questionText === q.text));
    const source = available.length > 0 ? available : pool; // if all asked, allow repeats
    const picked = source[Math.floor(Math.random() * source.length)];

    const questionId = `q_local_${Date.now()}`;
    return {
        id: questionId,
        questionText: picked.text,
        category: interviewCategory,
        difficulty,
        expectedKeywords: picked.concepts || [],
        expectedConcepts: picked.concepts || [],
        isFollowUp: false,
        resumeContext: null,
    };
};

// ─── Helper ───────────────────────────────────────────────────────────────────

const _mapCategory = (mlCategory, fallback) => {
    const valid = ['behavioral', 'technical', 'situational', 'project_discussion', 'system_design', 'coding_explanation', 'hr'];
    return valid.includes(mlCategory) ? mlCategory : fallback;
};

module.exports = {
    generateNextQuestion,
    generateFollowUpQuestion,
    generateProjectQuestion,
    determineDifficulty,
    FILLER_WORDS,
};
