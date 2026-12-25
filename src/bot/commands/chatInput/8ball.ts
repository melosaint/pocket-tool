import {
  ApplicationCommandOptionType,
  ApplicationCommandType,
  ApplicationIntegrationType,
  InteractionContextType,
} from '@discordjs/core'
import createApplicationCommand from '../../../builders/command'
import { t } from '../../../utils/localization'

const responseKeys = [
  'commands.8ball.responses.positive_1',
  'commands.8ball.responses.positive_2',
  'commands.8ball.responses.positive_3',
  'commands.8ball.responses.neutral_1',
  'commands.8ball.responses.neutral_2',
  'commands.8ball.responses.neutral_3',
  'commands.8ball.responses.negative_1',
  'commands.8ball.responses.negative_2',
  'commands.8ball.responses.negative_3',
]

createApplicationCommand({
  type: ApplicationCommandType.ChatInput,
  name: {
    global: '8ball',
    'pt-BR': 'bola-8',
    'es-ES': 'bola-8',
  },
  description: {
    global: 'Ask the magic 8-ball a question',
    'pt-BR': 'Faça uma pergunta à Bola 8 mágica.',
    'es-ES': 'Haz una pregunta a la bola mágica 8.',
  },
  options: [
    {
      type: ApplicationCommandOptionType.String,
      name: {
        global: 'question',
        'pt-BR': 'pergunta',
        'es-ES': 'pregunta',
      },
      description: {
        global: 'The question you want to ask the 8-ball',
        'pt-BR': 'A pergunta que você quer fazer à Bola 8.',
        'es-ES': 'La pregunta que quieres hacerle a la bola 8.',
      },
      required: true,
    },
  ],
  integrationTypes: [ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall],
  contexts: [InteractionContextType.BotDM, InteractionContextType.Guild, InteractionContextType.PrivateChannel],
  cooldown: 3,
  defer: true,
  async run(interaction, option, client) {
    const l = interaction.locale

    const { question } = option

    await client.api.interactions.respond(interaction, {
      content: `-# ↪ ${question}\n${t(l, responseKeys[Math.floor(Math.random() * responseKeys.length)]!)}`,
    })
  },
})
