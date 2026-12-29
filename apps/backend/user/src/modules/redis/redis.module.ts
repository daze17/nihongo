import {
  Global,
  Inject,
  Module,
  type OnApplicationShutdown,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Redis } from "ioredis";

import { redisProviderToken } from "@/common/constants/provider_tokens.constants";
import type { Configuration } from "@/config/configuration";

/** One shared Redis connection for short-lived keys, e.g. verification codes. */
@Global()
@Module({
  providers: [
    {
      provide: redisProviderToken,
      inject: [ConfigService],
      useFactory: (configService: ConfigService<Configuration, true>) => {
        const { url, prefix } = configService.get("redis", { infer: true });
        return new Redis(url, { keyPrefix: `${prefix}:` });
      },
    },
  ],
  exports: [redisProviderToken],
})
export class RedisModule implements OnApplicationShutdown {
  constructor(@Inject(redisProviderToken) private readonly redis: Redis) {}

  async onApplicationShutdown() {
    await this.redis.quit();
  }
}
