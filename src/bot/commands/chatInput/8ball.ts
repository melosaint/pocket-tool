import {
  ApplicationCommandOptionType,
  ApplicationCommandType,
  ApplicationIntegrationType,
  InteractionContextType,
} from '@discordjs/core'
import createApplicationCommand from '../../../builders/command'
import { t } from '../../../utils/localization'

const responses = [
  { key: 'commands.8ball.responses.positive_1' },
  { key: 'commands.8ball.responses.positive_2' },
  { key: 'commands.8ball.responses.positive_3' },
  { key: 'commands.8ball.responses.neutral_1' },
  { key: 'commands.8ball.responses.neutral_2' },
  { key: 'commands.8ball.responses.neutral_3' },
  { key: 'commands.8ball.responses.negative_1' },
  { key: 'commands.8ball.responses.negative_2' },
  { key: 'commands.8ball.responses.negative_3' },
  {
    text: 'https://media.discordapp.net/attachments/1335601054406017024/1584925690703380572/uncaption.gif?ex=6b311293&is=6b2fc113&hm=cd3a4bc05cf180d6b3ef9b0552579821930ed28f5eb33f793065b60efe4aa22d',
  },
  {
    text: 'https://media.discordapp.net/attachments/1461466344146075844/1576309935359402065/image0.gif?ex=6b30b5c7&is=6b2f6447&hm=f508f0cf7d1917d3e61f7c7aba588ab9693a9090c34f95baeb831ea5dd9e2396',
  },
  { text: '...' },
  {
    text: 'https://images-ext-1.discordapp.net/external/JDVSuag7OeWR9Vf4IuniIqMtyi_-_7zxmlCtDgLCm08/https/static.klipy.com/ii/39f2394ae36df6e199be9eb7c9fa1012/24/7c/fSlxrJ9rpG9O.mp4',
  },

  {
    text: 'https://media.discordapp.net/attachments/1475139877875220490/1496456719365050551/togif-3.gif?ex=6b30e76c&is=6b2f95ec&hm=a98a2d463b91cc6b10cbc27007ea1fa0f007b0e7ca9774aa5951a493700da8f1',
  },
  {
    text: 'https://images-ext-1.discordapp.net/external/idG35lkR2WICVkBT5rikLUaZku2k4HVd9bYt5RE3PF0/https/static.klipy.com/ii/4493325008d34b7bf8cd6813cd5c1619/6f/c3/BAxFdH2mP5VY.mp4',
  },
] as const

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

    const response = responses[Math.floor(Math.random() * responses.length)]!
    const answer = 'key' in response ? t(l, response.key) : response.text

    await client.api.interactions.respond(interaction, {
      content: `-# ↪ ${question}\n${answer}`,
    })
  },
})
