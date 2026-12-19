import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class GatewayRedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GatewayRedisService.name);
  private client: Redis;

  onModuleInit() {
    if (process.env.REDIS_URL) {
      this.client = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 2 });
    } else {
      this.client = new Redis({
        host: process.env.REDIS_HOST || 'redis',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || undefined,
        maxRetriesPerRequest: 2,
      });
    }

    this.client.on('error', (err) => {
      this.logger.error(`Redis connection error: ${err.message}`);
    });
  }

  onModuleDestroy() {
    this.client?.disconnect();
  }

  async isTokenRevoked(
    jti: string | undefined,
    userId: string,
    issuedAtMs: number,
  ): Promise<boolean> {
    const pipeline = this.client.pipeline();
    if (jti) {
      pipeline.exists(`auth:revoked_jti:${jti}`);
    }
    pipeline.get(`auth:valid_after:${userId}`);

    const results = await pipeline.exec();
    if (!results) return false;

    let idx = 0;
    if (jti) {
      const [errJti, existsVal] = results[idx++];
      if (!errJti && Number(existsVal) === 1) {
        return true;
      }
    }

    const [errValidAfter, validAfterRaw] = results[idx];
    if (!errValidAfter && typeof validAfterRaw === 'string' && validAfterRaw) {
      const validAfterMs = Number(validAfterRaw);
      if (Number.isFinite(validAfterMs) && issuedAtMs < validAfterMs) {
        return true;
      }
    }

    return false;
  }

  async checkRateLimit(
    key: string,
    limit: number,
    windowSeconds: number,
  ): Promise<{ allowed: boolean; retryAfter: number }> {
    try {
      const count = await this.client.incr(key);
      if (count === 1) {
        await this.client.expire(key, windowSeconds);
      }
      if (count > limit) {
        const ttl = await this.client.ttl(key);
        return { allowed: false, retryAfter: ttl > 0 ? ttl : windowSeconds };
      }
      return { allowed: true, retryAfter: 0 };
    } catch (err: any) {
      this.logger.warn(`Rate-limit check skipped due to Redis error: ${err?.message}`);
      return { allowed: true, retryAfter: 0 };
    }
  }
}
