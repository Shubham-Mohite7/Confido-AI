const express = require('express');
const router = express.Router();

const { protect, requireUserType } = require('../middlewares/auth');
const {
    getDashboardMetrics,
    getStudents,
    getCohorts,
    getDrives,
    createDrive,
    getDrive,
    publishDrive,
    getApplications,
    inviteStudent
} = require('../controllers/college.controller');

// All routes require authentication and must be accessed by a placement_officer
router.use(protect);
router.use(requireUserType('placement_officer'));

router.get('/dashboard', getDashboardMetrics);
router.get('/students', getStudents);
router.post('/students/invite', inviteStudent);
router.get('/cohorts', getCohorts);

router.route('/drives')
    .get(getDrives)
    .post(createDrive);

router.route('/drives/:id')
    .get(getDrive);

router.post('/drives/:id/publish', publishDrive);

router.get('/applications', getApplications);

module.exports = router;
