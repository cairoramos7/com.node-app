import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { AllExceptionsFilter } from './shared/infrastructure/filter/all-exceptions.filter';
import { AppLogger } from './shared/infrastructure/logger/app.logger';

async function bootstrap() {
    const app = await NestFactory.create(AppModule, {
        logger: new AppLogger(),
    });

    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new AllExceptionsFilter());
    app.enableShutdownHooks();

    await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
