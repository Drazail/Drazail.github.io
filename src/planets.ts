// One seed describes the geography, atmosphere and satellite system in both views.
const climates = [
  {
    name: 'Emerald archipelago',
    type: 'forest',
    air: 0x74ebff,
    horizon: 0xffda94,
    colors: [0x153f93, 0x226ccc, 0x47d3cd, 0xf9dd91, 0x87c959, 0x28996e, 0x1d6d61, 0xacc8a4],
  },
  {
    name: 'Obsidian calderas',
    type: 'lava',
    air: 0xff8648,
    horizon: 0xff5627,
    colors: [0xff411c, 0xffae37, 0xbc3b26, 0x832539, 0x542748, 0x35253c, 0x241e38, 0xac6a62],
  },
  {
    name: 'Crystal glaciers',
    type: 'ice',
    air: 0xa0fcff,
    horizon: 0x7cdedb,
    colors: [0x2550a2, 0x4e8ddb, 0x71d5fa, 0x94fff1, 0xcdf4ff, 0x7dbbe7, 0xd8edff, 0xffffff],
  },
  {
    name: 'Amber dunes',
    type: 'desert',
    air: 0xffda90,
    horizon: 0xffca78,
    colors: [0x8d3343, 0xc65437, 0xe67244, 0xf4a354, 0xffcc77, 0xffdf95, 0xe3945d, 0xb2534b],
  },
  {
    name: 'Violet spires',
    type: 'crystal',
    air: 0xf3a2ff,
    horizon: 0xfba7e1,
    colors: [0x392aa4, 0x684de0, 0x6bdde7, 0xffc0dc, 0xdd6dde, 0xa744b2, 0x742888, 0xffd7fe],
  },
  {
    name: 'Rust canyons',
    type: 'mesa',
    air: 0xff967a,
    horizon: 0xff9564,
    colors: [0x6d273e, 0x8f3840, 0xc75141, 0xe97a47, 0xffa459, 0xfbbf71, 0xa34840, 0x742947],
  },
]
type Climate = (typeof climates)[number]
type Context = CanvasRenderingContext2D
type Random = () => number
export const width = 288
export const height = 162

export function planet(seed: number) {
  const prefix = [
    'Iri',
    'Lun',
    'Mer',
    'Oph',
    'Sol',
    'Ves',
    'Eli',
    'Ner',
    'Call',
    'Kyr',
    'Tal',
    'Aur',
  ]
  const suffix = ['ara', 'is', 'ea', 'on', 'ora', 'ion', 'ys', 'une', 'os', 'en', 'a', 'ia']
  const name =
    prefix[Math.floor(seed / 6) % prefix.length] + suffix[Math.floor(seed / 72) % suffix.length]
  return { seed, name, climate: climates[seed % climates.length] }
}

export function nextPlanet(seed: number) {
  const step = 1 + Math.floor(Math.random() * (climates.length - 1))
  return Math.floor(Math.random() * 16000) * climates.length + ((seed + step) % climates.length)
}

function randomStream(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number) => Math.min(1, Math.max(0, v))
function mix(a: number, b: number, t: number) {
  const channel = (shift: number) =>
    Math.round(lerp((a >> shift) & 255, (b >> shift) & 255, clamp(t)))
  return (channel(16) << 16) | (channel(8) << 8) | channel(0)
}
function hex(color: number) {
  return '#' + color.toString(16).padStart(6, '0')
}

// Interpolate a seeded lattice, then combine octaves for shorelines and relief.
function terrain(random: Random) {
  const field = Float32Array.from({ length: 65536 }, random)
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y)
    const index = (i + j * 257) & 65535
    const smooth = (v: number) => v * v * (3 - 2 * v)
    const k = smooth(x - i)
    return lerp(
      lerp(field[index], field[(index + 1) & 65535], k),
      lerp(field[(index + 257) & 65535], field[(index + 258) & 65535], k),
      smooth(y - j),
    )
  }
  return (x: number, y: number) =>
    noise(x, y) * 0.52 +
    noise(x * 2.1, y * 2.1) * 0.26 +
    noise(x * 4.3, y * 4.3) * 0.14 +
    noise(x * 9, y * 9) * 0.08
}

function stars(ctx: Context, random: Random, count: number, limit = height) {
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * width),
      y = Math.floor(random() * limit)
    ctx.fillStyle = ['#6a69a7', '#a7abff', '#fff2d1', '#98e8ff'][i % 4]
    ctx.globalAlpha = 0.24 + random() * 0.74
    if (i % 31 === 0) {
      ctx.fillRect(x - 2, y, 5, 1)
      ctx.fillRect(x, y - 2, 1, 5)
      ctx.fillStyle = '#fffef0'
    }
    ctx.fillRect(x, y, 1, 1)
  }
  ctx.globalAlpha = 1
}

function moon(ctx: Context, x: number, y: number, r: number, tint: number) {
  for (let j = -r; j <= r; j++) {
    const dx = Math.floor(Math.sqrt(r * r - j * j))
    ctx.fillStyle = hex(mix(0xfffbe1, tint, (j / r + 1) * 0.34))
    ctx.fillRect(x - dx, y + j, dx * 2 + 1, 1)
  }
}

function orbit(ctx: Context, world: ReturnType<typeof planet>, random: Random) {
  const { climate: c, seed } = world
  const relief = terrain(random)
  const r = 57 + Math.floor(random() * 8)
  const tilt = (random() - 0.5) * 0.86
  const sin = Math.sin(tilt),
    cos = Math.cos(tilt)
  const ringed = seed % 5 >= 2
  const scale = 2.5 + random() * 2.3
  const image = ctx.createImageData(width, height)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const dx = (x - width / 2) / r,
        dy = (y - height / 2) / r
      const u = dx * cos + dy * sin,
        v = dy * cos - dx * sin
      const dist = Math.sqrt(dx * dx + dy * dy)
      let color = mix(0x080924, c.air, Math.max(0, 0.26 - (dist - 1) * 1.25) ** 2 * 4)
      if (dist <= 1) {
        const z = Math.sqrt(1 - dist * dist)
        const lat = Math.asin(v)
        const lon = Math.atan2(u, z)
        const h = relief(lon * scale + 64, lat * scale + 17)
        const rough = relief(44 + lon * 12, lat * 15)
        const frost = Math.abs(v) + 0.24 * (rough - 0.5)
        const level = Math.min(7, Math.max(0, Math.floor((h - 0.49) * 14 + 3.6)))
        let rock = c.colors[level]
        if (c.type === 'lava' && level === 0) rock = 0xffce48
        if ((c.type === 'forest' || c.type === 'ice') && (frost > 0.86 || h > 0.75)) rock = 0xe2faff
        const cloud = relief(100 + lon * 2.6, 65 + lat * 8 + Math.sin(lon * 4 + v) * 0.65)
        if (cloud > (c.type === 'lava' || c.type === 'desert' ? 0.71 : 0.62))
          rock = mix(rock, 0xfffdf8, cloud > 0.7 ? 0.93 : 0.62)
        const light = clamp(-0.57 * dx - 0.48 * dy + 0.62 * z)
        const band = Math.floor(light * 6 + ((x + y) % 2) * 0.35) / 6
        color = mix(0x13102f, rock, 0.12 + 0.88 * band)
        if (c.type === 'lava' && level < 2) color = mix(color, rock, 0.83)
        if (dist > 0.9) color = mix(color, c.air, ((dist - 0.9) * 10) ** 3 * (0.28 + 0.72 * light))
      }
      if (ringed && (dist > 1 || v > 0)) {
        const radius = Math.hypot(u, v * 4.7)
        const line = Math.floor(radius * 55)
        if (radius > 1.32 && radius < 1.98 && line !== 86 && line !== 87 && line !== 101) {
          const tint = mix(c.air, 0xffdbc4, 0.48 + Math.sin(line * 2) * 0.25)
          const strength = line < 78 || line > 104 ? 0.38 : 0.84
          // The planet can only cast a shadow on the far side of the rings.
          const shadow = v < 0 && u > 0 ? clamp((1.34 - u) * 5) : 0
          color = mix(
            color,
            tint,
            strength * (0.87 + 0.13 * Math.sin(line * 13)) * (1 - 0.68 * shadow),
          )
        }
      }
      const i = (y * width + x) * 4
      image.data[i] = color >> 16
      image.data[i + 1] = (color >> 8) & 255
      image.data[i + 2] = color & 255
      image.data[i + 3] = 255
    }
  ctx.putImageData(image, 0, 0)
  // Confine the star field to deep space, away from the disc and rings.
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.ellipse(width / 2, height / 2, ringed ? r * 2 : r + 4, r + 4, tilt, 0, Math.PI * 2)
  ctx.clip('evenodd')
  stars(ctx, random, 255)
  ctx.restore()
  moon(ctx, 32 + Math.floor(random() * 37), 23 + Math.floor(random() * 19), 5 + (seed % 4), c.air)
  if (seed % 3 !== 1) moon(ctx, 248, 132, 3, c.horizon)
}

function surface(ctx: Context, c: Climate, random: Random) {
  const noise = terrain(random)
  const sunX = 50 + Math.floor(random() * 189),
    sunY = 39 + Math.floor(random() * 20)
  const water = ['forest', 'ice', 'crystal', 'lava'].includes(c.type)
  const night = 0x130f30
  const sky = mix(night, c.air, 0.24)
  for (let y = 0; y < height; y++) {
    ctx.fillStyle = hex(mix(sky, c.horizon, Math.floor(y / 4) / 24))
    ctx.fillRect(0, y, width, 1)
  }
  stars(ctx, random, 110, 58)
  moon(ctx, sunX, sunY, 16 + Math.floor(random() * 13), c.horizon)
  moon(ctx, sunX < 144 ? 231 : 45, 28, 6, c.air)
  for (let i = 0; i < 37; i++) {
    ctx.fillStyle = hex(mix(c.horizon, 0xfffadd, random() * 0.45))
    ctx.fillRect(
      Math.floor(random() * width),
      35 + Math.floor(random() * 43),
      4 + Math.floor(random() * 45),
      1 + Math.floor(random() * 2),
    )
  }

  const ridge = (x: number, layer: number) => {
    const a = noise(x / 54, layer * 11.2)
    const b = noise(x / 16, layer * 4.8 + 15)
    let lift = a * 50 + b * 14
    if (c.type === 'desert')
      lift = 24 + Math.sin(x / 40 + layer * 3) * 15 + noise(x / 100, layer) * 19
    if (c.type === 'mesa') lift = Math.floor(a * 4) * 14 + b * 5
    if (c.type === 'crystal') lift = a * 19 + Math.max(0, b - 0.43) * 144
    if (c.type === 'ice') lift = a * 39 + b * 41
    if (c.type === 'lava' && layer === 2)
      lift = b * 12 + a * 20 + Math.max(0, 61 - Math.max(7, Math.abs(x - (width - sunX))) * 0.92)
    return Math.round(93 + layer * 12 - lift)
  }
  for (let layer = 0; layer < 4; layer++) {
    const base = mix(c.colors[5], night, 0.14 + layer * 0.21)
    const shade = mix(base, c.horizon, 0.57 - layer * 0.18)
    const lit = mix(shade, c.colors[3], 0.4)
    for (let x = 0; x < width; x++) {
      const y = ridge(x, layer)
      const slope = ridge(x - 3, layer) - y
      const sunny = slope * Math.sign(sunX - x) < 0
      ctx.fillStyle = hex(shade)
      ctx.fillRect(x, y, 1, height - y)
      ctx.fillStyle = hex(sunny ? lit : mix(shade, night, 0.12))
      ctx.fillRect(x, y, 1, Math.floor(2 + Math.abs(slope) * 2 + random() * 4))
      if (c.type === 'ice' && y < 57 + layer * 12) {
        ctx.fillStyle = hex(mix(0xffffff, c.air, 0.22))
        ctx.fillRect(x, y, 1, Math.floor(2 + random() * 6))
      }
      if (c.type === 'forest' && layer > 1 && random() < 0.27)
        pine(ctx, x, y, 3 + Math.floor(random() * 8), shade)
      if (c.type === 'lava' && layer === 2 && Math.abs(x - (width - sunX)) < 7) {
        ctx.fillStyle = '#ffbc64'
        ctx.fillRect(x, y, 1, 3)
      }
    }
  }

  if (water) {
    const line = 111
    const reflection = ctx.getImageData(0, line - 52, width, 52)
    for (let y = line; y < height; y++) {
      const shift = Math.floor((random() - 0.5) * 9)
      ctx.putImageData(reflection, shift, y - (51 - (y - line)), 0, 51 - (y - line), width, 1)
      ctx.fillStyle = hex(c.type === 'lava' ? 0xff501a : c.colors[0]) + '99'
      ctx.fillRect(0, y, width, 1)
      ctx.fillStyle = hex(mix(c.horizon, 0xffefc5, 0.5))
      ctx.fillRect(sunX + Math.floor((random() - 0.5) * 27) - 10, y, Math.floor(random() * 21), 1)
    }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = hex(i % 2 ? c.colors[2] : night) + '88'
      ctx.fillRect(
        Math.floor(random() * width),
        line + Math.floor(random() * 51),
        2 + Math.floor(random() * 15),
        1,
      )
    }
  }
  for (let x = 0; x < width; x++) {
    const edge = Math.abs(x - 144) / 144
    const y = Math.floor(171 - 42 * edge ** 3 - noise(x / 29, 6) * 16)
    ctx.fillStyle = hex(night)
    ctx.fillRect(x, y, 1, height - y)
    if (c.type === 'forest' && edge > 0.63 && random() < 0.16)
      pine(ctx, x, y, 8 + Math.floor(random() * edge ** 2 * 42), night)
    if (c.type === 'crystal' && random() < 0.18) {
      ctx.fillStyle = hex(c.air)
      ctx.fillRect(x, y - 2, 2, 2)
    }
  }
}

function pine(ctx: Context, x: number, y: number, h: number, color: number) {
  ctx.fillStyle = hex(color)
  for (let i = 0; i < h; i++) {
    const w = Math.floor(i * 0.22 * (0.6 + (i % 5) * 0.1))
    ctx.fillRect(x - w, y - h + i, 2 * w + 1, 1)
  }
}

export function renderPlanet(
  canvas: HTMLCanvasElement,
  world: ReturnType<typeof planet>,
  view: 'Orbit' | 'Surface',
) {
  // The reflection pass reads pixels back. Keep the same rasterizer across redraws.
  const ctx = canvas.getContext('2d', {willReadFrequently: true})!
  const random = randomStream(world.seed)
  if (view === 'Orbit') orbit(ctx, world, random)
  else surface(ctx, world.climate, random)
}
