const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Organization = require('../src/models/Organization');
const Job = require('../src/models/Job');
const Application = require('../src/models/Application');
const StudentMembership = require('../src/models/StudentMembership');
const Cohort = require('../src/models/Cohort');
const PlacementDrive = require('../src/models/PlacementDrive');
const { generateTokenPair } = require('../src/utils/jwt');

let mongoServer;
let tpoToken;
let studentToken;
let studentBToken;
let recruiterToken;
let collegeId;
let companyId;
let jobId;
let studentAId;
let studentBId;
let driveId;

jest.setTimeout(30000);

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);

    // 1. Create Users
    const tpo = await User.create({
        name: 'TPO Admin',
        email: 'tpo@sjc.edu',
        password: 'Password123!',
        userType: 'placement_officer'
    });
    tpoToken = generateTokenPair(tpo).accessToken;

    const recruiter = await User.create({
        name: 'Recruiter',
        email: 'recruiter@tech.com',
        password: 'Password123!',
        userType: 'recruiter'
    });
    recruiterToken = generateTokenPair(recruiter).accessToken;

    const studentA = await User.create({
        name: 'Student A',
        email: 'studenta@sjc.edu',
        password: 'Password123!',
        userType: 'student'
    });
    studentToken = generateTokenPair(studentA).accessToken;
    studentAId = studentA._id;

    const studentB = await User.create({
        name: 'Student B',
        email: 'studentb@sjc.edu',
        password: 'Password123!',
        userType: 'student'
    });
    studentBToken = generateTokenPair(studentB).accessToken;
    studentBId = studentB._id;

    // 2. Create Organizations
    const college = await Organization.create({
        name: 'St Josephs College',
        organizationType: 'COLLEGE',
        recruiters: [tpo._id]
    });
    collegeId = college._id;

    const company = await Organization.create({
        name: 'Tech Corp',
        organizationType: 'COMPANY',
        recruiters: [recruiter._id]
    });
    companyId = company._id;

    // 3. Create Job
    const job = await Job.create({
        organization: companyId,
        createdBy: recruiter._id,
        title: 'Software Engineer',
        description: 'Great job',
        status: 'PUBLISHED',
        requirements: [
            { skill: 'React', type: 'REQUIRED' }
        ]
    });
    jobId = job._id;

    // 4. Create Student Memberships (A is eligible, B is not)
    await StudentMembership.create({
        student: studentAId,
        college: collegeId,
        department: 'CSE',
        graduationYear: 2027,
        cgpa: 8.5,
        status: 'ACTIVE'
    });

    await StudentMembership.create({
        student: studentBId,
        college: collegeId,
        department: 'CSE',
        graduationYear: 2027,
        cgpa: 6.5,
        status: 'ACTIVE'
    });
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});

describe('Phase 6: College Operations API', () => {

    describe('1. College Drive Management', () => {
        it('should allow TPO to create a placement drive', async () => {
            const res = await request(app)
                .post('/api/v1/college/drives')
                .set('Authorization', `Bearer ${tpoToken}`)
                .send({
                    company: companyId,
                    name: '2027 Campus Drive',
                    jobs: [jobId],
                    eligibilityRules: {
                        cgpa: 7.5,
                        allowedDepartments: ['CSE', 'AIML'],
                        graduationYears: [2027]
                    },
                    dates: {
                        registrationOpens: new Date(),
                        registrationCloses: new Date(Date.now() + 86400000)
                    }
                });

            expect(res.statusCode).toBe(201);
            expect(res.body.success).toBe(true);
            driveId = res.body.data.drive._id;
        });

        it('should allow TPO to publish the drive', async () => {
            const res = await request(app)
                .post(`/api/v1/college/drives/${driveId}/publish`)
                .set('Authorization', `Bearer ${tpoToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.data.drive.status).toBe('OPEN');
        });
    });

    describe('2. Eligibility Engine', () => {
        it('should mark Student A as eligible based on deterministic rules', async () => {
            const { checkEligibility } = require('../src/services/eligibilityService');
            const result = await checkEligibility(studentAId, driveId);
            
            expect(result.status).toBe('ELIGIBLE');
        });

        it('should mark Student B as not eligible due to CGPA', async () => {
            const { checkEligibility } = require('../src/services/eligibilityService');
            const result = await checkEligibility(studentBId, driveId);
            
            expect(result.status).toBe('NOT_ELIGIBLE');
            expect(result.reasons.some(r => r.includes('CGPA'))).toBe(true);
        });
    });

    describe('3. Application through Drive', () => {
        // Mock application endpoint to simulate drive apply
        it('should create application preserving college and drive ownership', async () => {
            const appCreated = await Application.create({
                job: jobId,
                candidate: studentAId,
                organization: companyId,
                college: collegeId,
                drive: driveId,
                status: 'APPLIED',
                timeline: [{
                    eventType: 'APPLICATION_CREATED',
                    actor: studentAId,
                    summary: 'Applied through Campus Drive'
                }]
            });
            
            expect(appCreated.college.toString()).toBe(collegeId.toString());
            expect(appCreated.drive.toString()).toBe(driveId.toString());
        });
    });

    describe('4. College Application Visibility', () => {
        it('should allow TPO to view applications for their college', async () => {
            const res = await request(app)
                .get('/api/v1/college/applications')
                .set('Authorization', `Bearer ${tpoToken}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.data.applications.length).toBe(1);
            expect(res.body.data.applications[0].candidate._id.toString()).toBe(studentAId.toString());
        });

        it('should NOT allow Recruiter to access college routes', async () => {
            const res = await request(app)
                .get('/api/v1/college/applications')
                .set('Authorization', `Bearer ${recruiterToken}`);

            expect(res.statusCode).toBe(403);
        });
    });
});
