// Sixteen-pixel sprites, drawn at whole-number scales wherever possible.
const sprites = {
  folio: `
...kkkkkkkkkkk..
..kvvvvvvvvvvlk.
.kvlklllllllllk.
.kvlklwwwwwwwlk.
.kvlklwwwwwwllk.
.kvlklwwllllllk.
.kvlklwwwwwlllk.
.kvlklwwwwllllk.
.kvlklwwllllllk.
.kvlklwwllllllk.
.kvlklllllllllk.
.kllkkkkkkkkkkk.
.kkwwwwwwkyyksk.
.kssssssskyyksk.
..kkkkkkkykykk..
.........k.k....`,
  nova: `
...kkk....kkk...
..kwwwk..kwwwk..
..kwpwk..kwpwk..
..kwpwk..kwpwk..
..kwpwkkkkwpwk..
..kwwwwwwwwwwk..
.kwwwwwwwwwwwwk.
.kwwwkwwwwkwwwk.
.kwwwkwwwwkwwwk.
.kwppwwppwwppwk.
..kswwwkkwwwsk..
...kkwwwwwwkk...
...kwkppppkwk...
..kwwwwsswwwwk..
..ksskkkkkkssk..
...kk......kk...`,
  pip: `
................
..kk........kk..
..kfk......kfk..
..kypkkkkkkpyk..
..kyyfyffyfyyk..
.kyyyyyyyyyyyyk.
.kyykkyyyykkyyk.
.kyykkyyyykkyyk.
.kfyppwwwwppyfk.
..kfwwrkkrwwfk..
...kkywwwwykk..k
...kffccccffk.kf
...kyyywwyyykkfy
...kykywwykykffk
...kwwkkkkwwkkk.
....kk....kk....`,
  orbit: `
....kk....kk....
...kggk..kggk...
....ktkkkktk....
.....kggggk.....
...kkggggggkk...
..kgwwggggwwgk..
.kgwkkwggwkkwgk.
.kgwkkwggwkkwgk.
.ktgwwggggwwgtk.
..ktggkkkkggtk..
...kkggggggkk...
..kgktggggtkgk..
..ktkgtyytgktk..
...kkggkkggkk...
....kttkkttk....
.....kk..kk.....`,
  echo: `
................
.....kkkkkk.....
....kwwwwwwk....
...kwwcccccck...
..kwccccccccck..
..kwckkcckkcck..
..kcckkcckkcck..
..kcckkcckkcck..
.kccvccccccvcck.
.kwccckkkkcccwk.
.kaccccccccccak.
..kaccccccccak..
..kcccccccccck..
..kacakcckacak..
..kak.kaak.kak..
...k...kk...k...`,
  bolt: `
.......kk.......
......kyyk......
.......kk.......
...kkkkkkkkkk...
..kwssssssssbk..
..kskkkkkkkkbk..
.kvskcckkccksvk.
.kvskcckkccksvk.
.kvskkkkkkkksvk.
..kbssssssssbk..
...kkbbbbbbkk...
.kkkvvvvvvvvkkk.
.kskvlyffylvksk.
.kbkllllllllkbk.
..kkbbkkkkbbkk..
...kkk....kkk...`,
  hash: `
..kkkkkkkkkkkk..
.kcckwwwwwwkack.
.kcckwsbbbwkaak.
.kcckwsbbbwkaak.
.kccksssssskaak.
.kcckkkkkkkkaak.
.kccaaaaaaaaaak.
.kckkkkkkkkkkak.
.kckttwttwttkak.
.kcktwwwwwwtkak.
.kckttwttwttkak.
.kcktwwwwwwtkak.
.kckttwttwttkak.
.kakttttttttkak.
.kkkkkkkkkkkkkk.
................`,
  nativeHash: `
....kkkkkkkk....
..kkwvvvvvvvkk..
..kwvvkkkkvvlk..
..kvkkkkkkkkbk..
..kvkllllllkbk..
..kvklwllwlkbk..
..kvkwwwwwwkbk..
..kvklwllwlkbk..
..kvkwwwwwwkbk..
..kvklwllwlkbk..
..kvkllllllkbk..
..kvkkkkkkkkbk..
..kvvvvvvvvvlk..
..kvllyyyylllk..
..kkllllllllkk..
....kkkkkkkk....`,
  lightbound: `
................
.....kkk........
....kbkbk.......
.......kbk......
..kkkkkkkkkkkk..
.kwwwwwwwwwwwwk.
.kwssbssssssssk.
kwsssksssssspssk
kwsskkksllspssgk
kwssskssssssggsk
kwssssbbbbssssbk
ksssbkkkkkkbssbk
kssbk......kbssk
.kbk........kbk.
..k..........k..
................`,
  about: `
..kkkkkkkkkkkk..
.kwwwwwwwwwwwwk.
.kwssssssssssbk.
.kwskkkkkkkksbk.
.kwskwcccccksbk.
.kwskccccaaksbk.
.kwskccaaaaksbk.
.kwskaaaaalksbk.
.kwskkkkkkkksbk.
.kwsssssssggsbk.
.kbbbbbbbbbbbbk.
..kkkksssskkkk..
.kwwwwwwwwwwwwk.
.kwsssssssbbbsk.
.kbbbbbbbbbbbbk.
..kkkkkkkkkkkk..`,
  notebook: `
...kkkkkkkkkkk..
..kfyyyyyyyyyok.
..kfrrrrrrrrook.
.kkkrroyyyyrrok.
.kwsrrowwwwrrok.
.kkkrrowsswrrok.
..kfrroyyyyrrok.
.kkkrrrrrrrrrok.
.kwsrrrrrrrrook.
.kkkrrrrrrrrook.
..kfrrrrrrrrook.
..kfooooooooook.
..kswwwwwwwwwsk.
..kssssssppsssk.
..kkkkkkkppkkk..
.........p......`,
  workshop: `
................
......kkkk......
....kkcccckk..yy
...kkccwwcckky.y
...kcccccaaaky.y
..kccaaaaavvkyy.
..kcaaaavvllyf..
..kaavvvllyyfk..
.ykvvvllwwflbk..
yykvllwwflllbk..
y.klwwffllbbk...
ywwyffllbbblk...
ff..kkbbbkkk....
......kkk.......
................
................`,
  gallery: `
................
................
kkkkkkkkkkkkkkkk
kwwwwwwwwwwwwwsk
kwkkkkkkkkkkkkbk
kwkaaaaaayyackbk
kwkaaccaayyyckbk
kwkccggcccycckbk
kwkcggggccccckbk
kwkggggggccttkbk
kwkgggggtttttkbk
kwkgggtttttttkbk
kwkkkkkkkkkkkkbk
ksssssssssssssbk
kkkkkkkkkkkkkkkk
................`,
  library: `
................
...kkkkkkkkkkkk.
..kppppppppppok.
.krrrrrrrrrrok..
.kpwwwwwwwwsk...
.kppppppppppk...
..kkkkkkkkkkkkk.
..ktggggggggggk.
..kttwwwwwwwwbk.
..ktttttttttttk.
.kkkkkkkkkkkkk..
.kvvvvvvvvvvbk..
.kllwwwwwwwwsk..
.klllllllllllk..
.kkkkkkkkkkkkk..
................`,
  settings: `
......wwww......
......wssb......
..ws..wssb..ws..
.wssswssssssbss.
..sssssbbssssb..
...ssbbkkbbss...
wwwssbkkkkbsswww
wsssbk....kbsssb
wsssbk....kbsssb
bbbssbk..kbssbbb
...sssbwwbsss...
..wssssssssssb..
.wsssbssssbbssb.
..sb..wssb..bb..
......wssb......
......bbbb......`,
  star: `
.......yy.......
.......yy.......
......ywwf......
......ywwf......
.....yywyyf.....
yyyyyyyyyyyyyfff
.ywwyyyyyyyyyff.
..yyykyyykyyff..
...yykyyykyff...
....yyyyyyff....
...fyyyyyyyf....
...yyyyffyyff...
..yyyff..ffyf...
..yff......fff..
..f..........f..
................`,
  mute: `
................
......ww........
.....wsb........
....wssb........
...wsssb..pp..pp
wwwsswsb..pp..pp
wssbswsb....pp..
wssbswsb....pp..
wssbswsb..pp..pp
bbbsswsb..pp..pp
...bsssb........
....bssb........
.....bsb........
......bb........`,
  sound: `
................
......ww....yy..
.....wsb.....yy.
....wssb......y.
...wsssb..yy..yy
wwwsswsb...y...y
wssbswsb...yy..y
wssbswsb...yy..y
wssbswsb...y...y
bbbsswsb..yy..yy
...bsssb......y.
....bssb.....yy.
.....bsb....yy..
......bb........`,
}
const palette: Record<string, string> = {
  k: '#121127',
  w: '#fff8fa',
  s: '#c5c0de',
  b: '#797396',
  c: '#6fe3ff',
  a: '#559cec',
  l: '#7759c9',
  v: '#c2a0ff',
  g: '#9dea99',
  t: '#43ad92',
  o: '#a75937',
  y: '#ffe483',
  f: '#ffb447',
  r: '#ff9257',
  p: '#f66888',
}

function sprite(rows: string) {
  const paths: Record<string, string> = {}
  rows
    .trim()
    .split('\n')
    .forEach((line, y) => {
      Array.from(line.replaceAll(' ', '')).forEach((color, x) => {
        if (color !== '.') paths[color] = (paths[color] || '') + 'M' + x + ' ' + y + 'h1v1h-1z'
      })
    })
  return Object.entries(paths).map(([key, d]) => <path key={key} fill={palette[key]} d={d} />)
}

const art = Object.fromEntries(Object.entries(sprites).map(([key, rows]) => [key, sprite(rows)]))

export function paintSprite(ctx: CanvasRenderingContext2D, name: keyof typeof sprites) {
  sprites[name]
    .trim()
    .split('\n')
    .forEach((line, y) => {
      Array.from(line).forEach((pixel, x) => {
        if (palette[pixel]) {
          ctx.fillStyle = palette[pixel]
          ctx.fillRect(x, y, 1, 1)
        }
      })
    })
}

export function Icon({
  name,
  size = 24,
}: {
  name: keyof typeof sprites | 'github'
  size?: number
}) {
  if (name === 'github')
    return (
      <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 .7a11.5 11.5 0 0 0-3.64 22.4c.58.1.78-.25.78-.55v-2.16c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.95.1-.75.4-1.25.73-1.54-2.55-.3-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11.2 11.2 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.64 1.58.24 2.75.12 3.04.74.8 1.18 1.83 1.18 3.09 0 4.43-2.69 5.39-5.26 5.68.42.36.78 1.06.78 2.14v3.18c0 .3.21.66.8.55A11.5 11.5 0 0 0 12 .7z" />
      </svg>
    )
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges">
      {art[name]}
    </svg>
  )
}
