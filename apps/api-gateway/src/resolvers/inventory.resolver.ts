import { Resolver, Query, Field, ObjectType, Float, Int } from '@nestjs/graphql';
import { Inject, UseFilters, UseGuards } from '@nestjs/common';
import { ClientProxy, RmqRecordBuilder } from '@nestjs/microservices';
import { PinoLogger } from 'nestjs-pino';
import { firstValueFrom, timeout, catchError, throwError } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import { InventoryPatterns } from '@project-jinbao/types';
import { isStandardizedError } from '@project-jinbao/types';
import { INVENTORY_SERVICE } from '../common/rmq/rmq-client.module';
import { RmqExceptionFilter } from '../filters/rmq-exception.filter';
import { ServiceErrorFilter } from '../filters/service-error.filter';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import type { AuthUser } from '../guards/jwt.strategy';
import { CurrentUser } from '../decorators/current-user.decorator';

@ObjectType()
export class InventoryItemDto {
  @Field()
  id!: string;

  @Field()
  sku!: string;

  @Field()
  name!: string;

  @Field({ nullable: true })
  description?: string;

  @Field(() => Int)
  quantity!: number;

  @Field(() => Float)
  unitPrice!: number;
}

@UseFilters(RmqExceptionFilter, ServiceErrorFilter)
@Resolver()
export class InventoryResolver {
  constructor(
    @Inject(INVENTORY_SERVICE)
    private readonly inventoryClient: ClientProxy,
    private readonly logger: PinoLogger,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Query(() => [InventoryItemDto])
  async inventoryItems(@CurrentUser() user: AuthUser): Promise<InventoryItemDto[]> {
    const correlationId = uuidv4();
    this.logger.info(
      { correlationId, userId: user.userId },
      'Dispatching inventory.get_items to RabbitMQ',
    );

    const record = new RmqRecordBuilder(null)
      .setOptions({ headers: { correlationId, userId: user.userId } })
      .build();

    const response = await firstValueFrom(
      this.inventoryClient
        .send<
          { items: InventoryItemDto[] } | { error: unknown }
        >(InventoryPatterns.GET_ITEMS, record)
        .pipe(
          timeout(5000),
          catchError((err: unknown) => throwError(() => err)),
        ),
    );

    if ('error' in response && isStandardizedError(response.error)) {
      throw response.error;
    }

    return (response as { items: InventoryItemDto[] }).items;
  }
}
