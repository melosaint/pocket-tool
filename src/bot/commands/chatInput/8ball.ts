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
    link: 'https://media.discordapp.net/attachments/1335601054406017024/1584925690703380572/uncaption.gif?ex=6b311293&is=6b2fc113&hm=cd3a4bc05cf180d6b3ef9b0552579821930ed28f5eb33f793065b60efe4aa22d',
  },
  {
    link: 'https://media.discordapp.net/attachments/1461466344146075844/1576309935359402065/image0.gif?ex=6b30b5c7&is=6b2f6447&hm=f508f0cf7d1917d3e61f7c7aba588ab9693a9090c34f95baeb831ea5dd9e2396',
  },
  {
    link: 'https://media.discordapp.net/attachments/1533875327439474879/1586404594567872686/speed.gif?ex=6b312de9&is=6b2fdc69&hm=7cbdb2cd445a19739c2ca77d2cb2924a9c1a28cf6df166a8e478b495c518e21b',
  },
  {
    link: 'https://media.discordapp.net/attachments/1475139877875220490/1496456719365050551/togif-3.gif?ex=6b30e76c&is=6b2f95ec&hm=a98a2d463b91cc6b10cbc27007ea1fa0f007b0e7ca9774aa5951a493700da8f1',
  },
  {
    link: 'https://media.discordapp.net/attachments/1533875327439474879/1586404594567872686/speed.gif?ex=6b312de9&is=6b2fdc69&hm=7cbdb2cd445a19739c2ca77d2cb2924a9c1a28cf6df166a8e478b495c518e21b',
  },
  {
    link: 'https://media.discordapp.net/attachments/1533875327439474879/1586407880217596005/walter.gif?ex=6b3130f8&is=6b2fdf78&hm=d48efcfeaddfac575ad2068775004142d1af9f0761394c6184cda0c30b4a94a4',
  },
  {
    link: 'https://media.discordapp.net/attachments/1533875327439474879/1586408107578495056/roundsix.gif?ex=6b31312e&is=6b2fdfae&hm=ac96475f07546070ab6cc6cd864eef312ea0b9cf9db53f764f1098f1003e19e2',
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

    const responsePool = Math.random() < 0.15 ? gifResponses : textResponses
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
