import sharp from 'sharp'

export async function applySpeechBubble(input: Buffer): Promise<Buffer> {
  const image = sharp(input, { page: 0, pages: 1 })

  const { width, height } = await image.metadata()

  if (!width || !height) throw new Error('Unable to determine the image dimensions')

  const bubbleHeight = Math.round(Math.min(height * 0.7, Math.max(1, height * 0.28)))
  const bodyY = bubbleHeight * 0.72
  const edgeY = bubbleHeight * 0.9
  const tailX = width * 0.58
  const tailHalfWidth = Math.max(width * 0.055, 8)
  const tailTipY = Math.min(height, bubbleHeight * 1.52)

  const bubble = Buffer.from(`
    <svg
      width="${width}"
      height="${height}"
      viewBox="0 0 ${width} ${height}"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path fill="#ffffff" d="
        M 0 0 H ${width} V ${bodyY}
        C ${width * 0.87} ${edgeY}, ${width * 0.73} ${edgeY}, ${tailX + tailHalfWidth} ${bodyY}
        C ${tailX + tailHalfWidth * 0.78} ${bubbleHeight}, ${tailX + tailHalfWidth * 0.55} ${tailTipY * 0.92}, ${tailX + tailHalfWidth * 1.45} ${tailTipY}
        C ${tailX + tailHalfWidth * 0.15} ${tailTipY * 0.94}, ${tailX - tailHalfWidth * 0.65} ${bubbleHeight}, ${tailX - tailHalfWidth} ${bodyY}
        C ${width * 0.31} ${edgeY}, ${width * 0.14} ${edgeY}, 0 ${bodyY}
        Z
      "/>
    </svg>
  `)

  const result = image.composite([{ input: bubble, left: 0, top: 0 }])

  return result.png().toBuffer()
}

export async function applyCaption(input: Buffer, caption: string): Promise<Buffer> {
  const image = sharp(input, { page: 0, pages: 1, limitInputPixels: false })

  const metadata = await image.metadata()

  const width = metadata.width ?? 800
  const height = metadata.height ?? 0

  if (!height) throw new Error('Unable to determine the image dimensions')

  const fontSize = Math.max(24, Math.round(width * 0.045))
  const horizontalPadding = Math.round(width * 0.04)
  const verticalPadding = Math.round(fontSize * 0.6)
  const lineHeight = Math.round(fontSize * 1.25)

  const maxTextWidth = width - horizontalPadding * 2

  const escapedCaption = caption
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

  const charsPerLine = Math.max(1, Math.floor(maxTextWidth / (fontSize * 0.55)))

  const words = escapedCaption.split(/\s+/)
  const lines: string[] = []

  let currentLine = ''

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word

    if (testLine.length <= charsPerLine) {
      currentLine = testLine
    } else {
      if (currentLine) lines.push(currentLine)
      currentLine = word
    }
  }

  if (currentLine) lines.push(currentLine)

  const captionHeight = lines.length * lineHeight + verticalPadding * 2

  const textStartY = verticalPadding + fontSize

  const text = lines
    .map(
      (line, index) => `
        <text
          x="${width / 2}"
          y="${textStartY + index * lineHeight}"
          text-anchor="middle"
          fill="#000"
          font-family="Arial, sans-serif"
          font-size="${fontSize}px"
          font-weight="bold"
        >
          ${line}
        </text>
      `,
    )
    .join('')

  const svg = Buffer.from(`
    <svg
      width="${width}"
      height="${captionHeight}"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        width="${width}"
        height="${captionHeight}"
        fill="#fff"
      />

      ${text}
    </svg>
  `)

  const captionedImage = image
    .extend({
      top: captionHeight,
      bottom: 0,
      left: 0,
      right: 0,
      background: '#fff',
    })
    .composite([
      {
        input: svg,
        left: 0,
        top: 0,
      },
    ])

  return captionedImage.png({ effort: 10 }).toBuffer()
}

export async function applyGrayscale(input: Buffer): Promise<Buffer> {
  return sharp(input, { page: 0, pages: 1 }).grayscale().png().toBuffer()
}

export async function applyBlur(input: Buffer, sigma = 5): Promise<Buffer> {
  return sharp(input, { page: 0, pages: 1 }).blur(sigma).png().toBuffer()
}

export async function applyFlip(input: Buffer): Promise<Buffer> {
  return sharp(input, { page: 0, pages: 1 }).flip().png().toBuffer()
}

export async function applyFlop(input: Buffer): Promise<Buffer> {
  return sharp(input, { page: 0, pages: 1 }).flop().png().toBuffer()
}

export async function applyPixelate(input: Buffer, scale = 16): Promise<Buffer> {
  const image = sharp(input, { page: 0, pages: 1, limitInputPixels: false })

  const metadata = await image.metadata()

  const width = metadata.width
  const height = metadata.height

  if (!width || !height) throw new Error('Unable to determine the image dimensions')

  scale = Number.isFinite(scale) ? Math.max(1, scale) : 1

  const pixelWidth = Math.max(1, Math.round(width / scale))
  const pixelHeight = Math.max(1, Math.round(height / scale))

  const pixelated = image
    .resize(pixelWidth, pixelHeight, { kernel: 'nearest', fit: 'fill' })
    .resize(width, height, { kernel: 'nearest', fit: 'fill' })

  return pixelated.png().toBuffer()
}

export async function applyDeepFry(input: Buffer): Promise<Buffer> {
  const compressed = await sharp(input, { page: 0, pages: 1 })
    .modulate({ saturation: 3 })
    .linear(1.8, -45)
    .sharpen({ sigma: 2 })
    .jpeg({ quality: 12, chromaSubsampling: '4:2:0' })
    .toBuffer()

  return sharp(compressed).png().toBuffer()
}

export async function applyFisheye(input: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input, { page: 0, pages: 1 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const { width, height, channels } = info
  const output = Buffer.alloc(data.length)
  const centerX = (width - 1) / 2
  const centerY = (height - 1) / 2
  const maxRadius = Math.hypot(centerX, centerY) || 1

  for (let y = 0; y < height; y++) {
    const dy = y - centerY

    for (let x = 0; x < width; x++) {
      const dx = x - centerX
      const radius = Math.min(Math.hypot(dx, dy) / maxRadius, 1)
      const angle = Math.atan2(dy, dx)
      const sourceRadius = radius * radius * maxRadius
      const sourceX = centerX + Math.cos(angle) * sourceRadius
      const sourceY = centerY + Math.sin(angle) * sourceRadius
      const mappedX = Math.max(0, Math.min(width - 1, sourceX))
      const mappedY = Math.max(0, Math.min(height - 1, sourceY))
      const x0 = Math.floor(mappedX)
      const y0 = Math.floor(mappedY)
      const x1 = Math.min(width - 1, x0 + 1)
      const y1 = Math.min(height - 1, y0 + 1)
      const xWeight = mappedX - x0
      const yWeight = mappedY - y0
      const topLeft = (y0 * width + x0) * channels
      const topRight = (y0 * width + x1) * channels
      const bottomLeft = (y1 * width + x0) * channels
      const bottomRight = (y1 * width + x1) * channels
      const destination = (y * width + x) * channels

      for (let channel = 0; channel < channels; channel++) {
        const top = data[topLeft + channel]! * (1 - xWeight) + data[topRight + channel]! * xWeight
        const bottom = data[bottomLeft + channel]! * (1 - xWeight) + data[bottomRight + channel]! * xWeight
        output[destination + channel] = Math.round(top * (1 - yWeight) + bottom * yWeight)
      }
    }
  }

  return sharp(output, { raw: { width, height, channels } }).png().toBuffer()
}

export async function applyInvert(input: Buffer): Promise<Buffer> {
  return sharp(input, { page: 0, pages: 1 }).negate().png().toBuffer()
}

export async function applyMagik(input: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input, { page: 0, pages: 1 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const { width, height, channels } = info
  const output = Buffer.alloc(data.length)
  const centerX = (width - 1) / 2
  const centerY = (height - 1) / 2
  const maxRadius = Math.hypot(centerX, centerY) || 1

  for (let y = 0; y < height; y++) {
    const dy = y - centerY

    for (let x = 0; x < width; x++) {
      const dx = x - centerX
      const radius = Math.min(Math.hypot(dx, dy) / maxRadius, 1)
      const angle = Math.atan2(dy, dx) + 3 * Math.PI * (1 - radius) ** 2
      const sourceRadius = (radius + Math.sin(radius * 20) * 0.08 * (1 - radius)) * maxRadius
      const sourceX = centerX + Math.cos(angle) * sourceRadius
      const sourceY = centerY + Math.sin(angle) * sourceRadius
      const mappedX = Math.max(0, Math.min(width - 1, sourceX))
      const mappedY = Math.max(0, Math.min(height - 1, sourceY))
      const x0 = Math.floor(mappedX)
      const y0 = Math.floor(mappedY)
      const x1 = Math.min(width - 1, x0 + 1)
      const y1 = Math.min(height - 1, y0 + 1)
      const xWeight = mappedX - x0
      const yWeight = mappedY - y0
      const topLeft = (y0 * width + x0) * channels
      const topRight = (y0 * width + x1) * channels
      const bottomLeft = (y1 * width + x0) * channels
      const bottomRight = (y1 * width + x1) * channels
      const destination = (y * width + x) * channels

      for (let channel = 0; channel < channels; channel++) {
        const top = data[topLeft + channel]! * (1 - xWeight) + data[topRight + channel]! * xWeight
        const bottom = data[bottomLeft + channel]! * (1 - xWeight) + data[bottomRight + channel]! * xWeight
        output[destination + channel] = Math.round(top * (1 - yWeight) + bottom * yWeight)
      }
    }
  }

  return sharp(output, { raw: { width, height, channels } }).png().toBuffer()
}

export async function applySwirl(input: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input, { page: 0, pages: 1 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const { width, height, channels } = info
  const output = Buffer.alloc(data.length)
  const centerX = (width - 1) / 2
  const centerY = (height - 1) / 2
  const maxRadius = Math.hypot(centerX, centerY) || 1

  for (let y = 0; y < height; y++) {
    const dy = y - centerY

    for (let x = 0; x < width; x++) {
      const dx = x - centerX
      const radius = Math.min(Math.hypot(dx, dy) / maxRadius, 1)
      const angle = Math.atan2(dy, dx) + 4 * Math.PI * (1 - radius) ** 2
      const sourceRadius = radius * maxRadius
      const sourceX = centerX + Math.cos(angle) * sourceRadius
      const sourceY = centerY + Math.sin(angle) * sourceRadius
      const mappedX = Math.max(0, Math.min(width - 1, sourceX))
      const mappedY = Math.max(0, Math.min(height - 1, sourceY))
      const x0 = Math.floor(mappedX)
      const y0 = Math.floor(mappedY)
      const x1 = Math.min(width - 1, x0 + 1)
      const y1 = Math.min(height - 1, y0 + 1)
      const xWeight = mappedX - x0
      const yWeight = mappedY - y0
      const topLeft = (y0 * width + x0) * channels
      const topRight = (y0 * width + x1) * channels
      const bottomLeft = (y1 * width + x0) * channels
      const bottomRight = (y1 * width + x1) * channels
      const destination = (y * width + x) * channels

      for (let channel = 0; channel < channels; channel++) {
        const top = data[topLeft + channel]! * (1 - xWeight) + data[topRight + channel]! * xWeight
        const bottom = data[bottomLeft + channel]! * (1 - xWeight) + data[bottomRight + channel]! * xWeight
        output[destination + channel] = Math.round(top * (1 - yWeight) + bottom * yWeight)
      }
    }
  }

  return sharp(output, { raw: { width, height, channels } }).png().toBuffer()
}
