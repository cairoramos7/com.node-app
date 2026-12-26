type Method = 'get' | 'post' | 'patch' | 'delete';

interface Route {
    method: Method;
    path: string;
    summary: string;
    status: number;
    session: boolean;
    body?: Record<string, string>;
}

const route = (
    method: Method,
    path: string,
    summary: string,
    status: number,
    session: boolean,
    body?: Record<string, string>
): Route => {
    return { method, path, summary, status, session, body };
};

const task = {
    title: 'string',
    description: 'string',
    isCompleted: 'boolean',
    tags: 'array',
};

export const routes: Route[] = [
    route('get', '/health', 'Service and database health', 200, false),
    route('get', '/auth/csrf', 'Issue a CSRF token', 200, false),
    route('post', '/auth/register', 'Create an account', 201, false, {
        name: 'string',
        email: 'string',
        password: 'string',
    }),
    route('post', '/auth/login', 'Start a session', 200, false, {
        email: 'string',
        password: 'string',
    }),
    route('get', '/auth/me', 'Current user', 200, true),
    route('post', '/auth/logout', 'End the session', 204, true),
    route('patch', '/users/me', 'Rename', 200, true, { name: 'string' }),
    route('post', '/users/me/email', 'Request an e-mail change', 204, true, {
        email: 'string',
        password: 'string',
    }),
    route('post', '/users/me/email/confirm', 'Confirm the new e-mail', 200, true, {
        token: 'string',
    }),
    route('post', '/users/me/password', 'Change the password', 204, true, {
        currentPassword: 'string',
        password: 'string',
    }),
    route('post', '/tasks', 'Create a task', 201, true, task),
    route('get', '/tasks', 'List tasks', 200, true),
    route('get', '/tasks/{id}', 'Get a task', 200, true),
    route('patch', '/tasks/{id}', 'Update a task', 200, true, task),
    route('delete', '/tasks/{id}', 'Soft delete a task', 204, true),
];

const query = (name: string) => {
    return { name, in: 'query', schema: { type: 'string' } };
};

const operation = ({ method, path, summary, status, session, body }: Route) => {
    const parameters: Record<string, unknown>[] = [];
    if (path.includes('{id}')) {
        parameters.push({ name: 'id', in: 'path', required: true, schema: { type: 'string' } });
    }
    if (method === 'get' && path.startsWith('/tasks')) {
        parameters.push(query('trashed'));
        if (path === '/tasks') {
            parameters.push(query('page'), query('perPage'));
        }
    }
    if (method !== 'get') {
        parameters.push({
            name: 'x-csrf-token',
            in: 'header',
            required: true,
            schema: { type: 'string' },
        });
    }
    const properties = Object.fromEntries(
        Object.entries(body ?? {}).map(([name, type]) => {
            return [name, type === 'array' ? { type, items: { type: 'string' } } : { type }];
        })
    );

    return {
        summary,
        parameters,
        security: session ? [{ session: [] }] : [],
        requestBody: body
            ? { content: { 'application/json': { schema: { type: 'object', properties } } } }
            : undefined,
        responses: { [status]: { description: 'Success' } },
    };
};

export const openApiDocument = () => {
    const paths: Record<string, Record<string, unknown>> = {};
    for (const item of routes) {
        paths[item.path] = { ...paths[item.path], [item.method]: operation(item) };
    }
    return {
        openapi: '3.0.3',
        info: { title: 'com.node-app', version: '2.0.0' },
        servers: [{ url: '/api' }],
        components: {
            securitySchemes: { session: { type: 'apiKey', in: 'cookie', name: 'session' } },
        },
        paths,
    };
};
