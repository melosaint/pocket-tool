import type { Collection } from '@discordjs/collection'
import type { Collector, CollectorOptions, GatewayShard, Interaction, InteractionResponseBody } from './types'
import type { APIBaseInteraction, APIMessage, Snowflake } from '@discordjs/core'
import type {
  CreateInteractionFollowUpResponseOptions,
  CreateInteractionResponseOptions,
  EditInteractionResponseOptions,
} from '@discordjs/core/http-only'
import type { RequestData } from '@discordjs/rest'

declare module '@discordjs/core' {
  interface Gateway {
    shards: Collection<number, GatewayShard>
    getShardWorkerMemory(shardId: number): Promise<NodeJS.MemoryUsage>
  }

  interface InteractionsAPI {
    createCollector<Type>(options: CollectorOptions<Type>): Collector<Type>
    respond(interaction: APIBaseInteraction, body: InteractionResponseBody): Promise<APIMessage>
  }
}

declare module '@discordjs/ws' {
  interface WorkerBootstrapper {
    hasShard(shardId: number): boolean
  }
}

declare module '@discordjs/rest' {
  interface REST {
    ping(): Promise<number>
  }
}
