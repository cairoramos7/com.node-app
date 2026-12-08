import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '@/shared/infrastructure/database/database.module';
import { ProjectModule } from '@/modules/project/project.module';
import { TaskModule } from '@/modules/task/task.module';
import { TagModule } from '@/modules/tag/tag.module';

@Module({
    imports: [ConfigModule.forRoot(), DatabaseModule, TaskModule, ProjectModule, TagModule],
})
export class AppModule {}
