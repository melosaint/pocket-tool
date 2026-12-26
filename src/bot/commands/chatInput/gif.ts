import {
  ApplicationCommandOptionType,
  ApplicationCommandType,
  ApplicationIntegrationType,
  InteractionContextType,
} from '@discordjs/core'
import createApplicationCommand from '../../../builders/command'
import { makeRequest } from '../../../utils/request'
import { RequestMethod, ResponseType } from '../../../types/types'
import { emoji } from '../../../utils/markdown'
import { t } from '../../../utils/localization'
import sharp from 'sharp'

createApplicationCommand({
  type: ApplicationCommandType.ChatInput,
  name: {
    global: 'gif',
    'pt-BR': 'gif',
    'es-ES': 'gif',
  },
  description: {
    global: 'Turn an image into a GIF',
    'pt-BR': 'Transforme uma imagem em um GIF',
    'es-ES': 'Transformar una imagen en un GIF',
  },
  integrationTypes: [ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall],
  contexts: [InteractionContextType.BotDM, InteractionContextType.Guild, InteractionContextType.PrivateChannel],
  options: [
    {
      type: ApplicationCommandOptionType.Attachment,
      name: {
        global: 'attachment',
        'pt-BR': 'anexo',
        'es-ES': 'adjunto',
      },
      description: {
        global: 'The image to turn into a GIF',
        'pt-BR': 'A imagem para transformar em um GIF',
        'es-ES': 'La imagen para transformar en un GIF',
      },
      required: true,
    },
    {
      type: ApplicationCommandOptionType.String,
      name: {
        global: 'name',
        'pt-BR': 'nome',
        'es-ES': 'nombre',
      },
      description: {
        global: 'The name of the GIF',
        'pt-BR': 'O nome do GIF',
        'es-ES': 'El nombre del GIF',
      },
      required: false,
    },
  ],
  cooldown: 3,
  defer: true,
  async run(interaction, options, client) {
    const { attachment, name } = options

    const buffer = await makeRequest(attachment.url, {
      method: RequestMethod.GET,
      response: ResponseType.BUFFER,
    })

    const gif = await sharp(buffer).gif().toBuffer()

    await client.api.interactions.respond(interaction, {
      content: `-# ${emoji('GIF')} ${t(interaction.locale, 'commands.gif.tip')}`,
      files: [
        {
          name: `${name ?? 'gif'}.gif`,
          data: gif,
        },
      ],
    })
  },
})
