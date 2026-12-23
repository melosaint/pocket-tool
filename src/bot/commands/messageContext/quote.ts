// eventually i might add more customization

import {
  ApplicationCommandType,
  ApplicationIntegrationType,
  ButtonStyle,
  ComponentType,
  InteractionContextType,
  MessageFlags,
  type APIMessageComponentButtonInteraction,
  type APIMessageComponentSelectMenuInteraction,
  type APIModalSubmitInteraction,
} from '@discordjs/core'
import createApplicationCommand from '../../../builders/command'
import { cdn, emoji, hyperlink } from '../../../utils/markdown'
import type { EffectKey, FontKey, FontSizeKey } from '../../../utils/card'
import { Collection } from '@discordjs/collection'
import { makeRequest } from '../../../utils/request'
import { RequestMethod, ResponseType } from '../../../types/types'
import { resolveQuoteContent, toComponentEmoji } from '../../../utils/utils'
import { convertToHex, type Hexadecimal } from '@tolga1452/toolbox.js'
import { t } from '../../../utils/localization'
import { getInteractionCollectorDeadline } from '../../../builders/collector'

type Session = {
  avatar: Buffer
  font: FontKey
  fontSize: FontSizeKey
  fontColor?: Hexadecimal
  color?: Hexadecimal
  effects: EffectKey[]
  content: string
  emojis: Record<string, Buffer>
  stickers: Buffer[]
}

createApplicationCommand({
  type: ApplicationCommandType.Message,
  name: {
    global: 'Quote This Message',
    'pt-BR': 'Citar Este Mensagem',
    'es-ES': 'Citar Este Mensaje',
  },
  integrationTypes: [ApplicationIntegrationType.GuildInstall, ApplicationIntegrationType.UserInstall],
  contexts: [InteractionContextType.BotDM, InteractionContextType.Guild, InteractionContextType.PrivateChannel],
  cooldown: 3,
  defer: true,
  async run(interaction, client) {
    const l = interaction.locale

    const message = interaction.data.resolved.messages[interaction.data.target_id]

    if (message?.message_snapshots && message.message_snapshots.length > 0) {
      await client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
        components: [
          {
            type: ComponentType.Container,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `${emoji('Exclamation')} ${t(l, 'commands.quote.forwarded')}`,
              },
            ],
          },
        ],
        flags: MessageFlags.IsComponentsV2,
      })

      return
    }

    if (!message || (!message.content.trim() && !message.sticker_items?.length)) {
      await client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
        components: [
          {
            type: ComponentType.Container,
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `${emoji('Exclamation')} ${t(l, 'commands.quote.missing_text_or_sticker')}`,
              },
            ],
          },
        ],
        flags: MessageFlags.IsComponentsV2,
      })

      return
    }

    const { CARD_FONTS, FONT_SIZES, renderQuoteCard, resolveColorPickerValue } = await import('../../../utils/card')

    const avatar = await makeRequest(
      message.author.avatar
        ? cdn(`/avatars/${message.author.id}/${message.author.avatar}`, 4096, 'webp', false)
        : cdn(`/embed/avatars/${Number(BigInt(message.author.id) >> 22n) % 6}`, 4096, 'png'),
      {
        method: RequestMethod.GET,
        response: ResponseType.BUFFER,
      },
    )

    const sessions = new Collection<string, Session>()

    const quote = await resolveQuoteContent(message)

    sessions.set(interaction.token, {
      avatar,
      font: 'modern',
      fontSize: 'auto',
      fontColor: '#f5f5f5',
      color: '#000000',
      effects: [],
      content: quote.content,
      emojis: quote.emojis,
      stickers: quote.stickers,
    })

    const session = sessions.get(interaction.token)

    if (!session) return

    let card = await renderQuoteCard({
      avatar: session.avatar,
      quote: quote.content,
      emojis: quote.emojis,
      stickers: quote.stickers,
      credit: message.author.global_name ?? message.author.username,
      mention: `@${message.author.username}`,
      font: session.font,
      fontSize: session.fontSize,
      fontColor: session.fontColor,
      color: session.color,
      effects: session.effects,
    })

    const response = await client.api.interactions.respond(
      interaction.application_id,
      interaction.id,
      interaction.token,
      {
        components: [
          {
            type: ComponentType.TextDisplay,
            content: `-# ${hyperlink(`https://discord.com/channels/${interaction.guild_id ?? '@me'}/${message.channel_id}/${message.id}`, t(l, 'commands.quote.original'))}`,
          },
          {
            type: ComponentType.MediaGallery,
            items: [
              {
                media: {
                  url: `attachment://quote.gif`,
                },
              },
            ],
          },
          {
            type: ComponentType.ActionRow,
            components: [
              {
                type: ComponentType.Button,
                custom_id: 'font',
                emoji: toComponentEmoji('MPlusRounded'),
                style: ButtonStyle.Secondary,
              },
              {
                type: ComponentType.Button,
                custom_id: 'color',
                emoji: toComponentEmoji('Color'),
                style: ButtonStyle.Secondary,
              },
              {
                type: ComponentType.Button,
                custom_id: 'layout',
                emoji: toComponentEmoji('Layout'),
                style: ButtonStyle.Secondary,
              },
              {
                type: ComponentType.OverflowMenu,
                groups: [
                  {
                    label: t(l, 'commands.quote.effects.title'),
                    components: [
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'flip',
                        emoji: toComponentEmoji('Flip'),
                        label: t(l, 'commands.quote.effects.flip.name'),
                        description: t(l, 'commands.quote.effects.flip.description'),
                      },
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'flop',
                        emoji: toComponentEmoji('Flop'),
                        label: t(l, 'commands.quote.effects.flop.name'),
                        description: t(l, 'commands.quote.effects.flop.description'),
                      },
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'grayscale',
                        emoji: toComponentEmoji('Grayscale'),
                        label: t(l, 'commands.quote.effects.grayscale.name'),
                        description: t(l, 'commands.quote.effects.grayscale.description'),
                      },
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'blur',
                        emoji: toComponentEmoji('Blur'),
                        label: t(l, 'commands.quote.effects.blur.name'),
                        description: t(l, 'commands.quote.effects.blur.description'),
                      },
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'brightness',
                        emoji: toComponentEmoji('BrightnessBoost'),
                        label: t(l, 'commands.quote.effects.brightness.name'),
                        description: t(l, 'commands.quote.effects.brightness.description'),
                      },
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'pixelate',
                        emoji: toComponentEmoji('Pixelate'),
                        label: t(l, 'commands.quote.effects.pixelate.name'),
                        description: t(l, 'commands.quote.effects.pixelate.description'),
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
        files: [
          {
            name: `quote.gif`,
            data: card,
          },
        ],
        flags: MessageFlags.IsComponentsV2,
      },
    )

    const collector = client.api.interactions.createCollector<
      APIMessageComponentButtonInteraction | APIModalSubmitInteraction | APIMessageComponentSelectMenuInteraction
    >({
      key: 'quote',
      filter: async i => {
        if (i.message?.id !== response.id) return false

        if ((i.user?.id ?? i.member?.user.id) !== (interaction.user?.id ?? interaction.member?.user.id)) {
          await client.api.interactions.reply(i.id, i.token, {
            content: t(l, 'commands.quote.filter'),
            flags: MessageFlags.Ephemeral,
          })

          return false
        }

        return true
      },
      duration: 5 * 60 * 1000,
      hardDeadline: getInteractionCollectorDeadline(interaction.id),
    })

    collector.on('collect', async i => {
      switch (i.data.custom_id) {
        case 'font': {
          await client.api.interactions.createModal(i.id, i.token, {
            title: t(l, 'commands.quote.modals.font.title'),
            custom_id: 'font_modal',
            components: [
              {
                type: ComponentType.Label,
                label: t(l, 'commands.quote.modals.font.style_label'),
                component: {
                  type: ComponentType.StringSelect,
                  custom_id: 'font_style',
                  options: Object.entries(CARD_FONTS).map(([value, item]) => ({
                    emoji: toComponentEmoji(item.emoji),
                    label: item.label,
                    description: item.description,
                    value,
                    default: value === session.font,
                  })),
                },
              },
              {
                type: ComponentType.Label,
                label: t(l, 'commands.quote.modals.font.size_label'),
                component: {
                  type: ComponentType.StringSelect,
                  custom_id: 'font_size',
                  options: Object.entries(FONT_SIZES).map(([value, item]) => ({
                    emoji: value === session.fontSize ? toComponentEmoji('Selected') : undefined,
                    label: item.label,
                    description: item.description,
                    value,
                    default: value === session.fontSize,
                  })),
                },
              },
            ],
          })

          break
        }
        case 'color': {
          await client.api.interactions.createModal(i.id, i.token, {
            title: t(l, 'commands.quote.modals.color.title'),
            custom_id: 'color_modal',
            components: [
              {
                type: ComponentType.Label,
                label: t(l, 'commands.quote.modals.color.text_label'),
                component: {
                  type: ComponentType.ColorPicker,
                  custom_id: 'color_picker',
                  default: resolveColorPickerValue(session.fontColor),
                },
              },
              {
                type: ComponentType.Label,
                label: t(l, 'commands.quote.modals.color.card_label'),
                component: {
                  type: ComponentType.ColorPicker,
                  custom_id: 'card_color_picker',
                  default: resolveColorPickerValue(session.color),
                },
              },
            ],
          })

          break
        }
        case 'layout': {
          await client.api.interactions.deferMessageUpdate(i.id, i.token)

          const index = session.effects.indexOf('full-bleed')

          if (index === -1) session.effects.push('full-bleed')
          else session.effects.splice(index, 1)

          card = await renderQuoteCard({
            avatar: session.avatar,
            quote: session.content,
            emojis: session.emojis,
            stickers: session.stickers,
            credit: message.author.global_name ?? message.author.username,
            mention: `@${message.author.username}`,
            font: session.font,
            fontSize: session.fontSize,
            fontColor: session.fontColor,
            color: session.color,
            effects: session.effects,
          })

          await client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `-# ${hyperlink(`https://discord.com/channels/${interaction.guild_id ?? '@me'}/${message.channel_id}/${message.id}`, t(l, 'commands.quote.original'))}`,
              },
              {
                type: ComponentType.MediaGallery,
                items: [
                  {
                    media: {
                      url: `attachment://quote.gif`,
                    },
                  },
                ],
              },
              {
                type: ComponentType.ActionRow,
                components: [
                  {
                    type: ComponentType.Button,
                    custom_id: 'font',
                    emoji: toComponentEmoji('MPlusRounded'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'color',
                    emoji: toComponentEmoji('Color'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'layout',
                    emoji: toComponentEmoji('Layout'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.OverflowMenu,
                    groups: [
                      {
                        label: t(l, 'commands.quote.effects.title'),
                        components: [
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flip',
                            emoji: toComponentEmoji('Flip'),
                            label: t(l, 'commands.quote.effects.flip.name'),
                            description: t(l, 'commands.quote.effects.flip.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flop',
                            emoji: toComponentEmoji('Flop'),
                            label: t(l, 'commands.quote.effects.flop.name'),
                            description: t(l, 'commands.quote.effects.flop.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'grayscale',
                            emoji: toComponentEmoji('Grayscale'),
                            label: t(l, 'commands.quote.effects.grayscale.name'),
                            description: t(l, 'commands.quote.effects.grayscale.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'blur',
                            emoji: toComponentEmoji('Blur'),
                            label: t(l, 'commands.quote.effects.blur.name'),
                            description: t(l, 'commands.quote.effects.blur.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'brightness',
                            emoji: toComponentEmoji('BrightnessBoost'),
                            label: t(l, 'commands.quote.effects.brightness.name'),
                            description: t(l, 'commands.quote.effects.brightness.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'pixelate',
                            emoji: toComponentEmoji('Pixelate'),
                            label: t(l, 'commands.quote.effects.pixelate.name'),
                            description: t(l, 'commands.quote.effects.pixelate.description'),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
            files: [
              {
                name: `quote.gif`,
                data: card,
              },
            ],
            flags: MessageFlags.IsComponentsV2,
          })

          break
        }
        case 'flip': {
          await client.api.interactions.deferMessageUpdate(i.id, i.token)

          const index = session.effects.indexOf('flip')

          if (index === -1) session.effects.push('flip')
          else session.effects.splice(index, 1)

          card = await renderQuoteCard({
            avatar: session.avatar,
            quote: session.content,
            emojis: session.emojis,
            stickers: session.stickers,
            credit: message.author.global_name ?? message.author.username,
            mention: `@${message.author.username}`,
            font: session.font,
            fontSize: session.fontSize,
            fontColor: session.fontColor,
            color: session.color,
            effects: session.effects,
          })

          await client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `-# ${hyperlink(`https://discord.com/channels/${interaction.guild_id ?? '@me'}/${message.channel_id}/${message.id}`, t(l, 'commands.quote.original'))}`,
              },
              {
                type: ComponentType.MediaGallery,
                items: [
                  {
                    media: {
                      url: `attachment://quote.gif`,
                    },
                  },
                ],
              },
              {
                type: ComponentType.ActionRow,
                components: [
                  {
                    type: ComponentType.Button,
                    custom_id: 'font',
                    emoji: toComponentEmoji('MPlusRounded'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'color',
                    emoji: toComponentEmoji('Color'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'layout',
                    emoji: toComponentEmoji('Layout'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.OverflowMenu,
                    groups: [
                      {
                        label: t(l, 'commands.quote.effects.title'),
                        components: [
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flip',
                            emoji: toComponentEmoji('Flip'),
                            label: t(l, 'commands.quote.effects.flip.name'),
                            description: t(l, 'commands.quote.effects.flip.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flop',
                            emoji: toComponentEmoji('Flop'),
                            label: t(l, 'commands.quote.effects.flop.name'),
                            description: t(l, 'commands.quote.effects.flop.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'grayscale',
                            emoji: toComponentEmoji('Grayscale'),
                            label: t(l, 'commands.quote.effects.grayscale.name'),
                            description: t(l, 'commands.quote.effects.grayscale.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'blur',
                            emoji: toComponentEmoji('Blur'),
                            label: t(l, 'commands.quote.effects.blur.name'),
                            description: t(l, 'commands.quote.effects.blur.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'brightness',
                            emoji: toComponentEmoji('BrightnessBoost'),
                            label: t(l, 'commands.quote.effects.brightness.name'),
                            description: t(l, 'commands.quote.effects.brightness.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'pixelate',
                            emoji: toComponentEmoji('Pixelate'),
                            label: t(l, 'commands.quote.effects.pixelate.name'),
                            description: t(l, 'commands.quote.effects.pixelate.description'),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
            files: [
              {
                name: `quote.gif`,
                data: card,
              },
            ],
            flags: MessageFlags.IsComponentsV2,
          })

          break
        }
        case 'flop': {
          await client.api.interactions.deferMessageUpdate(i.id, i.token)

          const index = session.effects.indexOf('flop')

          if (index === -1) session.effects.push('flop')
          else session.effects.splice(index, 1)

          card = await renderQuoteCard({
            avatar: session.avatar,
            quote: session.content,
            emojis: session.emojis,
            stickers: session.stickers,
            credit: message.author.global_name ?? message.author.username,
            mention: `@${message.author.username}`,
            font: session.font,
            fontSize: session.fontSize,
            fontColor: session.fontColor,
            color: session.color,
            effects: session.effects,
          })

          await client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `-# ${hyperlink(`https://discord.com/channels/${interaction.guild_id ?? '@me'}/${message.channel_id}/${message.id}`, t(l, 'commands.quote.original'))}`,
              },
              {
                type: ComponentType.MediaGallery,
                items: [
                  {
                    media: {
                      url: `attachment://quote.gif`,
                    },
                  },
                ],
              },
              {
                type: ComponentType.ActionRow,
                components: [
                  {
                    type: ComponentType.Button,
                    custom_id: 'font',
                    emoji: toComponentEmoji('MPlusRounded'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'color',
                    emoji: toComponentEmoji('Color'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'layout',
                    emoji: toComponentEmoji('Layout'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.OverflowMenu,
                    groups: [
                      {
                        label: t(l, 'commands.quote.effects.title'),
                        components: [
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flip',
                            emoji: toComponentEmoji('Flip'),
                            label: t(l, 'commands.quote.effects.flip.name'),
                            description: t(l, 'commands.quote.effects.flip.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flop',
                            emoji: toComponentEmoji('Flop'),
                            label: t(l, 'commands.quote.effects.flop.name'),
                            description: t(l, 'commands.quote.effects.flop.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'grayscale',
                            emoji: toComponentEmoji('Grayscale'),
                            label: t(l, 'commands.quote.effects.grayscale.name'),
                            description: t(l, 'commands.quote.effects.grayscale.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'blur',
                            emoji: toComponentEmoji('Blur'),
                            label: t(l, 'commands.quote.effects.blur.name'),
                            description: t(l, 'commands.quote.effects.blur.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'brightness',
                            emoji: toComponentEmoji('BrightnessBoost'),
                            label: t(l, 'commands.quote.effects.brightness.name'),
                            description: t(l, 'commands.quote.effects.brightness.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'pixelate',
                            emoji: toComponentEmoji('Pixelate'),
                            label: t(l, 'commands.quote.effects.pixelate.name'),
                            description: t(l, 'commands.quote.effects.pixelate.description'),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
            files: [
              {
                name: `quote.gif`,
                data: card,
              },
            ],
            flags: MessageFlags.IsComponentsV2,
          })

          break
        }
        case 'grayscale': {
          await client.api.interactions.deferMessageUpdate(i.id, i.token)

          const index = session.effects.indexOf('grayscale')

          if (index === -1) session.effects.push('grayscale')
          else session.effects.splice(index, 1)

          card = await renderQuoteCard({
            avatar: session.avatar,
            quote: session.content,
            emojis: session.emojis,
            stickers: session.stickers,
            credit: message.author.global_name ?? message.author.username,
            mention: `@${message.author.username}`,
            font: session.font,
            fontSize: session.fontSize,
            fontColor: session.fontColor,
            color: session.color,
            effects: session.effects,
          })

          await client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `-# ${hyperlink(`https://discord.com/channels/${interaction.guild_id ?? '@me'}/${message.channel_id}/${message.id}`, t(l, 'commands.quote.original'))}`,
              },
              {
                type: ComponentType.MediaGallery,
                items: [
                  {
                    media: {
                      url: `attachment://quote.gif`,
                    },
                  },
                ],
              },
              {
                type: ComponentType.ActionRow,
                components: [
                  {
                    type: ComponentType.Button,
                    custom_id: 'font',
                    emoji: toComponentEmoji('MPlusRounded'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'color',
                    emoji: toComponentEmoji('Color'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'layout',
                    emoji: toComponentEmoji('Layout'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.OverflowMenu,
                    groups: [
                      {
                        label: t(l, 'commands.quote.effects.title'),
                        components: [
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flip',
                            emoji: toComponentEmoji('Flip'),
                            label: t(l, 'commands.quote.effects.flip.name'),
                            description: t(l, 'commands.quote.effects.flip.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flop',
                            emoji: toComponentEmoji('Flop'),
                            label: t(l, 'commands.quote.effects.flop.name'),
                            description: t(l, 'commands.quote.effects.flop.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'grayscale',
                            emoji: toComponentEmoji('Grayscale'),
                            label: t(l, 'commands.quote.effects.grayscale.name'),
                            description: t(l, 'commands.quote.effects.grayscale.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'blur',
                            emoji: toComponentEmoji('Blur'),
                            label: t(l, 'commands.quote.effects.blur.name'),
                            description: t(l, 'commands.quote.effects.blur.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'brightness',
                            emoji: toComponentEmoji('BrightnessBoost'),
                            label: t(l, 'commands.quote.effects.brightness.name'),
                            description: t(l, 'commands.quote.effects.brightness.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'pixelate',
                            emoji: toComponentEmoji('Pixelate'),
                            label: t(l, 'commands.quote.effects.pixelate.name'),
                            description: t(l, 'commands.quote.effects.pixelate.description'),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
            files: [
              {
                name: `quote.gif`,
                data: card,
              },
            ],
            flags: MessageFlags.IsComponentsV2,
          })
          break
        }
        case 'blur': {
          await client.api.interactions.deferMessageUpdate(i.id, i.token)

          const index = session.effects.indexOf('blur')

          if (index === -1) session.effects.push('blur')
          else session.effects.splice(index, 1)

          card = await renderQuoteCard({
            avatar: session.avatar,
            quote: session.content,
            emojis: session.emojis,
            stickers: session.stickers,
            credit: message.author.global_name ?? message.author.username,
            mention: `@${message.author.username}`,
            font: session.font,
            fontSize: session.fontSize,
            fontColor: session.fontColor,
            color: session.color,
            effects: session.effects,
          })

          await client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `-# ${hyperlink(`https://discord.com/channels/${interaction.guild_id ?? '@me'}/${message.channel_id}/${message.id}`, t(l, 'commands.quote.original'))}`,
              },
              {
                type: ComponentType.MediaGallery,
                items: [
                  {
                    media: {
                      url: `attachment://quote.gif`,
                    },
                  },
                ],
              },
              {
                type: ComponentType.ActionRow,
                components: [
                  {
                    type: ComponentType.Button,
                    custom_id: 'font',
                    emoji: toComponentEmoji('MPlusRounded'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'color',
                    emoji: toComponentEmoji('Color'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'layout',
                    emoji: toComponentEmoji('Layout'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.OverflowMenu,
                    groups: [
                      {
                        label: t(l, 'commands.quote.effects.title'),
                        components: [
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flip',
                            emoji: toComponentEmoji('Flip'),
                            label: t(l, 'commands.quote.effects.flip.name'),
                            description: t(l, 'commands.quote.effects.flip.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flop',
                            emoji: toComponentEmoji('Flop'),
                            label: t(l, 'commands.quote.effects.flop.name'),
                            description: t(l, 'commands.quote.effects.flop.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'grayscale',
                            emoji: toComponentEmoji('Grayscale'),
                            label: t(l, 'commands.quote.effects.grayscale.name'),
                            description: t(l, 'commands.quote.effects.grayscale.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'blur',
                            emoji: toComponentEmoji('Blur'),
                            label: t(l, 'commands.quote.effects.blur.name'),
                            description: t(l, 'commands.quote.effects.blur.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'brightness',
                            emoji: toComponentEmoji('BrightnessBoost'),
                            label: t(l, 'commands.quote.effects.brightness.name'),
                            description: t(l, 'commands.quote.effects.brightness.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'pixelate',
                            emoji: toComponentEmoji('Pixelate'),
                            label: t(l, 'commands.quote.effects.pixelate.name'),
                            description: t(l, 'commands.quote.effects.pixelate.description'),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
            files: [
              {
                name: `quote.gif`,
                data: card,
              },
            ],
            flags: MessageFlags.IsComponentsV2,
          })
          break
        }
        case 'brightness': {
          await client.api.interactions.deferMessageUpdate(i.id, i.token)

          const index = session.effects.indexOf('brightness')

          if (index === -1) session.effects.push('brightness')
          else session.effects.splice(index, 1)

          card = await renderQuoteCard({
            avatar: session.avatar,
            quote: session.content,
            emojis: session.emojis,
            stickers: session.stickers,
            credit: message.author.global_name ?? message.author.username,
            mention: `@${message.author.username}`,
            font: session.font,
            fontSize: session.fontSize,
            fontColor: session.fontColor,
            color: session.color,
            effects: session.effects,
          })

          await client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `-# ${hyperlink(`https://discord.com/channels/${interaction.guild_id ?? '@me'}/${message.channel_id}/${message.id}`, t(l, 'commands.quote.original'))}`,
              },
              {
                type: ComponentType.MediaGallery,
                items: [
                  {
                    media: {
                      url: `attachment://quote.gif`,
                    },
                  },
                ],
              },
              {
                type: ComponentType.ActionRow,
                components: [
                  {
                    type: ComponentType.Button,
                    custom_id: 'font',
                    emoji: toComponentEmoji('MPlusRounded'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'color',
                    emoji: toComponentEmoji('Color'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'layout',
                    emoji: toComponentEmoji('Layout'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.OverflowMenu,
                    groups: [
                      {
                        label: t(l, 'commands.quote.effects.title'),
                        components: [
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flip',
                            emoji: toComponentEmoji('Flip'),
                            label: t(l, 'commands.quote.effects.flip.name'),
                            description: t(l, 'commands.quote.effects.flip.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flop',
                            emoji: toComponentEmoji('Flop'),
                            label: t(l, 'commands.quote.effects.flop.name'),
                            description: t(l, 'commands.quote.effects.flop.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'grayscale',
                            emoji: toComponentEmoji('Grayscale'),
                            label: t(l, 'commands.quote.effects.grayscale.name'),
                            description: t(l, 'commands.quote.effects.grayscale.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'blur',
                            emoji: toComponentEmoji('Blur'),
                            label: t(l, 'commands.quote.effects.blur.name'),
                            description: t(l, 'commands.quote.effects.blur.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'brightness',
                            emoji: toComponentEmoji('BrightnessBoost'),
                            label: t(l, 'commands.quote.effects.brightness.name'),
                            description: t(l, 'commands.quote.effects.brightness.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'pixelate',
                            emoji: toComponentEmoji('Pixelate'),
                            label: t(l, 'commands.quote.effects.pixelate.name'),
                            description: t(l, 'commands.quote.effects.pixelate.description'),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
            files: [
              {
                name: `quote.gif`,
                data: card,
              },
            ],
            flags: MessageFlags.IsComponentsV2,
          })

          break
        }
        case 'pixelate': {
          await client.api.interactions.deferMessageUpdate(i.id, i.token)

          const index = session.effects.indexOf('pixelate')

          if (index === -1) session.effects.push('pixelate')
          else session.effects.splice(index, 1)

          card = await renderQuoteCard({
            avatar: session.avatar,
            quote: session.content,
            emojis: session.emojis,
            stickers: session.stickers,
            credit: message.author.global_name ?? message.author.username,
            mention: `@${message.author.username}`,
            font: session.font,
            fontSize: session.fontSize,
            fontColor: session.fontColor,
            color: session.color,
            effects: session.effects,
          })

          await client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `-# ${hyperlink(`https://discord.com/channels/${interaction.guild_id ?? '@me'}/${message.channel_id}/${message.id}`, t(l, 'commands.quote.original'))}`,
              },
              {
                type: ComponentType.MediaGallery,
                items: [
                  {
                    media: {
                      url: `attachment://quote.gif`,
                    },
                  },
                ],
              },
              {
                type: ComponentType.ActionRow,
                components: [
                  {
                    type: ComponentType.Button,
                    custom_id: 'font',
                    emoji: toComponentEmoji('MPlusRounded'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'color',
                    emoji: toComponentEmoji('Color'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'layout',
                    emoji: toComponentEmoji('Layout'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.OverflowMenu,
                    groups: [
                      {
                        label: t(l, 'commands.quote.effects.title'),
                        components: [
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flip',
                            emoji: toComponentEmoji('Flip'),
                            label: t(l, 'commands.quote.effects.flip.name'),
                            description: t(l, 'commands.quote.effects.flip.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flop',
                            emoji: toComponentEmoji('Flop'),
                            label: t(l, 'commands.quote.effects.flop.name'),
                            description: t(l, 'commands.quote.effects.flop.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'grayscale',
                            emoji: toComponentEmoji('Grayscale'),
                            label: t(l, 'commands.quote.effects.grayscale.name'),
                            description: t(l, 'commands.quote.effects.grayscale.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'blur',
                            emoji: toComponentEmoji('Blur'),
                            label: t(l, 'commands.quote.effects.blur.name'),
                            description: t(l, 'commands.quote.effects.blur.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'brightness',
                            emoji: toComponentEmoji('BrightnessBoost'),
                            label: t(l, 'commands.quote.effects.brightness.name'),
                            description: t(l, 'commands.quote.effects.brightness.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'pixelate',
                            emoji: toComponentEmoji('Pixelate'),
                            label: t(l, 'commands.quote.effects.pixelate.name'),
                            description: t(l, 'commands.quote.effects.pixelate.description'),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
            files: [
              {
                name: `quote.gif`,
                data: card,
              },
            ],
            flags: MessageFlags.IsComponentsV2,
          })
          break
        }
        case 'font_modal': {
          await client.api.interactions.deferMessageUpdate(i.id, i.token)

          // @ts-ignore
          const font = (i as APIModalSubmitInteraction).data.components[0].component.values[0]
          // @ts-ignore
          const size = (i as APIModalSubmitInteraction).data.components[1].component.values[0]

          session.font = (font as FontKey) ?? session.font
          session.fontSize = (size as FontSizeKey) ?? session.fontSize

          card = await renderQuoteCard({
            avatar: session.avatar,
            quote: session.content,
            emojis: session.emojis,
            stickers: session.stickers,
            credit: message.author.global_name ?? message.author.username,
            mention: `@${message.author.username}`,
            font: session.font,
            fontSize: session.fontSize,
            fontColor: session.fontColor,
            color: session.color,
            effects: session.effects,
          })

          await client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `-# ${hyperlink(`https://discord.com/channels/${interaction.guild_id ?? '@me'}/${message.channel_id}/${message.id}`, t(l, 'commands.quote.original'))}`,
              },
              {
                type: ComponentType.MediaGallery,
                items: [
                  {
                    media: {
                      url: `attachment://quote.gif`,
                    },
                  },
                ],
              },
              {
                type: ComponentType.ActionRow,
                components: [
                  {
                    type: ComponentType.Button,
                    custom_id: 'font',
                    emoji: toComponentEmoji('MPlusRounded'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'color',
                    emoji: toComponentEmoji('Color'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'layout',
                    emoji: toComponentEmoji('Layout'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.OverflowMenu,
                    groups: [
                      {
                        label: t(l, 'commands.quote.effects.title'),
                        components: [
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flip',
                            emoji: toComponentEmoji('Flip'),
                            label: t(l, 'commands.quote.effects.flip.name'),
                            description: t(l, 'commands.quote.effects.flip.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flop',
                            emoji: toComponentEmoji('Flop'),
                            label: t(l, 'commands.quote.effects.flop.name'),
                            description: t(l, 'commands.quote.effects.flop.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'grayscale',
                            emoji: toComponentEmoji('Grayscale'),
                            label: t(l, 'commands.quote.effects.grayscale.name'),
                            description: t(l, 'commands.quote.effects.grayscale.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'blur',
                            emoji: toComponentEmoji('Blur'),
                            label: t(l, 'commands.quote.effects.blur.name'),
                            description: t(l, 'commands.quote.effects.blur.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'brightness',
                            emoji: toComponentEmoji('BrightnessBoost'),
                            label: t(l, 'commands.quote.effects.brightness.name'),
                            description: t(l, 'commands.quote.effects.brightness.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'pixelate',
                            emoji: toComponentEmoji('Pixelate'),
                            label: t(l, 'commands.quote.effects.pixelate.name'),
                            description: t(l, 'commands.quote.effects.pixelate.description'),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
            files: [
              {
                name: `quote.gif`,
                data: card,
              },
            ],
            flags: MessageFlags.IsComponentsV2,
          })

          break
        }
        case 'color_modal': {
          await client.api.interactions.deferMessageUpdate(i.id, i.token)

          // @ts-ignore
          const fontColor = (i as APIModalSubmitInteraction).data.components[0].component.value
          // @ts-ignore
          const color = (i as APIModalSubmitInteraction).data.components[1].component.value

          session.fontColor = convertToHex(fontColor)
          session.color = convertToHex(color)

          card = await renderQuoteCard({
            avatar: session.avatar,
            quote: session.content,
            emojis: session.emojis,
            stickers: session.stickers,
            credit: message.author.global_name ?? message.author.username,
            mention: `@${message.author.username}`,
            font: session.font,
            fontSize: session.fontSize,
            fontColor: session.fontColor,
            color: session.color,
            effects: session.effects,
          })

          await client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
            components: [
              {
                type: ComponentType.TextDisplay,
                content: `-# ${hyperlink(`https://discord.com/channels/${interaction.guild_id ?? '@me'}/${message.channel_id}/${message.id}`, t(l, 'commands.quote.original'))}`,
              },
              {
                type: ComponentType.MediaGallery,
                items: [
                  {
                    media: {
                      url: `attachment://quote.gif`,
                    },
                  },
                ],
              },
              {
                type: ComponentType.ActionRow,
                components: [
                  {
                    type: ComponentType.Button,
                    custom_id: 'font',
                    emoji: toComponentEmoji('MPlusRounded'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'color',
                    emoji: toComponentEmoji('Color'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.Button,
                    custom_id: 'layout',
                    emoji: toComponentEmoji('Layout'),
                    style: ButtonStyle.Secondary,
                  },
                  {
                    type: ComponentType.OverflowMenu,
                    groups: [
                      {
                        label: t(l, 'commands.quote.effects.title'),
                        components: [
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flip',
                            emoji: toComponentEmoji('Flip'),
                            label: t(l, 'commands.quote.effects.flip.name'),
                            description: t(l, 'commands.quote.effects.flip.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'flop',
                            emoji: toComponentEmoji('Flop'),
                            label: t(l, 'commands.quote.effects.flop.name'),
                            description: t(l, 'commands.quote.effects.flop.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'grayscale',
                            emoji: toComponentEmoji('Grayscale'),
                            label: t(l, 'commands.quote.effects.grayscale.name'),
                            description: t(l, 'commands.quote.effects.grayscale.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'blur',
                            emoji: toComponentEmoji('Blur'),
                            label: t(l, 'commands.quote.effects.blur.name'),
                            description: t(l, 'commands.quote.effects.blur.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'brightness',
                            emoji: toComponentEmoji('BrightnessBoost'),
                            label: t(l, 'commands.quote.effects.brightness.name'),
                            description: t(l, 'commands.quote.effects.brightness.description'),
                          },
                          {
                            type: ComponentType.MenuActionItem,
                            custom_id: 'pixelate',
                            emoji: toComponentEmoji('Pixelate'),
                            label: t(l, 'commands.quote.effects.pixelate.name'),
                            description: t(l, 'commands.quote.effects.pixelate.description'),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
            files: [
              {
                name: `quote.gif`,
                data: card,
              },
            ],
            flags: MessageFlags.IsComponentsV2,
          })
        }
      }
    })

    collector.once('end', () => {
      sessions.delete(interaction.token)

      void client.api.interactions.respond(interaction.application_id, interaction.id, interaction.token, {
        components: [
          {
            type: ComponentType.TextDisplay,
            content: `-# ${hyperlink(`https://discord.com/channels/${interaction.guild_id ?? '@me'}/${message.channel_id}/${message.id}`, t(l, 'commands.quote.original'))}`,
          },
          {
            type: ComponentType.MediaGallery,
            items: [
              {
                media: {
                  url: `attachment://quote.gif`,
                },
              },
            ],
          },
          {
            type: ComponentType.ActionRow,
            components: [
              {
                type: ComponentType.Button,
                custom_id: 'font',
                emoji: toComponentEmoji('MPlusRounded'),
                style: ButtonStyle.Secondary,
                disabled: true,
              },
              {
                type: ComponentType.Button,
                custom_id: 'color',
                emoji: toComponentEmoji('Color'),
                style: ButtonStyle.Secondary,
                disabled: true,
              },
              {
                type: ComponentType.Button,
                custom_id: 'layout',
                emoji: toComponentEmoji('Layout'),
                style: ButtonStyle.Secondary,
                disabled: true,
              },
              {
                type: ComponentType.OverflowMenu,
                groups: [
                  {
                    label: t(l, 'commands.quote.effects.title'),
                    components: [
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'flip',
                        emoji: toComponentEmoji('Flip'),
                        label: t(l, 'commands.quote.effects.flip.name'),
                        description: t(l, 'commands.quote.effects.flip.description'),
                        disabled: true,
                      },
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'flop',
                        emoji: toComponentEmoji('Flop'),
                        label: t(l, 'commands.quote.effects.flop.name'),
                        description: t(l, 'commands.quote.effects.flop.description'),
                        disabled: true,
                      },
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'grayscale',
                        emoji: toComponentEmoji('Grayscale'),
                        label: t(l, 'commands.quote.effects.grayscale.name'),
                        description: t(l, 'commands.quote.effects.grayscale.description'),
                        disabled: true,
                      },
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'blur',
                        emoji: toComponentEmoji('Blur'),
                        label: t(l, 'commands.quote.effects.blur.name'),
                        description: t(l, 'commands.quote.effects.blur.description'),
                        disabled: true,
                      },
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'brightness',
                        emoji: toComponentEmoji('BrightnessBoost'),
                        label: t(l, 'commands.quote.effects.brightness.name'),
                        description: t(l, 'commands.quote.effects.brightness.description'),
                        disabled: true,
                      },
                      {
                        type: ComponentType.MenuActionItem,
                        custom_id: 'pixelate',
                        emoji: toComponentEmoji('Pixelate'),
                        label: t(l, 'commands.quote.effects.pixelate.name'),
                        description: t(l, 'commands.quote.effects.pixelate.description'),
                        disabled: true,
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
        flags: MessageFlags.IsComponentsV2,
      })
    })
  },
})
