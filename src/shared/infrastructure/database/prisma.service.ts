import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '@/generated/prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
    constructor() {
        const adapter = new PrismaBetterSqlite3({
            url: process.env.PRISMA_DATABASE_URL ?? 'file:./prisma7.db',
        });
        super({ adapter });
    }

    async onModuleDestroy(): Promise<void> {
        await this.$disconnect();
    }
}
