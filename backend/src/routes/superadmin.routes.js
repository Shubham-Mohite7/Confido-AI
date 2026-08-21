const express = require('express');
const {
    getSystemHealth,
    updateUserRole,
    clearCache
} = require('../controllers/superadmin.controller');
const { protect, authorize } = require('../middlewares/auth');

const router = express.Router();

// All routes require auth + superadmin role
router.use(protect);
router.use(authorize('superadmin'));

router.get('/health', getSystemHealth);
router.put('/users/:id/role', updateUserRole);
router.post('/cache/clear', clearCache);

module.exports = router;
