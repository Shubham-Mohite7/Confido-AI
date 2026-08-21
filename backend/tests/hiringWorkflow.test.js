const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Organization = require('../src/models/Organization');
const Job = require('../src/models/Job');
const Application = require('../src/models/Application');
const Claim = require('../src/models/Claim');
const VerificationNode = require('../src/models/VerificationNode');
const { generateTokenPair } = require('../src/utils/jwt');
const { MongoMemoryServer } = require('mongodb-memory-server');
let mongoServer;

describe('Phase 5: Hiring Workflow API', () => {
    let studentToken, recruiterAToken, recruiterBToken;
    let student, recruiterA, recruiterB, orgA, orgB;
    let testJob;

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());

        // Create Users
        student = await User.create({
            name: 'Student Candidate',
            email: 'student@example.com',
            password: 'Password123!',
            role: 'user',
            userType: 'student'
        });

        recruiterA = await User.create({
            name: 'Recruiter A',
            email: 'recruiterA@companyA.com',
            password: 'Password123!',
            role: 'user',
            userType: 'recruiter'
        });

        recruiterB = await User.create({
            name: 'Recruiter B',
            email: 'recruiterB@companyB.com',
            password: 'Password123!',
            role: 'user',
            userType: 'recruiter'
        });

        // Generate Tokens
        const sTokens = generateTokenPair(student);
        studentToken = sTokens.accessToken;
        const raTokens = generateTokenPair(recruiterA);
        recruiterAToken = raTokens.accessToken;
        const rbTokens = generateTokenPair(recruiterB);
        recruiterBToken = rbTokens.accessToken;

        // Setup Organizations
        orgA = await Organization.create({
            name: 'Company A',
            recruiters: [recruiterA._id]
        });

        orgB = await Organization.create({
            name: 'Company B',
            recruiters: [recruiterB._id]
        });
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    describe('1. Job Creation & Multi-Tenant Boundaries', () => {
        it('should allow Recruiter A to create a job for Org A', async () => {
            const res = await request(app)
                .post('/api/v1/jobs')
                .set('Authorization', `Bearer ${recruiterAToken}`)
                .send({
                    title: 'Backend Engineer',
                    description: 'Looking for a Backend Engineer.',
                    requirements: [
                        { skill: 'Python', type: 'REQUIRED' },
                        { skill: 'FastAPI', type: 'REQUIRED' },
                        { skill: 'Docker', type: 'REQUIRED' },
                        { skill: 'Redis', type: 'PREFERRED' }
                    ]
                });

            expect(res.status).toBe(201);
            expect(res.body.data.job.title).toBe('Backend Engineer');
            expect(res.body.data.job.organization.toString()).toBe(orgA._id.toString());
            testJob = res.body.data.job;
        });

        it('should let Recruiter A publish the job', async () => {
            const res = await request(app)
                .patch(`/api/v1/jobs/${testJob._id}/status`)
                .set('Authorization', `Bearer ${recruiterAToken}`)
                .send({ status: 'PUBLISHED' });
            
            expect(res.status).toBe(200);
            expect(res.body.data.job.status).toBe('PUBLISHED');
        });

        it('should NOT allow Recruiter B to modify Org A job', async () => {
            const res = await request(app)
                .patch(`/api/v1/jobs/${testJob._id}/status`)
                .set('Authorization', `Bearer ${recruiterBToken}`)
                .send({ status: 'PAUSED' });
            
            expect(res.status).toBe(403);
        });
    });

    describe('2. Student Claims & Match Engine', () => {
        beforeAll(async () => {
            // Setup evidence state
            // Python -> VERIFIED (via node)
            await VerificationNode.create({
                candidate: student._id,
                capability: null,
                claim: await Claim.create({ candidate: student._id, source: 'Resume Upload', type: 'Skill', value: 'Python' }),
                verificationStatus: 'VERIFIED',
                confidenceScore: 0.91,
                evidenceItems: [],
                history: []
            });

            // FastAPI -> VERIFIED (via node)
            await VerificationNode.create({
                candidate: student._id,
                capability: null,
                claim: await Claim.create({ candidate: student._id, source: 'Resume Upload', type: 'Skill', value: 'FastAPI' }),
                verificationStatus: 'VERIFIED',
                confidenceScore: 0.84,
                evidenceItems: [],
                history: []
            });

            // Docker -> CLAIMED (no node, just claim)
            await Claim.create({ candidate: student._id, source: 'Resume Upload', type: 'Skill', value: 'Docker' });
            
            // Redis -> MISSING (no claim, no node)
        });

        it('should calculate match for Student viewing the job', async () => {
            const res = await request(app)
                .get(`/api/v1/jobs/${testJob._id}`)
                .set('Authorization', `Bearer ${studentToken}`);
            
            expect(res.status).toBe(200);
            const { matchPreview } = res.body.data;
            expect(matchPreview).toBeDefined();

            const pythonReq = matchPreview.requirements.find(r => r.skill === 'Python');
            expect(pythonReq.status).toBe('VERIFIED');
            expect(pythonReq.evidenceScore).toBe(91);

            const dockerReq = matchPreview.requirements.find(r => r.skill === 'Docker');
            expect(dockerReq.status).toBe('CLAIMED');

            const redisReq = matchPreview.requirements.find(r => r.skill === 'Redis');
            expect(redisReq.status).toBe('MISSING');
        });
    });

    describe('3. Application Workflow & Timeline Integrity', () => {
        let testApplication;

        it('should allow student to apply and create timeline event', async () => {
            const res = await request(app)
                .post(`/api/v1/jobs/${testJob._id}/applications`)
                .set('Authorization', `Bearer ${studentToken}`);
            
            expect(res.status).toBe(201);
            testApplication = res.body.data.application;

            expect(testApplication.timeline.length).toBe(1);
            expect(testApplication.timeline[0].eventType).toBe('APPLICATION_CREATED');
            expect(testApplication.initialMatchSnapshot.requirements.find(r => r.skill === 'Docker').status).toBe('CLAIMED');
        });

        it('should prevent duplicate applications', async () => {
            const res = await request(app)
                .post(`/api/v1/jobs/${testJob._id}/applications`)
                .set('Authorization', `Bearer ${studentToken}`);
            
            expect(res.status).toBe(409);
        });

        it('should allow Recruiter A to view applications for their job', async () => {
            const res = await request(app)
                .get(`/api/v1/jobs/${testJob._id}/applications`)
                .set('Authorization', `Bearer ${recruiterAToken}`);
            
            expect(res.status).toBe(200);
            expect(res.body.data.count).toBe(1);
        });

        it('should NOT allow Recruiter B to view applications for Org A job', async () => {
            const res = await request(app)
                .get(`/api/v1/jobs/${testJob._id}/applications`)
                .set('Authorization', `Bearer ${recruiterBToken}`);
            
            expect(res.status).toBe(403);
        });

        it('should allow Recruiter A to request verification for Docker', async () => {
            const res = await request(app)
                .post(`/api/v1/applications/${testApplication._id}/verification-request`)
                .set('Authorization', `Bearer ${recruiterAToken}`)
                .send({ skill: 'Docker' });
            
            expect(res.status).toBe(200);
            
            const updatedApp = res.body.data.application;
            expect(updatedApp.verificationRequests.length).toBe(1);
            expect(updatedApp.verificationRequests[0].skill).toBe('Docker');
            expect(updatedApp.verificationRequests[0].status).toBe('PENDING');

            const timelineEvents = updatedApp.timeline.map(t => t.eventType);
            expect(timelineEvents).toContain('VERIFICATION_REQUESTED');
        });

        it('should let Recruiter A update application status', async () => {
            const res = await request(app)
                .patch(`/api/v1/applications/${testApplication._id}/status`)
                .set('Authorization', `Bearer ${recruiterAToken}`)
                .send({ status: 'SCREENING' });
            
            expect(res.status).toBe(200);
            expect(res.body.data.application.status).toBe('SCREENING');
        });
    });
});
