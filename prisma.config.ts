import 'dotenv/config';
import { definePrismaConfig } from '@prisma/cli-engine';
import { defineConfig as ormConfig } from '@prisma/orm-sqlite/config';

export default definePrismaConfig({
    skills: {
        agents: ['claude'],
    },
    orm: ormConfig({
        contract: './src/prisma/contract.prisma',
        db: {
            connection: './app.db',
        },
    }),
});
