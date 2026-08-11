/**
 * Interview Routes
 *
 * Classic endpoints (Sprint 1/2 — unchanged):
 *   POST /api/v1/interview/start   — Start classic interview
 *   POST /api/v1/interview         — Alias
 *   GET  /api/v1/interview         — History (classic)
 *   GET  /api/v1/interview/history
 *   GET  /api/v1/interview/:id
 *   POST /api/v1/interview/:id/answer
 *   POST /api/v1/interview/:id/complete
 *
 * Engine endpoints (Sprint 3 — AI Interview Intelligence):
 *   POST /api/v1/interview/engine/start        — Start AI interview session
 *   GET  /api/v1/interview/engine/history      — Engine interview history
 *   POST /api/v1/interview/engine/transcribe   — Process voice transcript
 *   GET  /api/v1/interview/engine/:id          — Get live session state
 *   POST /api/v1/interview/engine/:id/next     — Get next AI question
 *   POST /api/v1/interview/engine/:id/answer   — Submit + evaluate answer
 *   POST /api/v1/interview/engine/:id/complete — Complete + run feedback pipeline
 *   GET  /api/v1/interview/engine/:id/report   — Full interview report
 */

const express = require('express');
const { protect } = require('../middlewares/auth');
const {
    startInterview,
    getInterview,
    getInterviewHistory,
    submitAnswer,
    completeInterview,
} = require('../controllers/interview.controller');
const {
    engineStart,
    engineGetSession,
    engineNextQuestion,
    engineSubmitAnswer,
    engineComplete,
    engineReport,
    engineHistory,
    engineTranscribe,
} = require('../controllers/interviewEngine.controller');

const router = express.Router();

// Apply authentication middleware
router.use(protect);

// ─── Sprint 3: AI Interview Engine routes (must be before /:id to avoid conflicts) ───
router.post('/engine/start', engineStart);
router.get('/engine/history', engineHistory);
router.post('/engine/transcribe', engineTranscribe);
router.get('/engine/:id', engineGetSession);
router.post('/engine/:id/next', engineNextQuestion);
router.post('/engine/:id/answer', engineSubmitAnswer);
router.post('/engine/:id/complete', engineComplete);
router.get('/engine/:id/report', engineReport);

// ─── Classic interview routes (Sprint 1/2 — unchanged) ───
router.post('/start', startInterview);
router.post('/', startInterview);
router.get('/', getInterviewHistory);
router.get('/history', getInterviewHistory);
router.get('/:id', getInterview);
router.post('/:id/answer', submitAnswer);
router.post('/:id/complete', completeInterview);

module.exports = router;
