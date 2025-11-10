import { NestFactory } from '@nestjs/core';
import { AppModule } from './src/app.module';
import { config } from 'dotenv';

// Load environment variables
config();

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  const port = process.env.PORT || 3001;
  await app.listen(port);
  
  console.log(`🤖 EventConnect Bot running on port ${port}`);
}

bootstrap();