import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService
  extends PrismaClient<
    Prisma.PrismaClientOptionsWithAdapter & {
      log: [{ emit: 'event'; level: 'query' }];
    }
  >
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
      // emit as events so we can format them with the Nest Logger
      log: [{ emit: 'event', level: 'query' }],
    });

    // env values are strings, so compare explicitly ("false" is truthy!)
    if (process.env.DEBUG_MODE === 'true') {
      this.$on('query', (e) => {
        this.logger.debug(`${e.query} | params: ${e.params} | ${e.duration}ms`);
      });
    }
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
