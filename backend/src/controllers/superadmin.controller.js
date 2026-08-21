/**
 * Super Admin Controller
 */

const User = require('../models/User');
const { getRedisClient } = require('../utils/redis');
const { ApiError } = require('../middlewares/errorHandler');
const logger = require('../config/logger');

/**
 * Get system health and cache stats
 * GET /api/v1/superadmin/health
 */
const getSystemHealth = async (req, res, next) => {
    try {
        const client = getRedisClient();
        let redisStatus = 'disconnected';
        let redisStats = null;

        if (client.isReady) {
            redisStatus = 'connected';
            const info = await client.info();
            
            // Extract some basic stats from redis info string
            const memoryMatch = info.match(/used_memory_human:([^\r\n]+)/);
            const clientsMatch = info.match(/connected_clients:([^\r\n]+)/);
            
            redisStats = {
                usedMemory: memoryMatch ? memoryMatch[1] : 'unknown',
                connectedClients: clientsMatch ? clientsMatch[1] : 'unknown'
            };
        }

        res.status(200).json({
            success: true,
            data: {
                status: 'healthy',
                uptime: process.uptime(),
                memoryUsage: process.memoryUsage(),
                redis: {
                    status: redisStatus,
                    stats: redisStats
                }
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Update user role (e.g. promote to admin)
 * PUT /api/v1/superadmin/users/:id/role
 */
const updateUserRole = async (req, res, next) => {
    try {
        const { role } = req.body;
        
        if (!['user', 'admin', 'superadmin'].includes(role)) {
            throw new ApiError(400, 'Invalid role');
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            throw new ApiError(404, 'User not found');
        }

        // Prevent modifying own role to avoid self-demotion lockout
        if (user._id.toString() === req.userId) {
            throw new ApiError(400, 'Cannot modify your own role');
        }

        user.role = role;
        await user.save();

        logger.info(`User role updated`, { userId: user._id, newRole: role, updatedBy: req.userId });

        res.status(200).json({
            success: true,
            message: `User role updated to ${role}`,
            data: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Clear specific redis cache pattern
 * POST /api/v1/superadmin/cache/clear
 */
const clearCache = async (req, res, next) => {
    try {
        const { pattern } = req.body;
        if (!pattern) {
            throw new ApiError(400, 'Pattern is required (e.g. * or rl:auth:*)');
        }

        const client = getRedisClient();
        if (!client.isReady) {
            throw new ApiError(503, 'Redis is not connected');
        }

        const keys = await client.keys(pattern);
        if (keys.length > 0) {
            await client.del(keys);
        }

        res.status(200).json({
            success: true,
            message: `Cleared ${keys.length} keys matching pattern: ${pattern}`,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getSystemHealth,
    updateUserRole,
    clearCache
};
