import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PrismaService } from '../prisma.service';
import { RedisService } from '../redis/redis.service';
import { MailService } from '../mail/mail.service';

function getRequiredJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === 'supersecret' || secret.length < 16) {
    throw new Error(
      'JWT_SECRET must be set to a strong secret (at least 16 characters, not a default placeholder).',
    );
  }
  return secret;
}

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: getRequiredJwtSecret(),
        signOptions: { expiresIn: '1d' },
      }),
    }),
  ],
  providers: [AuthService, PrismaService, RedisService, MailService],
  controllers: [AuthController],
})
export class AuthModule {}
