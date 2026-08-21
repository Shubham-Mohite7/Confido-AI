/**
 * Verification Routes (Phase 4)
 *
 * Implements the Claim Verification & Evidence Generation endpoints.
 *
 * Security model:
 *   - All routes require authentication (protect middleware)
 *   - Candidate routes scope to req.user._id (IDOR prevention)
 *   - Recruiter evidence access scoped to authorized org context
 */

const express = require('express');
const { protect, authorize } = require('../middlewares/auth');
const {
    getClaim,
    getClaimEvidence,
    initiateClaim,
    getSession,
    submitAnswer,
    completeSession,
    getEvidence,
    getCandidateEvidenceForRecruiter,
} = require('../controllers/verificationController');

const router = express.Router();

// All routes require authentication
router.use(protect);

// ── Claim detail and evidence (candidate owns their own claims) ───────────────
router.get('/claims/:id',          getClaim);
router.get('/claims/:id/evidence', getClaimEvidence);
router.post('/claims/:id/verify',  initiateClaim);

// ── Verification session ──────────────────────────────────────────────────────
router.get('/verification/:id',             getSession);
router.post('/verification/:id/answer',     submitAnswer);
router.post('/verification/:id/complete',   completeSession);

// ── Evidence (candidate: own evidence only) ───────────────────────────────────
router.get('/evidence/:id', getEvidence);

// ── Evidence (recruiter read-only view) ───────────────────────────────────────
router.get(
    '/evidence/candidate/:candidateId',
    authorize('recruiter', 'admin', 'superadmin'),
    getCandidateEvidenceForRecruiter
);

module.exports = router;
