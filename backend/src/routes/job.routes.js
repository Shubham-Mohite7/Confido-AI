const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/auth');
const {
    getJobs,
    createNewJob,
    getJobById,
    updateJobStatus
} = require('../controllers/job.controller');
const applicationRouter = require('./application.routes');

router.use(protect);

router.route('/')
    .get(getJobs)
    .post(createNewJob);

router.route('/:id')
    .get(getJobById);

router.route('/:id/status')
    .patch(updateJobStatus);

// Mount application routes on job (e.g. /api/v1/jobs/:id/applications)
router.use('/:jobId/applications', applicationRouter);

module.exports = router;
