import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { resolve } from 'node:path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  app.enableCors({
    origin: configService.get<string>('app.clientUrl'),
    credentials: true,
  });

  const uploadDir = configService.get<string>('storage.uploadDir') ?? 'uploads';
  const publicPrefix =
    configService.get<string>('storage.publicUrlPrefix') ?? '/uploads';
  app.useStaticAssets(resolve(process.cwd(), uploadDir), {
    prefix: publicPrefix.endsWith('/') ? publicPrefix : `${publicPrefix}/`,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const port = configService.getOrThrow<number>('app.port');
  await app.listen(port);
}
bootstrap();
