import {
  ApplicationCommandType,
  ApplicationIntegrationType,
  ComponentType,
  InteractionContextType,
  MessageFlags,
} from '@discordjs/core'
import createApplicationCommand from '../../../builders/command'
import { emoji } from '../../../utils/markdown'
import { makeRequest } from '../../../utils/request'
import { RequestMethod, ResponseType } from '../../../types/types'
import { t } from '../../../utils/localization'
import sharp from 'sharp'

createApplicationCommand({
  type: ApplicationCommandType.Message,
  name: {
    global: 'Turn Into GIF',
    'pt-BR': 'Transformar em GIF',
    'es-ES': 'Transformar en GIF',
  },
  integrationTypes: [ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall],
  contexts: [InteractionContextType.BotDM, InteractionContextType.Guild, InteractionContextType.PrivateChannel],
  cooldown: 3,
  defer: true,
  async run(interaction, client) {
    const l = interaction.locale

    const message = interaction.data.resolved.messages[interaction.data.target_id]

    const attachments = (
      message?.attachments?.length ? message.attachments : (message?.message_snapshots?.[0]?.message?.attachments ?? [])
    ).slice(0, 10)

    if (!attachments.length) {
      await client.api.interactions.respond(interaction, {
        components: [
          {
            type: ComponentType.Container,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `${emoji('Exclamation')} ${t(l, 'commands.gif.missing_image')}`,
              },
            ],
          },
        ],
        flags: MessageFlags.IsComponentsV2,
      })

      return
    }

    const files = await Promise.all(
      attachments.map(async (attachment, index) => {
        try {
          const buffer = await makeRequest(attachment.url, {
            method: RequestMethod.GET,
            response: ResponseType.BUFFER,
          })

          const gif = await sharp(buffer).gif().toBuffer()

          return {
            name: `gif-${index + 1}.gif`,
            data: gif,
          }
        } catch {
          return null
        }
      }),
    )

    const gifs = files.filter(file => file !== null)

    if (!gifs.length) {
      await client.api.interactions.respond(interaction, {
        components: [
          {
            type: ComponentType.Container,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `${emoji('Exclamation')} ${t(l, 'commands.gif.missing_images')}`,
              },
            ],
          },
        ],
        flags: MessageFlags.IsComponentsV2,
      })

      return
    }

    await client.api.interactions.respond(interaction, {
      content: `-# ${emoji('GIF')} ${t(l, 'commands.gif.tip')}`,
      files: gifs,
    })
  },
})
