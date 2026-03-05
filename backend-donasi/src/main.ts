import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import * as fs from 'fs';
import { ValidationPipe } from '@nestjs/common';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

import * as path from 'path';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Enable CORS for frontend
  app.enableCors();

  app.useGlobalPipes(new ValidationPipe({ transform: true }));
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  // Determine upload directory based on environment
  let baseUploadPath = path.join('/mnt', 'uploads');

  if (!fs.existsSync(baseUploadPath)) {
    baseUploadPath = path.resolve(process.cwd(), '..', 'donasi_uploads_storage');
  }

  if (!fs.existsSync(baseUploadPath)) {
    baseUploadPath = path.resolve(process.cwd(), 'uploads');
  }

  // Ensure upload directory exists
  const uploadDir = path.join(baseUploadPath, 'campaigns');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  console.log('Mounting static assets from path:', baseUploadPath);
  app.useStaticAssets(baseUploadPath, {
    prefix: '/uploads',
  });

  await app.listen(3001);
}
bootstrap();
