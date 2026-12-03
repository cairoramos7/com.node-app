import { Global, Module, OnModuleDestroy } from '@nestjs/common';
import { db } from '@/prisma/db';

export const DB = Symbol('DB');

@Global()
@Module({
    providers: [{ provide: DB, useValue: db }],
    exports: [DB],
})
export class DbModule implements OnModuleDestroy {
    async onModuleDestroy(): Promise<void> {
        await db.close();
    }
}
