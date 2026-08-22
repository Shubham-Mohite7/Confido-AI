const StudentMembership = require('../models/StudentMembership');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');
const PlacementOutcome = require('../models/PlacementOutcome');
const mongoose = require('mongoose');

/**
 * Aggregates core placement metrics for a college tenant.
 * Uses real DB data, no hardcoded stats.
 */
const getCollegeMetrics = async (collegeId) => {
    const objectId = new mongoose.Types.ObjectId(collegeId);

    // 1. Basic Student Metrics
    const totalStudents = await StudentMembership.countDocuments({ college: objectId });
    const activeStudents = await StudentMembership.countDocuments({ college: objectId, status: 'ACTIVE' });

    // 2. Drive Metrics
    const totalDrives = await PlacementDrive.countDocuments({ college: objectId });
    const activeDrives = await PlacementDrive.countDocuments({ college: objectId, status: { $in: ['OPEN'] } });

    // 3. Application Funnel Metrics
    const applications = await Application.aggregate([
        { $match: { college: objectId } },
        { 
            $group: {
                _id: null,
                totalApplications: { $sum: 1 },
                interviewed: { 
                    $sum: { 
                        $cond: [{ $in: ['$status', ['INTERVIEW', 'SHORTLISTED', 'OFFER', 'HIRED']] }, 1, 0] 
                    } 
                },
                offers: { 
                    $sum: { 
                        $cond: [{ $in: ['$status', ['OFFER', 'HIRED']] }, 1, 0] 
                    } 
                },
                hired: { 
                    $sum: { 
                        $cond: [{ $eq: ['$status', 'HIRED'] }, 1, 0] 
                    } 
                }
            }
        }
    ]);

    const appFunnel = applications[0] || { totalApplications: 0, interviewed: 0, offers: 0, hired: 0 };

    // 4. Outcomes
    const outcomes = await PlacementOutcome.aggregate([
        { $match: { college: objectId } },
        {
            $group: {
                _id: '$outcome',
                count: { $sum: 1 }
            }
        }
    ]);

    const outcomeMap = outcomes.reduce((acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
    }, { OFFERED: 0, ACCEPTED: 0, DECLINED: 0, JOINED: 0, WITHDRAWN: 0 });

    return {
        students: {
            total: totalStudents,
            active: activeStudents
        },
        drives: {
            total: totalDrives,
            active: activeDrives
        },
        applications: appFunnel,
        outcomes: outcomeMap
    };
};

module.exports = {
    getCollegeMetrics
};
