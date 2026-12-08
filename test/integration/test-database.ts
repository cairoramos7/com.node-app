import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PrismaClient } from '@/generated/prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

export function createTestDatabase() {
    const directory = mkdtempSync(join(tmpdir(), 'prisma-test-'));
    try {
        const path = join(directory, 'test.db');
        writeFileSync(path, '');
        execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
            env: { ...process.env, PRISMA_DATABASE_URL: `file:${path}` },
            stdio: 'pipe',
        });
        const client = new PrismaClient({
            adapter: new PrismaBetterSqlite3({ url: `file:${path}` }),
        });
        return {
            client,
            async close(): Promise<void> {
                await client.$disconnect();
                rmSync(directory, { recursive: true, force: true });
            },
        };
    } catch (error) {
        rmSync(directory, { recursive: true, force: true });
        throw error;
    }
}
