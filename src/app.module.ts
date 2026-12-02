import { Module } from '@nestjs/common';
import { TaskModule } from './modules/task/task.module';
import { ConfigModule } from '@nestjs/config';
import { DbModule } from './prisma/db.module';

@Module({
    imports: [ConfigModule.forRoot(), DbModule, TaskModule],
})
export class AppModule {}
