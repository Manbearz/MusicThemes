import { readFileSync, writeFileSync } from 'node:fs'

const catalogSrc = readFileSync(new URL('../src/data/catalog.ts', import.meta.url), 'utf8')
const existingIds = new Set([...catalogSrc.matchAll(/youtubeId: '([^']+)'/g)].map((m) => m[1]))

function isOfficial(author = '', title = '') {
  if (/karaoke|cover|8-bit|remix|hour |fan.?made|instrumental/i.test(title)) return false
  if (/Geek Music|TV Theme|Theme Band|Miura Jam|Studio Yuraki|8-Bit|Video Game Players|Vmak |Will Stetson/i.test(author)) {
    return false
  }
  return (
    / - Topic$/.test(author) ||
    /VEVO/i.test(author) ||
    /WaterTower|MarvelMusic|DisneyMusic|Atlantic Records|Xbox|PlayStation|Square Enix|Aniplex|Toho|Riot Games Music|League of Legends|Cartoon Network|HBO|Netflix|LiSA Official|Christopher Tin|Aimer|Official髭男dism|Official HIGE DANdism|YOASOBI|KING RECORDS|King Records|Crunchyroll|King Gnu|Radical Dreamland|Lena Raine/i.test(
      author,
    )
  )
}

const candidates = [
  { id: 'p5-mask', category: 'game', title: 'Persona 5', themeName: 'Beneath the Mask', year: 2016, aliases: ['beneath the mask'], youtubeId: 'woz5qvDdMRM', start: 8 },
  { id: 'celeste-resurrections', category: 'game', title: 'Celeste', themeName: 'Resurrections', year: 2018, aliases: ['resurrections celeste'], youtubeId: '1rwAvUvvQzQ', start: 0.5 },
  { id: 'ds-zankyo-skip', category: 'anime', title: 'Demon Slayer: Kimetsu no Yaiba', themeName: 'Zankyou Sanka', year: 2021, aliases: ['zankyosanka', 'zankyou sanka'], youtubeId: 'tLQLa6lM3Us', start: 8 },
  { id: 'tokyo-rev-cry', category: 'anime', title: 'Tokyo Revengers', themeName: 'Cry Baby', year: 2021, aliases: ['tokyo revengers', 'cry baby'], youtubeId: 'O1bhZgkC4Gw', start: 8 },
  { id: 'frozen-summer', category: 'movie', title: 'Frozen', themeName: 'In Summer', year: 2013, aliases: ['in summer olaf'], youtubeId: '9tcaM06eGrY', start: 8 },
  { id: 'zootopia-try', category: 'movie', title: 'Zootopia', themeName: 'Try Everything', year: 2016, aliases: ['zootopia', 'try everything'], youtubeId: 'c6rP-YP4c5I', start: 8 },
  { id: 'ranking-boy', category: 'anime', title: 'Ranking of Kings', themeName: 'BOY', year: 2021, aliases: ['ousama ranking', 'ranking of kings'], youtubeId: 'n0QNaym0jDI', start: 8 },
  { id: 'flcl-ride', category: 'anime', title: 'FLCL', themeName: 'Ride on Shooting Star', year: 2000, aliases: ['fooly cooly', 'flcl'], youtubeId: 'K4_Qzx-E2LQ', start: 8 },
  { id: 'soul-eater-res', category: 'anime', title: 'Soul Eater', themeName: 'Resonance', year: 2008, aliases: ['soul eater'], youtubeId: 'zzJ8U8OtEsE', start: 8 },
  { id: 'tangled-mother', category: 'movie', title: 'Tangled', themeName: 'Mother Knows Best (Reprise)', year: 2010, aliases: ['mother knows best'], youtubeId: '1qhEceQE5sQ', start: 0.5 },
  { id: 'moana2-lost', category: 'movie', title: 'Moana 2', themeName: 'Get Lost', year: 2024, aliases: ['get lost moana'], youtubeId: 'Pk6ijWVFOtk', start: 8 },
  { id: 'turning-red', category: 'movie', title: 'Turning Red', themeName: 'Nobody Like U', year: 2022, aliases: ['turning red', 'nobody like u', '4town'], youtubeId: 'mLsUEJPXubc', start: 8 },
  { id: 'turning-red-film', category: 'movie', title: 'Turning Red', themeName: 'Nobody Like U (film)', year: 2022, aliases: ['nobody like u film'], youtubeId: 'DQQRjFzB8gY', start: 8 },
  { id: 'frozen-open-door-skip', category: 'movie', title: 'Frozen', themeName: 'Love Is an Open Door', year: 2013, aliases: ['love is an open door'], youtubeId: 'kQDw88hEr2c', start: 8 },
  { id: 'frozen2-woods', category: 'movie', title: 'Frozen II', themeName: 'Lost in the Woods', year: 2019, aliases: ['lost in the woods'], youtubeId: 'qiGcfay5jNY', start: 8 },
  { id: 'moana-where', category: 'movie', title: 'Moana', themeName: 'Where You Are', year: 2016, aliases: ['where you are'], youtubeId: 'RTWhvp_OD6s', start: 8 },
  { id: 'aladdin-friend', category: 'movie', title: 'Aladdin (2019)', themeName: 'Friend Like Me', year: 2019, aliases: ['friend like me'], youtubeId: '1at7kKzBYxI', start: 8 },
  { id: 'su-movie-friends', category: 'movie', title: 'Steven Universe: The Movie', themeName: 'Other Friends', year: 2019, aliases: ['steven universe movie', 'other friends'], youtubeId: '7v_KfioWSf4', start: 8 },
  { id: 'arcane-line', category: 'tv', title: 'Arcane', themeName: 'The Line', year: 2024, aliases: ['the line arcane'], youtubeId: 'E2Rj2gQAyPA', start: 8 },
  { id: 'arcane-hellfire', category: 'tv', title: 'Arcane', themeName: 'Hellfire', year: 2024, aliases: ['hellfire arcane'], youtubeId: 'ksFovPa5kaQ', start: 8 },
  { id: 'arcane-ennemie', category: 'tv', title: 'Arcane', themeName: 'Ma Meilleure Ennemie', year: 2024, aliases: ['ma meilleure ennemie'], youtubeId: 'j-RpvIuazmc', start: 8 },
  { id: 'su-over', category: 'tv', title: 'Steven Universe', themeName: "It's Over, Isn't It?", year: 2016, aliases: ['its over isnt it'], youtubeId: 'Ussqi3nagrQ', start: 8 },
  { id: 'su-thought', category: 'tv', title: 'Steven Universe', themeName: 'Here Comes a Thought', year: 2016, aliases: ['here comes a thought'], youtubeId: 'dHg50mdODFM', start: 8 },
  { id: 'ut-snowdin', category: 'game', title: 'Undertale', themeName: 'Snowdin Town', year: 2015, aliases: ['snowdin town'], youtubeId: 'vYyLL9QstbI', start: 0.5 },
  { id: 'ut-spider', category: 'game', title: 'Undertale', themeName: 'Spider Dance', year: 2015, aliases: ['spider dance'], youtubeId: 'NH-GAwLAO30', start: 0.5 },
  { id: 'ut-dummy', category: 'game', title: 'Undertale', themeName: 'Dummy!', year: 2015, aliases: ['dummy undertale'], youtubeId: '94JDIBZhSBM', start: 0.5 },
  { id: 'tangled-begin', category: 'movie', title: 'Tangled', themeName: 'When Will My Life Begin?', year: 2010, aliases: ['tangled', 'when will my life begin'], youtubeId: 'kRXmAIHYQR4', start: 8 },
  { id: 'tangled-light', category: 'movie', title: 'Tangled', themeName: 'I See the Light', year: 2010, aliases: ['i see the light'], youtubeId: 'ILRs2r6lcHY', start: 8 },
  { id: 'mulan-man', category: 'movie', title: 'Mulan', themeName: "I'll Make a Man Out of You", year: 1998, aliases: ['ill make a man out of you'], youtubeId: 'elBKil5zE2g', start: 8 },
  { id: 'wednesday-dead', category: 'tv', title: 'Wednesday', themeName: 'The Dead Dance', year: 2025, aliases: ['dead dance', 'lady gaga wednesday'], youtubeId: 'xGaZBfJOyAc', start: 8 },
  { id: 'beauty-guest', category: 'movie', title: 'Beauty and the Beast', themeName: 'Be Our Guest', year: 1991, aliases: ['be our guest'], youtubeId: 'Ad4zqwv8WIc', start: 8 },
  { id: 'encanto-what-else', category: 'movie', title: 'Encanto', themeName: 'What Else Can I Do?', year: 2021, aliases: ['what else can i do'], youtubeId: 'bBeZSuHI4Qc', start: 8 },
  { id: 'encanto-miracle', category: 'movie', title: 'Encanto', themeName: 'Waiting On A Miracle', year: 2021, aliases: ['waiting on a miracle'], youtubeId: 'kFnJV62_u8Y', start: 8 },
  { id: 'encanto-oruguitas', category: 'movie', title: 'Encanto', themeName: 'Dos Oruguitas', year: 2021, aliases: ['dos oruguitas'], youtubeId: '0Wuv3QEGItE', start: 8 },
  { id: 'coco-poco', category: 'movie', title: 'Coco', themeName: 'Un Poco Loco', year: 2017, aliases: ['un poco loco'], youtubeId: 'yg8116aeD7E', start: 8 },
  { id: 'coco-ernesto', category: 'movie', title: 'Coco', themeName: 'Remember Me (Ernesto de la Cruz)', year: 2017, aliases: ['remember me ernesto'], youtubeId: 'YexJzu9aSZ0', start: 8 },
  { id: 'moana-way', category: 'movie', title: 'Moana', themeName: 'We Know The Way', year: 2016, aliases: ['we know the way'], youtubeId: 'ubZrAmRxy_M', start: 8 },
  { id: 'moana-shiny', category: 'movie', title: 'Moana', themeName: 'Shiny', year: 2016, aliases: ['shiny moana'], youtubeId: '93lrosBEW-Q', start: 8 },
  { id: 'aladdin-speechless', category: 'movie', title: 'Aladdin (2019)', themeName: 'Speechless', year: 2019, aliases: ['speechless aladdin'], youtubeId: 'mw5VIEIvuMI', start: 8 },
  { id: 'frozen2-show', category: 'movie', title: 'Frozen II', themeName: 'Show Yourself', year: 2019, aliases: ['show yourself'], youtubeId: 'md7dK5-qvHc', start: 8 },
  { id: 'mermaid-part', category: 'movie', title: 'The Little Mermaid', themeName: 'Part of Your World', year: 1989, aliases: ['part of your world'], youtubeId: 'SXKlJuO07eM', start: 8 },
  { id: 'mermaid-2023', category: 'movie', title: 'The Little Mermaid (2023)', themeName: 'Part of Your World', year: 2023, aliases: ['little mermaid 2023', 'halle ariel'], youtubeId: 'cu-RcFv50Sc', start: 8 },
  { id: 'mugen-homura', category: 'movie', title: 'Demon Slayer: Kimetsu no Yaiba the Movie: Mugen Train', themeName: 'Homura', year: 2020, aliases: ['mugen train', 'homura lisa', 'demon slayer movie'], youtubeId: '4DxL6IKmXx4', start: 8 },

  // TV extras
  { id: 'got-night-king', category: 'tv', title: 'Game of Thrones', themeName: 'The Night King', year: 2019, aliases: ['night king'], youtubeId: 'k1frgt0D_f4', start: 0.5 },
  { id: 'westworld-hsb', category: 'tv', title: 'Westworld', themeName: 'Heart-Shaped Box', year: 2018, aliases: ['heart shaped box westworld'], youtubeId: 'LDS8SeO6hyg', start: 0.5 },
  { id: 'arcane-goodbye', category: 'tv', title: 'Arcane', themeName: 'Goodbye', year: 2021, aliases: ['arcane goodbye'], youtubeId: 'omgSWqwVTjY', start: 8 },
  { id: 'arcane-could', category: 'tv', title: 'Arcane', themeName: 'What Could Have Been', year: 2021, aliases: ['what could have been'], youtubeId: 'liPu1_aPH5k', start: 8 },
  { id: 'arcane-playground', category: 'tv', title: 'Arcane', themeName: 'Playground', year: 2021, aliases: ['playground arcane'], youtubeId: '3jfI-z__GY0', start: 8 },
  { id: 'arcane-guns', category: 'tv', title: 'Arcane', themeName: 'Guns for Hire', year: 2021, aliases: ['guns for hire'], youtubeId: 'pKNEx-9OqRM', start: 8 },
  { id: 'arcane-love', category: 'tv', title: 'Arcane', themeName: 'Our Love', year: 2021, aliases: ['our love arcane'], youtubeId: '2Yr3sKPi8mM', start: 8 },
  { id: 'su-stronger', category: 'tv', title: 'Steven Universe', themeName: 'Stronger Than You', year: 2015, aliases: ['stronger than you'], youtubeId: 'hTnaMR8YLhk', start: 8 },

  // Game extras + unique
  { id: 'ut-fallen', category: 'game', title: 'Undertale', themeName: 'Fallen Down', year: 2015, aliases: ['fallen down'], youtubeId: 'qH5hM1ILuFQ', start: 0.5 },
  { id: 'ut-spear', category: 'game', title: 'Undertale', themeName: 'Spear of Justice', year: 2015, aliases: ['spear of justice'], youtubeId: 'ApWpYmO7G28', start: 0.5 },
  { id: 'ut-determination', category: 'game', title: 'Undertale', themeName: 'Determination', year: 2015, aliases: ['determination undertale'], youtubeId: 'h1wSPmlZV-w', start: 0.5 },
  { id: 'p5-rivers', category: 'game', title: 'Persona 5', themeName: 'Rivers in the Desert', year: 2016, aliases: ['rivers in the desert'], youtubeId: 'lvuHvXsZPrk', start: 8 },
  { id: 'celeste-beyond', category: 'game', title: 'Celeste', themeName: 'Beyond the Heart', year: 2019, aliases: ['beyond the heart', 'celeste farewell'], youtubeId: 'TdmyqqybSBk', start: 0.5 },
  { id: 'celeste-wavedash', category: 'game', title: 'Celeste', themeName: 'wavedash.ppt', year: 2019, aliases: ['wavedash'], youtubeId: 'DEBZLo53ltI', start: 0.5 },
  { id: 'civ6-sogno', category: 'game', title: 'Sid Meier’s Civilization VI', themeName: 'Sogno di Volare', year: 2016, aliases: ['civ 6', 'civilization 6', 'sogno di volare'], youtubeId: '8dJEfUGeVIg', start: 8 },
]

async function oembed(youtubeId) {
  const res = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${youtubeId}&format=json`)
  if (!res.ok) return null
  return res.json()
}

const kept = []
const skipped = []
for (const item of candidates) {
  if (existingIds.has(item.youtubeId) || catalogSrc.includes(`id: '${item.id}'`)) {
    skipped.push(`${item.id} already in catalog`)
    continue
  }
  const info = await oembed(item.youtubeId)
  if (!info) {
    skipped.push(`${item.id} oEmbed failed`)
    continue
  }
  if (!isOfficial(info.author_name, info.title)) {
    skipped.push(`${item.id} not official: ${info.author_name} | ${info.title}`)
    continue
  }
  existingIds.add(item.youtubeId)
  kept.push({ ...item, ytTitle: info.title, author: info.author_name })
  console.log(`OK ${item.id} ${item.youtubeId} | ${info.author_name} | ${info.title}`)
  await new Promise((r) => setTimeout(r, 120))
}

const entries = kept.map(
  (item) => `  {
    id: '${item.id}',
    category: '${item.category}',
    title: ${JSON.stringify(item.title)},
    themeName: ${JSON.stringify(item.themeName)},
    year: ${item.year},
    aliases: ${JSON.stringify(item.aliases)},
    youtubeId: '${item.youtubeId}',
    start: ${item.start},
    volume: 92,
  },`,
)

writeFileSync(new URL('./verified-entries.ts.txt', import.meta.url), entries.join('\n'))
console.log(JSON.stringify({ kept: kept.length, skipped: skipped.length }, null, 2))
for (const line of skipped) console.log('SKIP', line)
