import { Module } from '@nestjs/common';
import { TaskModule } from './modules/task/task.module.js';
import { ConfigModule } from '@nestjs/config';

@Module({
    imports: [ConfigModule.forRoot(), TaskModule],
})
export class AppModule {}
