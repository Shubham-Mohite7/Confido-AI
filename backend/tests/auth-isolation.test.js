const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const User = require('../src/models/User');
const Resume = require('../src/models/Resume');
const PlacementReadiness = require('../src/models/PlacementReadiness');

jest.setTimeout(30000);

describe('Auth Identity & Data Isolation Forensic Tests', () => {
    let mongoServer;
    let userA, userBCookie, userACookie, userB;

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());

        // Clean database
        await User.deleteMany({});
        await Resume.deleteMany({});
        await PlacementReadiness.deleteMany({});

        // 1. Create User A
        const resA = await request(app)
            .post('/api/v1/auth/register')
            .send({
                name: 'User Alpha',
                email: 'user.alpha@example.com',
                password: 'password123',
            });

        expect(resA.statusCode).toBe(201);
        userACookie = resA.headers['set-cookie'];
        userA = resA.body.data.user;

        // 2. Create User B
        const resB = await request(app)
            .post('/api/v1/auth/register')
            .send({
                name: 'User Beta',
                email: 'user.beta@example.com',
                password: 'password123',
            });

        expect(resB.statusCode).toBe(201);
        userBCookie = resB.headers['set-cookie'];
        userB = resB.body.data.user;
    });

    afterAll(async () => {
        await User.deleteMany({});
        await Resume.deleteMany({});
        await PlacementReadiness.deleteMany({});
        await mongoose.disconnect();
        if (mongoServer) {
            await mongoServer.stop();
        }
    });

    test('P0-1: Unauthenticated request to /auth/me returns 401 (NO test@example.com fallback)', async () => {
        const res = await request(app).get('/api/v1/auth/me');
        expect(res.statusCode).toBe(401);
        expect(res.body.success).toBe(false);
    });

    test('P0-2: User A profile check returns User A identity (NOT test@test.com or AI Tester)', async () => {
        const res = await request(app)
            .get('/api/v1/auth/me')
            .set('Cookie', userACookie);

        expect(res.statusCode).toBe(200);
        expect(res.body.data.user.email).toBe('user.alpha@example.com');
        expect(res.body.data.user.name).toBe('User Alpha');
    });

    test('P0-3: User B profile check returns User B identity', async () => {
        const res = await request(app)
            .get('/api/v1/auth/me')
            .set('Cookie', userBCookie);

        expect(res.statusCode).toBe(200);
        expect(res.body.data.user.email).toBe('user.beta@example.com');
        expect(res.body.data.user.name).toBe('User Beta');
    });

    test('P0-4: User A attempting to access User B placement score is Forbidden (403)', async () => {
        const res = await request(app)
            .get(`/api/v1/resume/placement-score/${userB.id}`)
            .set('Cookie', userACookie);

        expect(res.statusCode).toBe(403);
    });

    test('P0-5: User A accessing own placement score allows access (returns 404 if no data, not 403)', async () => {
        const res = await request(app)
            .get(`/api/v1/resume/placement-score/${userA.id}`)
            .set('Cookie', userACookie);

        expect(res.statusCode).toBe(404); // 404 because no readiness record exists yet for A
    });
});
