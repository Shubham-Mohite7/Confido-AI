const express = require('express');
const { protect, authorize } = require('../middlewares/auth');
const { getMyClaims, getCandidateClaims } = require('../controllers/claims.controller');

const router = express.Router();

// Candidate accessing their own claims
router.get('/me', protect, getMyClaims);

// Recruiters or Admins accessing a candidate's claims
router.get('/candidate/:candidateId', protect, authorize('recruiter', 'admin', 'superadmin'), getCandidateClaims);

module.exports = router;
