const express = require('express');
// We need to merge params so we can access :jobId from the job router
const router = express.Router({ mergeParams: true });
const { protect } = require('../middlewares/auth');
const {
    applyToJob,
    getJobApplications,
    getApplicationById,
    updateApplicationStatus,
    requestVerification,
    getMyApplications
} = require('../controllers/application.controller');

router.use(protect);

// These routes assume they are mounted on /api/v1/jobs/:jobId/applications
// OR /api/v1/applications depending on the entry point

// If accessed via /api/v1/applications
router.get('/me', getMyApplications);

router.route('/')
    .get(getJobApplications)
    .post(applyToJob);

router.route('/:id')
    .get(getApplicationById);

router.route('/:id/status')
    .patch(updateApplicationStatus);

router.route('/:id/verification-request')
    .post(requestVerification);

module.exports = router;
