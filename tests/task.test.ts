import { startHarness } from './harness';

let harness: Awaited<ReturnType<typeof startHarness>>;

beforeAll(async () => {
    harness = await startHarness();
});

afterAll(async () => {
    await harness.stop();
});

describe('task', () => {
    it('covers create, read, update and soft delete', async () => {
        const agent = await harness.signedIn('ana@example.test');

        const created = await agent
            .post('/api/tasks')
            .send({ title: 'Pay rent', tags: ['Home', 'home', ' '] });
        expect(created.status).toBe(201);
        expect(created.body.data.tags).toEqual(['home']);
        const { id } = created.body.data;

        const updated = await agent.patch(`/api/tasks/${id}`).send({ isCompleted: true });
        expect(updated.body.data).toMatchObject({ title: 'Pay rent', isCompleted: true });

        expect((await agent.delete(`/api/tasks/${id}`)).status).toBe(204);
        expect((await agent.get(`/api/tasks/${id}`)).status).toBe(404);
        expect((await agent.get('/api/tasks?trashed=only')).body.meta.total).toBe(1);
        expect((await agent.delete(`/api/tasks/${id}`)).status).toBe(404);
    });

    it('hides the tasks of another user', async () => {
        const ana = await harness.signedIn('bia@example.test');
        const eve = await harness.signedIn('eve@example.test');
        const { id } = (await ana.post('/api/tasks').send({ title: 'Secret' })).body.data;

        expect((await eve.get(`/api/tasks/${id}`)).status).toBe(404);
        expect((await eve.patch(`/api/tasks/${id}`).send({ title: 'Mine' })).status).toBe(404);
        expect((await eve.delete(`/api/tasks/${id}`)).status).toBe(404);
        expect((await eve.get('/api/tasks')).body.data).toEqual([]);
    });

    it('paginates and refuses bad input', async () => {
        const agent = await harness.signedIn('caio@example.test');
        await agent.post('/api/tasks').send({ title: 'First' });
        await agent.post('/api/tasks').send({ title: 'Second' });

        const page = await agent.get('/api/tasks?perPage=1&page=2');
        expect(page.body.meta).toEqual({ total: 2, currentPage: 2, perPage: 1, lastPage: 2 });
        expect((await agent.get('/api/tasks/abc')).body.error.code).toBe('invalid_id');
        expect((await agent.post('/api/tasks').send({})).status).toBe(400);
        expect((await agent.post('/api/tasks').send({ title: 'Ok!', ownerId: 'x' })).status).toBe(
            400
        );
    });

    it('requires a session', async () => {
        const anonymous = await harness.visitor();
        expect((await anonymous.get('/api/tasks')).status).toBe(401);
    });
});
