import request from 'supertest';
import { startHarness } from './harness';

let harness: Awaited<ReturnType<typeof startHarness>>;

beforeAll(async () => {
    harness = await startHarness();
});

afterAll(async () => {
    await harness.stop();
});

const account = { name: 'Ana', email: 'ana@example.test', password: 'Passw0rdOk' };

describe('auth', () => {
    it('registers, signs in, reads the session and signs out', async () => {
        const agent = await harness.visitor();

        const created = await agent.post('/api/auth/register').send(account);
        expect(created.status).toBe(201);
        expect(Object.keys(created.body.data).sort()).toEqual(['email', 'id', 'name']);

        expect((await agent.post('/api/auth/login').send(account)).status).toBe(400);
        const ok = await agent
            .post('/api/auth/login')
            .send({ email: account.email, password: account.password });
        expect(ok.status).toBe(200);
        expect(String(ok.headers['set-cookie'])).toContain('HttpOnly');

        expect((await agent.get('/api/auth/me')).body.data.email).toBe(account.email);
        expect((await agent.post('/api/auth/logout')).status).toBe(204);
        expect((await agent.get('/api/auth/me')).status).toBe(401);
    });

    it('answers the same for an unknown e-mail and a wrong password', async () => {
        const agent = await harness.visitor();
        const unknown = await agent
            .post('/api/auth/login')
            .send({ email: 'nobody@example.test', password: 'Passw0rdOk' });
        const wrong = await agent
            .post('/api/auth/login')
            .send({ email: account.email, password: 'Wrong0000' });

        expect(unknown.status).toBe(401);
        expect(unknown.body).toEqual(wrong.body);
    });

    it('refuses a repeated e-mail and reports every invalid field', async () => {
        const agent = await harness.visitor();
        const repeated = await agent.post('/api/auth/register').send(account);
        expect(repeated.body.error.code).toBe('email_already_registered');

        const invalid = await agent.post('/api/auth/register').send({ email: 'x' });
        expect(invalid.body.error.type).toBe('validation_error');
        expect(invalid.body.error.details.length).toBeGreaterThan(1);
    });

    it('refuses writes without the CSRF token', async () => {
        const response = await request(harness.app).post('/api/auth/register').send(account);
        expect(response.status).toBe(403);
        expect(response.body.error.code).toBe('csrf_invalid');
    });

    it('uses the error envelope for unknown routes and broken bodies', async () => {
        const agent = await harness.visitor();
        expect((await agent.get('/api/nothing')).body.error.code).toBe('route_not_found');
        const broken = await agent
            .post('/api/auth/login')
            .set('content-type', 'application/json')
            .send('{');
        expect(broken.body.error.code).toBe('body_malformed');
    });
});

describe('operations', () => {
    it('reports health and publishes the API docs', async () => {
        const health = await request(harness.app).get('/api/health');
        expect(health.body).toEqual({ data: { status: 'ok' } });
        expect((await request(harness.app).get('/api-docs/')).status).toBe(200);
    });
});
