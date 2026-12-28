import {
  ApplicationCommandOptionType,
  ApplicationCommandType,
  ApplicationIntegrationType,
  InteractionContextType,
} from '@discordjs/core'
import createApplicationCommand from '../../../builders/command'
import { makeRequest } from '../../../utils/request'
import { t } from '../../../utils/localization'
import { RequestMethod, ResponseType } from '../../../types/types'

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
  { text: '...' },
  {
    link: 'https://i.ibb.co/KprwTG1Z/optional.gif',
  },
  {
    link: 'https://i.ibb.co/ZR0T596v/baby.gif',
  },
  {
    link: 'https://i.ibb.co/DPCbDXsz/cries.gif',
  },
  {
    link: 'https://i.ibb.co/zhKZ4xDG/wall.gif',
  },
  {
    link: 'https://i.ibb.co/nqGPh7WH/speed.gif',
  },
  {
    link: 'https://i.ibb.co/9m0m67My/walter.gif',
  },
  {
    link: 'https://i.ibb.co/d4f3jfCK/roundsix.gif',
  },
  {
    link: 'https://i.ibb.co/dwn7C8dr/shaq.gif',
  },
  {
    link: 'https://i.ibb.co/JFvKYqKm/peak.gif',
  },
] as const

const textResponses = responses.filter(response => !('link' in response))
const gifResponses = responses.filter(response => 'link' in response)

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

    const responsePool = Math.random() < 0.33 ? gifResponses : textResponses
    const response = responsePool[Math.floor(Math.random() * responsePool.length)]!

    if ('link' in response) {
      const gif = await makeRequest(response.link, {
        method: RequestMethod.GET,
        response: ResponseType.BUFFER,
      })

      await client.api.interactions.respond(interaction, {
        content: `-# ↪ ${question}`,
        files: [{ name: '8ball.gif', data: gif }],
      })

      return
    }

    const answer = 'key' in response ? t(l, response.key) : response.text

    await client.api.interactions.respond(interaction, {
      content: `-# ↪ ${question}\n${answer}`,
    })
  },
})
