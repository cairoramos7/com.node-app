import { startHarness } from './harness';

let harness: Awaited<ReturnType<typeof startHarness>>;

beforeAll(async () => {
    harness = await startHarness();
});

afterAll(async () => {
    await harness.stop();
});

const tokenOf = (text: string | undefined): string => {
    return text?.split('token=')[1] ?? '';
};

describe('user', () => {
    it('renames the signed-in user only', async () => {
        const ana = await harness.signedIn('ana@example.test');
        const bia = await harness.signedIn('bia@example.test');

        const renamed = await ana.patch('/api/users/me').send({ name: 'Ana Maria' });
        expect(renamed.body.data.name).toBe('Ana Maria');
        expect(renamed.body.data).not.toHaveProperty('passwordHash');
        expect((await bia.get('/api/auth/me')).body.data.name).toBe('Ana');
    });

    it('changes the e-mail only with the password and the mailed token', async () => {
        const agent = await harness.signedIn('carla@example.test');
        const email = 'carla.new@example.test';

        const wrong = await agent.post('/api/users/me/email').send({ email, password: 'nope' });
        expect(wrong.body.error.code).toBe('password_incorrect');

        const asked = await agent
            .post('/api/users/me/email')
            .send({ email, password: 'Passw0rdOk' });
        expect(asked.status).toBe(204);
        expect((await agent.get('/api/auth/me')).body.data.email).toBe('carla@example.test');

        const token = tokenOf(harness.mail.sent.at(-1)?.text);
        const bad = await agent.post('/api/users/me/email/confirm').send({ token: 'a'.repeat(64) });
        expect(bad.body.error.code).toBe('email_token_invalid');
        const confirmed = await agent.post('/api/users/me/email/confirm').send({ token });
        expect(confirmed.body.data.email).toBe(email);
    });

    it('revokes the other sessions when the password changes', async () => {
        const first = await harness.signedIn('dani@example.test');
        const second = await harness.signedIn('dani@example.test');

        const changed = await first
            .post('/api/users/me/password')
            .send({ currentPassword: 'Passw0rdOk', password: 'N3wPassword' });

        expect(changed.status).toBe(204);
        expect((await first.get('/api/auth/me')).status).toBe(200);
        expect((await second.get('/api/auth/me')).status).toBe(401);
    });
});
