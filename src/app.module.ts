import { Module } from '@nestjs/common';
import { TaskModule } from './modules/task/task.module';
import { ConfigModule } from '@nestjs/config';
import { DbModule } from './shared/infrastructure/prisma/db.module';
import { ProjectModule } from './modules/project/project.module';

@Module({
    imports: [ConfigModule.forRoot(), DbModule, TaskModule, ProjectModule],
})
export class AppModule {}
