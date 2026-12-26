import { startHarness } from './harness';

let harness: Awaited<ReturnType<typeof startHarness>>;

beforeAll(async () => {
    harness = await startHarness({ global: 1000, sensitive: 2 });
});

afterAll(async () => {
    await harness.stop();
});

it('limits repeated sign-in attempts', async () => {
    const agent = await harness.visitor();
    const attempt = { email: 'ana@example.test', password: 'whatever' };
    await agent.post('/api/auth/login').send(attempt);
    await agent.post('/api/auth/login').send(attempt);

    const blocked = await agent.post('/api/auth/login').send(attempt);

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('rate_limited');
});
