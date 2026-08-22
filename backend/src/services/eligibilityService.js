const StudentMembership = require('../models/StudentMembership');
const PlacementDrive = require('../models/PlacementDrive');
const Application = require('../models/Application');

/**
 * Deterministic engine to evaluate if a student is eligible for a placement drive.
 * 
 * Rules:
 * 1. Must be an active member of the college.
 * 2. CGPA >= drive.eligibilityRules.cgpa
 * 3. activeArrears <= drive.eligibilityRules.maxArrears
 * 4. graduationYear in drive.eligibilityRules.graduationYears
 * 5. department in drive.eligibilityRules.allowedDepartments
 * 
 * Returns: { status: 'ELIGIBLE' | 'NOT_ELIGIBLE' | 'PENDING_REVIEW', reasons: string[] }
 */
const checkEligibility = async (studentId, driveId) => {
    const drive = await PlacementDrive.findById(driveId);
    if (!drive) {
        throw new Error('Placement Drive not found');
    }

    const membership = await StudentMembership.findOne({ student: studentId, college: drive.college });
    if (!membership) {
        return { status: 'NOT_ELIGIBLE', reasons: ['Student is not a member of this college.'] };
    }

    if (membership.status !== 'ACTIVE') {
        return { status: 'NOT_ELIGIBLE', reasons: [`Student membership is ${membership.status}, must be ACTIVE.`] };
    }

    const reasons = [];
    let isEligible = true;
    let isPending = false;

    const rules = drive.eligibilityRules || {};

    // 1. CGPA Rule
    if (rules.cgpa !== null && rules.cgpa !== undefined) {
        if (membership.cgpa === null || membership.cgpa === undefined) {
            isPending = true;
            reasons.push('⚠ CGPA information is missing.');
        } else if (membership.cgpa < rules.cgpa) {
            isEligible = false;
            reasons.push(`✕ CGPA (${membership.cgpa}) is below required (${rules.cgpa}).`);
        } else {
            reasons.push(`✓ CGPA (${membership.cgpa}) meets requirement (>= ${rules.cgpa}).`);
        }
    }

    // 2. Active Arrears Rule
    if (rules.maxArrears !== null && rules.maxArrears !== undefined) {
        if (membership.activeArrears === null || membership.activeArrears === undefined) {
            // Assume 0 if not set, or pending? Let's just use 0 if undefined, but our model defaults to 0.
            if (0 > rules.maxArrears) {
                isEligible = false;
                reasons.push(`✕ Active arrears exceed maximum allowed (${rules.maxArrears}).`);
            }
        } else if (membership.activeArrears > rules.maxArrears) {
            isEligible = false;
            reasons.push(`✕ Active arrears (${membership.activeArrears}) exceed maximum allowed (${rules.maxArrears}).`);
        } else {
            reasons.push(`✓ Active arrears (${membership.activeArrears}) within allowed limit (<= ${rules.maxArrears}).`);
        }
    }

    // 3. Graduation Year Rule
    if (rules.graduationYears && rules.graduationYears.length > 0) {
        if (!membership.graduationYear) {
            isPending = true;
            reasons.push('⚠ Graduation year information is missing.');
        } else if (!rules.graduationYears.includes(membership.graduationYear)) {
            isEligible = false;
            reasons.push(`✕ Graduation year (${membership.graduationYear}) not in allowed years (${rules.graduationYears.join(', ')}).`);
        } else {
            reasons.push(`✓ Graduation year (${membership.graduationYear}) is eligible.`);
        }
    }

    // 4. Department Rule
    if (rules.allowedDepartments && rules.allowedDepartments.length > 0) {
        if (!membership.department) {
            isPending = true;
            reasons.push('⚠ Department information is missing.');
        } else if (!rules.allowedDepartments.includes(membership.department)) {
            isEligible = false;
            reasons.push(`✕ Department (${membership.department}) not in allowed departments (${rules.allowedDepartments.join(', ')}).`);
        } else {
            reasons.push(`✓ Department (${membership.department}) is eligible.`);
        }
    }

    let status = 'ELIGIBLE';
    if (!isEligible) {
        status = 'NOT_ELIGIBLE';
    } else if (isPending) {
        status = 'PENDING_REVIEW';
    }

    return {
        status,
        reasons
    };
};

module.exports = {
    checkEligibility
};
