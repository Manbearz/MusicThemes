import { writeFileSync, readFileSync, existsSync } from 'node:fs'

const OUT = new URL('./found-official.json', import.meta.url)
const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}

const official = (author, title) => {
  const a = author || ''
  const t = title || ''
  if (
    /karaoke|cover|8-bit|8 bit|piano only|hour|extended mix|fan.?made|reupload|remix|from "/i.test(
      t,
    )
  ) {
    return false
  }
  if (
    /Geek Music|TV Theme|Theme Players|Theme Band|Miura Jam|Studio Yuraki|London Film Score|8-Bit Arcade|Video Game Players/i.test(
      a,
    )
  ) {
    return false
  }
  return (
    / - Topic$/.test(a) ||
    /VEVO/i.test(a) ||
    /Official Audio/i.test(t) ||
    /Provided to YouTube/i.test(t) ||
    [
      'DisneyMusicVEVO',
      'Atlantic Records',
      'Warner Records',
      'Interscope Records',
      'Republic Records',
      'Columbia Records',
      'RCA Records',
      'Capitol Records',
      'WaterTower Music',
      'Back Lot Music',
      'Lakeshore Records',
      'Milan Records',
      'SonySoundtracks',
      'Xbox',
      'PlayStation',
      'SEGA',
      'Square Enix',
      'Bandai Namco',
      'Toho Animation',
      'Aniplex',
      'Sony Music Anime',
    ].some((name) => a.includes(name))
  )
}

async function searchIds(query) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
  const html = await fetch(url, {
    headers: { 'accept-language': 'en-US,en;q=0.9' },
  }).then((r) => r.text())
  const ids = [...html.matchAll(/watch\?v=([a-zA-Z0-9_-]{11})/g)].map((m) => m[1])
  return [...new Set(ids)].slice(0, 8)
}

async function oembed(id) {
  const url = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`
  const res = await fetch(url)
  if (!res.ok) return null
  return res.json()
}

async function findOne(query) {
  const ids = await searchIds(query)
  for (const id of ids) {
    const info = await oembed(id)
    if (!info) continue
    if (official(info.author_name, info.title)) {
      return {
        youtubeId: id,
        title: info.title,
        author: info.author_name,
      }
    }
  }
  return null
}

const queries = [
  // TV
  { key: 'breaking-bad', category: 'tv', title: 'Breaking Bad', themeName: 'Main Title Theme', year: 2008, aliases: ['breaking bad theme'], q: 'Breaking Bad Main Title Theme Dave Porter Topic' },
  { key: 'better-call-saul', category: 'tv', title: 'Better Call Saul', themeName: 'Better Call Saul', year: 2015, aliases: ['bcs', 'better call saul theme'], q: 'Better Call Saul Theme Little Barrie Topic' },
  { key: 'the-office', category: 'tv', title: 'The Office', themeName: 'The Office Theme', year: 2005, aliases: ['the office us', 'office theme'], q: 'The Office Theme Song Topic' },
  { key: 'parks-and-rec', category: 'tv', title: 'Parks and Recreation', themeName: 'Parks and Recreation Theme', year: 2009, aliases: ['parks and rec', 'pawnee'], q: 'Parks and Recreation Theme Topic' },
  { key: 'himym', category: 'tv', title: 'How I Met Your Mother', themeName: 'Hey Beautiful', year: 2005, aliases: ['himym', 'how i met your mother'], q: 'Hey Beautiful The Solids How I Met Your Mother Topic' },
  { key: 'big-bang', category: 'tv', title: 'The Big Bang Theory', themeName: 'History of Everything', year: 2007, aliases: ['big bang theory', 'tbbt'], q: 'The Big Bang Theory Theme Barenaked Ladies Topic' },
  { key: 'brooklyn-99', category: 'tv', title: 'Brooklyn Nine-Nine', themeName: 'Brooklyn Nine-Nine Theme', year: 2013, aliases: ['b99', 'brooklyn 99'], q: 'Brooklyn Nine-Nine Theme Topic' },
  { key: 'community', category: 'tv', title: 'Community', themeName: 'Community Theme', year: 2009, aliases: ['greendale', 'community nbc'], q: 'Community TV Theme Topic' },
  { key: 'arrested', category: 'tv', title: 'Arrested Development', themeName: 'Arrested Development Theme', year: 2003, aliases: ['arrested development theme'], q: 'Arrested Development Theme Topic' },
  { key: 'sunny', category: 'tv', title: "It's Always Sunny in Philadelphia", themeName: "It's Always Sunny Theme", year: 2005, aliases: ['always sunny', 'iasip'], q: "It's Always Sunny in Philadelphia Theme Topic" },
  { key: 'seinfeld', category: 'tv', title: 'Seinfeld', themeName: 'Seinfeld Theme', year: 1989, aliases: ['seinfeld theme'], q: 'Seinfeld Theme Jonathan Wolff Topic' },
  { key: 'frasier', category: 'tv', title: 'Frasier', themeName: 'Tossed Salads and Scrambled Eggs', year: 1993, aliases: ['frasier theme'], q: 'Tossed Salads and Scrambled Eggs Frasier Topic' },
  { key: 'chees', category: 'tv', title: 'Cheers', themeName: 'Where Everybody Knows Your Name', year: 1982, aliases: ['cheers theme'], q: 'Where Everybody Knows Your Name Cheers Topic' },
  { key: 'mad-men', category: 'tv', title: 'Mad Men', themeName: 'A Beautiful Mine', year: 2007, aliases: ['mad men theme'], q: 'A Beautiful Mine RJD2 Mad Men Topic' },
  { key: 'dexter', category: 'tv', title: 'Dexter', themeName: 'Dexter Main Title', year: 2006, aliases: ['dexter theme', 'dexter morgan'], q: 'Dexter Main Title Rolfe Kent Topic' },
  { key: 'soa', category: 'tv', title: 'Sons of Anarchy', themeName: 'This Life', year: 2008, aliases: ['soa', 'sons of anarchy'], q: 'This Life Curtis Stigers Sons of Anarchy Topic' },
  { key: 'boardwalk', category: 'tv', title: 'Boardwalk Empire', themeName: 'Straight Up and Down', year: 2010, aliases: ['boardwalk empire theme'], q: 'Straight Up and Down The Brian Jonestown Massacre Topic' },
  { key: 'sherlock', category: 'tv', title: 'Sherlock', themeName: 'Sherlock Theme', year: 2010, aliases: ['sherlock bbc', 'sherlock holmes bbc'], q: 'Sherlock Theme David Arnold Michael Price Topic' },
  { key: 'downton', category: 'tv', title: 'Downton Abbey', themeName: 'Downton Abbey Theme', year: 2010, aliases: ['downton'], q: 'Downton Abbey Theme John Lunn Topic' },
  { key: 'bridgerton', category: 'tv', title: 'Bridgerton', themeName: 'Bridgerton Main Title', year: 2020, aliases: ['bridgerton theme'], q: 'Bridgerton Main Title Kris Bowers Topic' },
  { key: 'wednesday', category: 'tv', title: 'Wednesday', themeName: 'Wednesday Main Title', year: 2022, aliases: ['wednesday addams', 'wednesday netflix'], q: 'Wednesday Main Title Theme Topic' },
  { key: 'squid-game', category: 'tv', title: 'Squid Game', themeName: 'Way Back Then', year: 2021, aliases: ['squid game theme'], q: 'Way Back Then Squid Game Topic' },
  { key: 'the-boys', category: 'tv', title: 'The Boys', themeName: 'The Boys Theme', year: 2019, aliases: ['the boys amazon'], q: 'The Boys Theme Christopher Lennertz Topic' },
  { key: 'ted-lasso', category: 'tv', title: 'Ted Lasso', themeName: 'Ted Lasso Theme', year: 2020, aliases: ['ted lasso theme'], q: 'Ted Lasso Theme Topic' },
  { key: 'the-bear', category: 'tv', title: 'The Bear', themeName: 'The Bear Opening', year: 2022, aliases: ['the bear fx', 'the bear hulu'], q: 'The Bear Opening Theme Topic' },
  { key: 'severance', category: 'tv', title: 'Severance', themeName: 'Severance Main Title', year: 2022, aliases: ['severance apple'], q: 'Severance Main Title Theodore Shapiro Topic' },
  { key: 'white-lotus', category: 'tv', title: 'The White Lotus', themeName: 'Aloha', year: 2021, aliases: ['white lotus'], q: 'Aloha White Lotus Cristobal Tapia de Veer Topic' },
  { key: 'yellowstone', category: 'tv', title: 'Yellowstone', themeName: 'Yellowstone Main Title', year: 2018, aliases: ['yellowstone theme'], q: 'Yellowstone Main Title Brian Tyler Topic' },
  { key: 'walking-dead', category: 'tv', title: 'The Walking Dead', themeName: 'The Walking Dead Theme', year: 2010, aliases: ['twd', 'walking dead'], q: 'The Walking Dead Theme Bear McCreary Topic' },
  { key: 'bsg', category: 'tv', title: 'Battlestar Galactica', themeName: 'Battlestar Galactica Main Title', year: 2004, aliases: ['bsg', 'battlestar'], q: 'Battlestar Galactica Main Title Bear McCreary Topic' },
  { key: 'expanse', category: 'tv', title: 'The Expanse', themeName: 'The Expanse Theme', year: 2015, aliases: ['expanse theme'], q: 'The Expanse Theme Clinton Shorter Topic' },
  { key: 'trek-tng', category: 'tv', title: 'Star Trek: The Next Generation', themeName: 'Main Title', year: 1987, aliases: ['star trek tng', 'tng', 'next generation'], q: 'Star Trek The Next Generation Main Title Topic' },
  { key: 'trek-tos', category: 'tv', title: 'Star Trek', themeName: 'Star Trek Theme', year: 1966, aliases: ['star trek tos', 'original series'], q: 'Star Trek Original Series Theme Alexander Courage Topic' },
  { key: 'buffy', category: 'tv', title: 'Buffy the Vampire Slayer', themeName: 'Buffy Theme', year: 1997, aliases: ['buffy', 'buffy the vampire slayer'], q: 'Buffy the Vampire Slayer Theme Nerf Herder Topic' },
  { key: 'gossip-girl', category: 'tv', title: 'Gossip Girl', themeName: 'Gossip Girl Theme', year: 2007, aliases: ['gossip girl theme'], q: 'Gossip Girl Theme Transcenders Topic' },
  { key: 'satc', category: 'tv', title: 'Sex and the City', themeName: 'Sex and the City Theme', year: 1998, aliases: ['satc', 'sex and the city'], q: 'Sex and the City Theme Topic' },
  { key: 'fleabag', category: 'tv', title: 'Fleabag', themeName: 'Fleabag Theme', year: 2016, aliases: ['fleabag theme'], q: 'Fleabag Theme Topic' },
  { key: 'chernobyl', category: 'tv', title: 'Chernobyl', themeName: 'Chernobyl Main Title', year: 2019, aliases: ['chernobyl hbo'], q: 'Chernobyl Main Title Hildur Gudnadottir Topic' },
  { key: 'band-of-brothers', category: 'tv', title: 'Band of Brothers', themeName: 'Band of Brothers Main Theme', year: 2001, aliases: ['band of brothers theme'], q: 'Band of Brothers Main Theme Michael Kamen Topic' },
  { key: 'money-heist', category: 'tv', title: 'Money Heist', themeName: 'My Life Is Going On', year: 2017, aliases: ['la casa de papel', 'casa de papel'], q: 'My Life Is Going On Cecilia Krull Topic' },
  { key: 'dark', category: 'tv', title: 'Dark', themeName: 'Goodbye', year: 2017, aliases: ['dark netflix'], q: 'Goodbye Apparat Dark Netflix Topic' },
  { key: 'ozark', category: 'tv', title: 'Ozark', themeName: 'Ozark Main Title', year: 2017, aliases: ['ozark theme'], q: 'Ozark Main Title Danny Bensi Topic' },
  { key: 'fallout-tv', category: 'tv', title: 'Fallout', themeName: 'Fallout Main Title', year: 2024, aliases: ['fallout prime', 'fallout series'], q: 'Fallout Main Title Theme Ramin Djawadi Topic' },
  { key: 'andor', category: 'tv', title: 'Andor', themeName: 'Andor Main Title', year: 2022, aliases: ['andor star wars'], q: 'Andor Main Title Nicholas Britell Topic' },
  { key: 'loki', category: 'tv', title: 'Loki', themeName: 'Loki Main Title', year: 2021, aliases: ['loki disney', 'loki series'], q: 'Loki TVA Natalie Holt Topic' },
  { key: 'hotd', category: 'tv', title: 'House of the Dragon', themeName: 'Main Title', year: 2022, aliases: ['hotd', 'house of the dragon theme'], q: 'House of the Dragon Main Title Ramin Djawadi Topic' },
  { key: 'rick-morty', category: 'tv', title: 'Rick and Morty', themeName: 'Rick and Morty Theme', year: 2013, aliases: ['rick and morty theme'], q: 'Rick and Morty Theme Song Topic' },
  { key: 'bojack', category: 'tv', title: 'BoJack Horseman', themeName: 'BoJack Horseman Theme', year: 2014, aliases: ['bojack'], q: 'BoJack Horseman Theme Topic' },
  { key: 'bobs-burgers', category: 'tv', title: "Bob's Burgers", themeName: "Bob's Burgers Theme", year: 2011, aliases: ['bobs burgers'], q: "Bob's Burgers Theme Topic" },
  { key: 'futurama', category: 'tv', title: 'Futurama', themeName: 'Futurama Theme', year: 1999, aliases: ['futurama theme'], q: 'Futurama Theme Christopher Tyng Topic' },
  { key: 'family-guy', category: 'tv', title: 'Family Guy', themeName: 'Family Guy Theme', year: 1999, aliases: ['family guy theme'], q: 'Family Guy Theme Walter Murphy Topic' },
  { key: 'south-park', category: 'tv', title: 'South Park', themeName: 'South Park Theme', year: 1997, aliases: ['south park theme'], q: 'South Park Theme Primus Topic' },
  { key: 'atla', category: 'tv', title: 'Avatar: The Last Airbender', themeName: 'Main Title', year: 2005, aliases: ['atla', 'last airbender', 'avatar the last airbender'], q: 'Avatar The Last Airbender Main Title Topic' },
  { key: 'korra', category: 'tv', title: 'The Legend of Korra', themeName: 'Legend of Korra Main Title', year: 2012, aliases: ['korra', 'lok'], q: 'The Legend of Korra Main Title Topic' },
  { key: 'gravity-falls', category: 'tv', title: 'Gravity Falls', themeName: 'Gravity Falls Theme', year: 2012, aliases: ['gravity falls theme'], q: 'Gravity Falls Theme Song Topic' },
  { key: 'adventure-time', category: 'tv', title: 'Adventure Time', themeName: 'Adventure Time Theme', year: 2010, aliases: ['adventure time theme'], q: 'Adventure Time Theme Song Topic' },
  { key: 'steven-universe', category: 'tv', title: 'Steven Universe', themeName: 'We Are the Crystal Gems', year: 2013, aliases: ['steven universe theme'], q: 'We Are the Crystal Gems Steven Universe Topic' },
  { key: 'over-garden', category: 'tv', title: 'Over the Garden Wall', themeName: 'Into the Unknown', year: 2014, aliases: ['over the garden wall'], q: 'Into the Unknown Over the Garden Wall Topic' },
  { key: 'curb', category: 'tv', title: 'Curb Your Enthusiasm', themeName: 'Frolic', year: 2000, aliases: ['curb', 'curb your enthusiasm'], q: 'Frolic Luciano Michelini Curb Your Enthusiasm Topic' },
  { key: 'silicon-valley', category: 'tv', title: 'Silicon Valley', themeName: 'Silicon Valley Theme', year: 2014, aliases: ['silicon valley hbo'], q: 'Silicon Valley Theme Topic' },
  { key: 'veep', category: 'tv', title: 'Veep', themeName: 'Veep Theme', year: 2012, aliases: ['veep hbo'], q: 'Veep Theme Topic' },
  { key: 'only-murders', category: 'tv', title: 'Only Murders in the Building', themeName: 'Only Murders Theme', year: 2021, aliases: ['only murders'], q: 'Only Murders in the Building Theme Topic' },
  { key: 'abbott', category: 'tv', title: 'Abbott Elementary', themeName: 'Abbott Elementary Theme', year: 2021, aliases: ['abbott elementary'], q: 'Abbott Elementary Theme Topic' },
  { key: 'slow-horses', category: 'tv', title: 'Slow Horses', themeName: 'Strange Game', year: 2022, aliases: ['slow horses'], q: 'Strange Game Mick Jagger Slow Horses Topic' },
  { key: 'the-crown', category: 'tv', title: 'The Crown', themeName: 'The Crown Main Title', year: 2016, aliases: ['the crown netflix'], q: 'The Crown Main Title Hans Zimmer Topic' },
  { key: 'outlander', category: 'tv', title: 'Outlander', themeName: 'The Skye Boat Song', year: 2014, aliases: ['outlander theme'], q: 'The Skye Boat Song Outlander Bear McCreary Topic' },
  { key: 'true-blood', category: 'tv', title: 'True Blood', themeName: "Bad Things", year: 2008, aliases: ['true blood theme'], q: 'Bad Things Jace Everett True Blood Topic' },
  { key: 'prison-break', category: 'tv', title: 'Prison Break', themeName: 'Prison Break Theme', year: 2005, aliases: ['prison break theme'], q: 'Prison Break Theme Ramin Djawadi Topic' },
  { key: '24', category: 'tv', title: '24', themeName: '24 Theme', year: 2001, aliases: ['24 fox', 'jack bauer'], q: '24 Theme Sean Callery Topic' },
  { key: 'alias', category: 'tv', title: 'Alias', themeName: 'Alias Main Title', year: 2001, aliases: ['alias abc'], q: 'Alias Main Title Michael Giacchino Topic' },
  { key: 'homelander', category: 'tv', title: 'Homeland', themeName: 'Homeland Main Title', year: 2011, aliases: ['homeland theme'], q: 'Homeland Main Title Sean Callery Topic' },
  { key: 'mr-robot', category: 'tv', title: 'Mr. Robot', themeName: '1%', year: 2015, aliases: ['mr robot'], q: '1% Mr Robot Mac Quayle Topic' },
  { key: 'black-sails', category: 'tv', title: 'Black Sails', themeName: 'Black Sails Main Title', year: 2014, aliases: ['black sails theme'], q: 'Black Sails Main Title Bear McCreary Topic' },
  { key: 'rome', category: 'tv', title: 'Rome', themeName: 'Rome Main Title', year: 2005, aliases: ['rome hbo'], q: 'Rome Main Title Jeff Beal Topic' },
  { key: 'this-is-us', category: 'tv', title: 'This Is Us', themeName: 'This Is Us Theme', year: 2016, aliases: ['this is us nbc'], q: 'This Is Us Theme Topic' },
  { key: 'desperate', category: 'tv', title: 'Desperate Housewives', themeName: 'Desperate Housewives Theme', year: 2004, aliases: ['desperate housewives'], q: 'Desperate Housewives Theme Danny Elfman Topic' },
  { key: 'pretty-little-liars', category: 'tv', title: 'Pretty Little Liars', themeName: 'Secret', year: 2010, aliases: ['pll', 'pretty little liars'], q: 'Secret The Pierces Pretty Little Liars Topic' },
  { key: 'vampire-diaries', category: 'tv', title: 'The Vampire Diaries', themeName: 'The Vampire Diaries Theme', year: 2009, aliases: ['tvd', 'vampire diaries'], q: 'The Vampire Diaries Theme Topic' },
  { key: 'riverdale', category: 'tv', title: 'Riverdale', themeName: 'Riverdale Main Title', year: 2017, aliases: ['riverdale theme'], q: 'Riverdale Main Title Blake Neely Topic' },
  { key: 'shameless', category: 'tv', title: 'Shameless', themeName: 'The Luck You Got', year: 2011, aliases: ['shameless us'], q: 'The Luck You Got The High Strung Topic' },
  { key: 'killing-eve', category: 'tv', title: 'Killing Eve', themeName: 'Killing Eve Main Title', year: 2018, aliases: ['killing eve'], q: 'Killing Eve Main Title Topic' },
  { key: 'luther', category: 'tv', title: 'Luther', themeName: 'Luther Theme', year: 2010, aliases: ['luther bbc'], q: 'Luther Theme Paul Englishby Topic' },
  { key: 'the-penguin', category: 'tv', title: 'The Penguin', themeName: 'The Penguin Main Title', year: 2024, aliases: ['penguin hbo'], q: 'The Penguin Main Title Mick Giacchino Topic' },
  { key: 'invincible', category: 'tv', title: 'Invincible', themeName: 'Invincible Theme', year: 2021, aliases: ['invincible amazon'], q: 'Invincible Theme John Paesano Topic' },
  { key: 'what-we-do', category: 'tv', title: 'What We Do in the Shadows', themeName: 'What We Do in the Shadows Theme', year: 2019, aliases: ['wwdits'], q: 'What We Do in the Shadows Theme Topic' },
  { key: 'good-omens', category: 'tv', title: 'Good Omens', themeName: 'Good Omens Opening', year: 2019, aliases: ['good omens'], q: 'Good Omens Opening Theme David Arnold Topic' },
  { key: 'umbrella', category: 'tv', title: 'The Umbrella Academy', themeName: 'The Umbrella Academy Theme', year: 2019, aliases: ['umbrella academy'], q: 'The Umbrella Academy Theme Topic' },
  { key: 'stranger-things-kids', category: 'tv', title: 'Stranger Things', themeName: 'Kids', year: 2016, aliases: ['stranger things kids'], q: 'Kids Stranger Things Kyle Dixon Michael Stein Topic' },

  // Anime
  { key: 'jojo', category: 'anime', title: "JoJo's Bizarre Adventure", themeName: 'Sono Chi no Sadame', year: 2012, aliases: ['jojo', 'jojos bizarre adventure'], q: 'Sono Chi no Sadame JoJo Topic' },
  { key: 'jojo-op2', category: 'anime', title: "JoJo's Bizarre Adventure", themeName: 'Bloody Stream', year: 2013, aliases: ['jojo', 'bloody stream'], q: 'Bloody Stream Coda JoJo Topic' },
  { key: 'black-clover', category: 'anime', title: 'Black Clover', themeName: 'Black Rover', year: 2017, aliases: ['black clover'], q: 'Black Rover Vickeblanka Topic' },
  { key: 'fairy-tail', category: 'anime', title: 'Fairy Tail', themeName: 'Snow Fairy', year: 2009, aliases: ['fairy tail'], q: 'Snow Fairy Fairy Tail Topic' },
  { key: 'mob-psycho', category: 'anime', title: 'Mob Psycho 100', themeName: '99', year: 2016, aliases: ['mob psycho', 'mob psycho 100'], q: '99 Mob Choir Mob Psycho Topic' },
  { key: 'steins-gate', category: 'anime', title: 'Steins;Gate', themeName: 'Hacking to the Gate', year: 2011, aliases: ['steins gate', 'steins;gate'], q: 'Hacking to the Gate Kanako Ito Topic' },
  { key: 'code-geass', category: 'anime', title: 'Code Geass', themeName: 'COLORS', year: 2006, aliases: ['code geass', 'lelouch'], q: 'COLORS FLOW Code Geass Topic' },
  { key: 'gurren', category: 'anime', title: 'Gurren Lagann', themeName: 'Sorairo Days', year: 2007, aliases: ['gurren lagann', 'ttgl'], q: 'Sorairo Days Gurren Lagann Topic' },
  { key: 'sailor-moon', category: 'anime', title: 'Sailor Moon', themeName: 'Moonlight Densetsu', year: 1992, aliases: ['sailor moon', 'bishoujo senshi'], q: 'Moonlight Densetsu Sailor Moon Topic' },
  { key: 'inuyasha', category: 'anime', title: 'Inuyasha', themeName: 'Change the World', year: 2000, aliases: ['inuyasha'], q: 'Change the World V6 Inuyasha Topic' },
  { key: 'yuyu', category: 'anime', title: 'Yu Yu Hakusho', themeName: 'Smile Bomb', year: 1992, aliases: ['yu yu hakusho', 'yuyu hakusho'], q: 'Smile Bomb Matsuko Mawatari Topic' },
  { key: 'digimon', category: 'anime', title: 'Digimon Adventure', themeName: 'Butter-Fly', year: 1999, aliases: ['digimon', 'digimon adventure'], q: 'Butter-Fly Wada Kouji Topic' },
  { key: 'yugioh', category: 'anime', title: 'Yu-Gi-Oh!', themeName: 'Yu-Gi-Oh Theme', year: 2000, aliases: ['yugioh', 'yu gi oh'], q: 'Yu-Gi-Oh Theme Song Topic' },
  { key: 'initial-d', category: 'anime', title: 'Initial D', themeName: 'Deja Vu', year: 1998, aliases: ['initial d', 'eurobeat'], q: 'Deja Vu Dave Rodger Initial D Topic' },
  { key: 'dr-stone', category: 'anime', title: 'Dr. Stone', themeName: 'Good Morning World!', year: 2019, aliases: ['dr stone', 'dr. stone'], q: 'Good Morning World BURNOUT SYNDROMES Topic' },
  { key: 'promised-neverland', category: 'anime', title: 'The Promised Neverland', themeName: 'Touch Off', year: 2019, aliases: ['promised neverland', 'yakusoku no neverland'], q: 'Touch Off UVERworld Topic' },
  { key: 'made-in-abyss', category: 'anime', title: 'Made in Abyss', themeName: 'Deep in Abyss', year: 2017, aliases: ['made in abyss'], q: 'Deep in Abyss Made in Abyss Topic' },
  { key: 'mushoku', category: 'anime', title: 'Mushoku Tensei', themeName: 'Tabibito no Uta', year: 2021, aliases: ['mushoku tensei', 'jobless reincarnation'], q: 'Tabibito no Uta Yuiko Ohara Topic' },
  { key: 'overlord', category: 'anime', title: 'Overlord', themeName: 'Clattanoia', year: 2015, aliases: ['overlord anime'], q: 'Clattanoia OxT Topic' },
  { key: 'slime', category: 'anime', title: 'That Time I Got Reincarnated as a Slime', themeName: 'Nameless Story', year: 2018, aliases: ['tensura', 'slime isekai'], q: 'Nameless Story Takuma Terashima Topic' },
  { key: 'shield-hero', category: 'anime', title: 'The Rising of the Shield Hero', themeName: 'RISE', year: 2019, aliases: ['shield hero'], q: 'RISE MADKID Shield Hero Topic' },
  { key: 'horimiya', category: 'anime', title: 'Horimiya', themeName: 'Iro Kousui', year: 2021, aliases: ['horimiya'], q: 'Iro Kousui Yoh Kamiyama Topic' },
  { key: 'toradora', category: 'anime', title: 'Toradora!', themeName: 'Pre-Parade', year: 2008, aliases: ['toradora'], q: 'Pre-Parade Toradora Topic' },
  { key: 'clannad', category: 'anime', title: 'Clannad', themeName: 'Mag Mell', year: 2007, aliases: ['clannad'], q: 'Mag Mell eufonius Topic' },
  { key: 'angel-beats', category: 'anime', title: 'Angel Beats!', themeName: 'My Soul, Your Beats!', year: 2010, aliases: ['angel beats'], q: 'My Soul Your Beats Lia Topic' },
  { key: 'anohana', category: 'anime', title: 'Anohana', themeName: 'Aoi Shiori', year: 2011, aliases: ['anohana', 'ano hi mita hana'], q: 'Aoi Shiori Galileo Galilei Topic' },
  { key: 'erased', category: 'anime', title: 'Erased', themeName: 'Re:Re:', year: 2016, aliases: ['erased', 'boku dake ga inai machi'], q: 'Re:Re: Asian Kung-Fu Generation Topic' },
  { key: 'psycho-pass', category: 'anime', title: 'Psycho-Pass', themeName: 'abnormalize', year: 2012, aliases: ['psycho pass'], q: 'abnormalize Ling Tosite Sigure Topic' },
  { key: 'parasyte', category: 'anime', title: 'Parasyte', themeName: 'Let Me Hear', year: 2014, aliases: ['parasyte', 'kiseijuu'], q: 'Let Me Hear Fear and Loathing in Las Vegas Topic' },
  { key: 'beastars', category: 'anime', title: 'BEASTARS', themeName: 'Wild Side', year: 2019, aliases: ['beastars'], q: 'Wild Side ALI Topic' },
  { key: 'given', category: 'anime', title: 'Given', themeName: 'Koko de Ikiteru', year: 2019, aliases: ['given anime'], q: 'Koko de Ikiteru Given Topic' },
  { key: 'yuri-on-ice', category: 'anime', title: 'Yuri!!! on Ice', themeName: 'History Maker', year: 2016, aliases: ['yuri on ice'], q: 'History Maker Dean Fujioka Topic' },
  { key: 'free', category: 'anime', title: 'Free!', themeName: 'Rage on', year: 2013, aliases: ['free eternalsummer', 'free anime'], q: 'Rage on OLDCODEX Topic' },
  { key: 'bleach-op', category: 'anime', title: 'Bleach', themeName: '*~Asterisk~', year: 2004, aliases: ['bleach 2004', 'bleach original'], q: 'Asterisk Orange Range Bleach Topic' },
  { key: 'naruto-op', category: 'anime', title: 'Naruto', themeName: 'GO!!!', year: 2002, aliases: ['naruto opening', 'naruto go'], q: 'GO!!! FLOW Naruto Topic' },
  { key: 'one-piece-op2', category: 'anime', title: 'One Piece', themeName: 'Believe', year: 2002, aliases: ['one piece believe'], q: 'Believe Folder5 One Piece Topic' },
  { key: 'db-super', category: 'anime', title: 'Dragon Ball Super', themeName: 'Chouzetsu Dynamic', year: 2015, aliases: ['dbs', 'dragon ball super'], q: 'Chouzetsu Dynamic Kazoku Gumi Topic' },
  { key: 'jjk-op2', category: 'anime', title: 'Jujutsu Kaisen', themeName: 'SPECIALZ', year: 2023, aliases: ['jjk season 2', 'specialz'], q: 'SPECIALZ King Gnu Topic' },
  { key: 'aot-op2', category: 'anime', title: 'Attack on Titan', themeName: 'Shinzou wo Sasageyo', year: 2013, aliases: ['shinzo wo sasageyo', 'aot s2'], q: 'Shinzou wo Sasageyo Linked Horizon Topic' },
  { key: 'mha-op2', category: 'anime', title: 'My Hero Academia', themeName: 'Peace Sign', year: 2017, aliases: ['mha peace sign'], q: 'Peace Sign Kenshi Yonezu Topic' },
  { key: 'demon-slayer-s2', category: 'anime', title: 'Demon Slayer: Kimetsu no Yaiba', themeName: 'Zankyou Sanka', year: 2021, aliases: ['entertainment district', 'zankyou sanka'], q: 'Zankyou Sanka Aimer Topic' },
  { key: 'fma-op', category: 'anime', title: 'Fullmetal Alchemist', themeName: 'Melissa', year: 2003, aliases: ['fma 2003', 'fullmetal alchemist 2003'], q: 'Melissa Porno Graffitti Topic' },
  { key: 'gintama', category: 'anime', title: 'Gintama', themeName: 'Pray', year: 2006, aliases: ['gintama'], q: 'Pray Tommy heavenly Gintama Topic' },
  { key: 'haikyu-op2', category: 'anime', title: 'Haikyu!!', themeName: 'Ah Yeah!!', year: 2014, aliases: ['haikyuu ah yeah'], q: 'Ah Yeah!! Sukima Switch Topic' },
  { key: 'sao-op2', category: 'anime', title: 'Sword Art Online', themeName: 'INNOCENCE', year: 2012, aliases: ['sao innocence'], q: 'INNOCENCE Aoi Eir Topic' },
  { key: 'rezero-op2', category: 'anime', title: 'Re:Zero − Starting Life in Another World', themeName: 'Paradisus-Paradoxum', year: 2016, aliases: ['rezero s1 op2'], q: 'Paradisus-Paradoxum MYTH and ROID Topic' },
  { key: 'konosuba-ed', category: 'anime', title: 'KonoSuba', themeName: 'Chiisana Boukensha', year: 2016, aliases: ['konosuba ed'], q: 'Chiisana Boukensha KonoSuba Topic' },
  { key: 'spy-op2', category: 'anime', title: 'Spy x Family', themeName: 'SOUVENIR', year: 2022, aliases: ['spy family souvenir'], q: 'SOUVENIR BUMP OF CHICKEN Topic' },
  { key: 'oshi-ed', category: 'anime', title: 'Oshi no Ko', themeName: 'MEPHISTO', year: 2023, aliases: ['mephisto oshi'], q: 'MEPHISTO Queen Bee Topic' },
  { key: 'dandadan-ed', category: 'anime', title: 'Dandadan', themeName: 'TAIDADA', year: 2024, aliases: ['dandadan ed'], q: 'TAIDADA Zutomayo Topic' },
  { key: 'vinland-op2', category: 'anime', title: 'Vinland Saga', themeName: 'Dark Crow', year: 2019, aliases: ['vinland dark crow'], q: 'Dark Crow MAN WITH A MISSION Topic' },
  { key: 'tokyo-revengers', category: 'anime', title: 'Tokyo Revengers', themeName: 'Cry Baby', year: 2021, aliases: ['tokyo revengers'], q: 'Cry Baby Official HIGE DANdism Topic' },
  { key: 'hells-paradise', category: 'anime', title: "Hell's Paradise", themeName: 'Wozwald', year: 2023, aliases: ['jigokuraku', 'hells paradise'], q: 'Wozwald Tatsuya Kitani Topic' },
  { key: 'undead-unluck', category: 'anime', title: 'Undead Unluck', themeName: '01', year: 2023, aliases: ['undead unluck'], q: '01 Queen Bee Undead Unluck Topic' },
  { key: 'mashle', category: 'anime', title: 'Mashle: Magic and Muscles', themeName: 'Knock Out', year: 2023, aliases: ['mashle'], q: 'Knock Out Taiiku Okazaki Topic' },
  { key: 'blue-lock', category: 'anime', title: 'Blue Lock', themeName: 'Judgement', year: 2022, aliases: ['bluelock', 'blue lock'], q: 'Judgement ASH DA HERO Topic' },
  { key: 'oshi-no-ko-op2', category: 'anime', title: 'Oshi no Ko', themeName: 'Fatal', year: 2024, aliases: ['fatal gemie'], q: 'Fatal GEMN Topic' },
  { key: 'frieren-ost', category: 'anime', title: 'Frieren: Beyond Journey’s End', themeName: 'Blume', year: 2023, aliases: ['frieren blume'], q: 'Blume Frieren Evan Call Topic' },
  { key: 'evangelion-ed', category: 'anime', title: 'Neon Genesis Evangelion', themeName: 'Fly Me to the Moon', year: 1995, aliases: ['evangelion ed', 'fly me to the moon eva'], q: 'Fly Me to the Moon Evangelion Claire Topic' },
  { key: 'bebop-ost', category: 'anime', title: 'Cowboy Bebop', themeName: 'Space Lion', year: 1998, aliases: ['space lion'], q: 'Space Lion Seatbelts Topic' },
  { key: 'totoro-ost', category: 'anime', title: 'My Neighbor Totoro', themeName: 'Path of the Wind', year: 1988, aliases: ['kaze no toorimichi'], q: 'Path of the Wind Totoro Joe Hisaishi Topic' },
  { key: 'spirited-ost', category: 'anime', title: 'Spirited Away', themeName: 'The Sixth Station', year: 2001, aliases: ['sixth station'], q: 'The Sixth Station Spirited Away Hisaishi Topic' },
  { key: 'howl-ost', category: 'anime', title: "Howl's Moving Castle", themeName: 'The Flower Garden', year: 2004, aliases: ['flower garden howl'], q: 'The Flower Garden Howls Moving Castle Topic' },
  { key: 'your-name-ost', category: 'anime', title: 'Your Name', themeName: 'Kataware Doki', year: 2016, aliases: ['kataware doki'], q: 'Kataware Doki RADWIMPS Topic' },
  { key: 'weathering', category: 'anime', title: 'Weathering with You', themeName: 'Grand Escape', year: 2019, aliases: ['tenki no ko', 'weathering with you'], q: 'Grand Escape RADWIMPS Topic' },
  { key: 'suzume', category: 'anime', title: 'Suzume', themeName: 'Suzume', year: 2022, aliases: ['suzume no tojimari'], q: 'Suzume RADWIMPS Toaka Topic' },
  { key: 'akira', category: 'anime', title: 'Akira', themeName: 'Kaneda', year: 1988, aliases: ['akira kaneda'], q: 'Kaneda Akira Geinoh Yamashirogumi Topic' },
  { key: 'nausicaa', category: 'anime', title: 'Nausicaä of the Valley of the Wind', themeName: 'Nausicaä Requiem', year: 1984, aliases: ['nausicaa'], q: 'Nausicaa Requiem Hisaishi Topic' },
  { key: 'kiki', category: 'anime', title: "Kiki's Delivery Service", themeName: 'A Town with an Ocean View', year: 1989, aliases: ['kiki', 'majo no takkyubin'], q: 'A Town with an Ocean View Kiki Hisaishi Topic' },
  { key: 'castle-sky', category: 'anime', title: 'Castle in the Sky', themeName: 'Carrying You', year: 1986, aliases: ['laputa', 'castle in the sky'], q: 'Carrying You Castle in the Sky Hisaishi Topic' },
  { key: 'porco', category: 'anime', title: 'Porco Rosso', themeName: 'The Bygone Days', year: 1992, aliases: ['porco rosso'], q: 'The Bygone Days Porco Rosso Hisaishi Topic' },
  { key: 'whisper', category: 'anime', title: 'Whisper of the Heart', themeName: 'Country Road', year: 1995, aliases: ['whisper of the heart', 'mimi wo sumaseba'], q: 'Country Road Whisper of the Heart Topic' },
  { key: 'grave', category: 'anime', title: 'Grave of the Fireflies', themeName: 'Setsuko and Seita', year: 1988, aliases: ['grave of the fireflies'], q: 'Setsuko and Seita Grave of the Fireflies Topic' },
  { key: 'girl-who-leapt', category: 'anime', title: 'The Girl Who Leapt Through Time', themeName: 'Garnet', year: 2006, aliases: ['toki wo kakeru shoujo'], q: 'Garnet Oku Hanako Topic' },
  { key: 'summer-wars', category: 'anime', title: 'Summer Wars', themeName: 'Bokura no Natsu no Yume', year: 2009, aliases: ['summer wars'], q: 'Bokura no Natsu no Yume Yamazaru Topic' },
  { key: 'wolf-children', category: 'anime', title: 'Wolf Children', themeName: 'Okaasan no Uta', year: 2012, aliases: ['wolf children', 'ookami kodomo'], q: 'Okaasan no Uta Wolf Children Topic' },
  { key: 'mirai', category: 'anime', title: 'Mirai', themeName: 'Mirai', year: 2018, aliases: ['mirai hosoda'], q: 'Mirai Daichi Miura Topic' },
  { key: 'belle', category: 'anime', title: 'Belle', themeName: 'U', year: 2021, aliases: ['belle ryu', 'ryu to sobakasu no hime'], q: 'U millenium parade Belle Topic' },
  { key: 'aot-ed2', category: 'anime', title: 'Attack on Titan', themeName: 'Great Escape', year: 2013, aliases: ['aot great escape'], q: 'Great Escape Cinema Staff Topic' },
  { key: 'death-note-op2', category: 'anime', title: 'Death Note', themeName: "What's up people?!", year: 2006, aliases: ['death note op2'], q: "What's up people Maximum the Hormone Topic" },

  // Movies
  { key: 'avengers', category: 'movie', title: 'The Avengers', themeName: 'The Avengers', year: 2012, aliases: ['avengers 2012', 'marvels the avengers'], q: 'The Avengers Alan Silvestri Topic' },
  { key: 'endgame', category: 'movie', title: 'Avengers: Endgame', themeName: 'Portals', year: 2019, aliases: ['endgame', 'avengers endgame'], q: 'Portals Alan Silvestri Topic' },
  { key: 'infinity-war', category: 'movie', title: 'Avengers: Infinity War', themeName: 'The End Game', year: 2018, aliases: ['infinity war'], q: 'Infinity War The End Game Silvestri Topic' },
  { key: 'iron-man', category: 'movie', title: 'Iron Man', themeName: 'Iron Man Theme', year: 2008, aliases: ['iron man 2008'], q: 'Iron Man Ramin Djawadi Topic' },
  { key: 'black-panther', category: 'movie', title: 'Black Panther', themeName: 'All the Stars', year: 2018, aliases: ['black panther'], q: 'All the Stars Kendrick Lamar SZA Topic' },
  { key: 'guardians-2', category: 'movie', title: 'Guardians of the Galaxy Vol. 2', themeName: 'The Chain', year: 2017, aliases: ['gotg 2', 'guardians vol 2'], q: 'The Chain Fleetwood Mac Topic' },
  { key: 'dune', category: 'movie', title: 'Dune', themeName: 'Paul’s Dream', year: 2021, aliases: ['dune 2021', 'dune part one'], q: 'Paul Dream Hans Zimmer Dune Topic' },
  { key: 'dune-2', category: 'movie', title: 'Dune: Part Two', themeName: 'A Time of Quiet Between the Storms', year: 2024, aliases: ['dune 2', 'dune part two'], q: 'A Time of Quiet Between the Storms Zimmer Topic' },
  { key: 'dark-knight', category: 'movie', title: 'The Dark Knight', themeName: 'Why So Serious?', year: 2008, aliases: ['dark knight', 'the dark knight'], q: 'Why So Serious Hans Zimmer Topic' },
  { key: 'batman-begins', category: 'movie', title: 'Batman Begins', themeName: 'Vespertilio', year: 2005, aliases: ['batman begins'], q: 'Vespertilio Hans Zimmer Batman Begins Topic' },
  { key: 'joker', category: 'movie', title: 'Joker', themeName: 'Bathroom Dance', year: 2019, aliases: ['joker 2019'], q: 'Bathroom Dance Hildur Gudnadottir Topic' },
  { key: 'gladiator', category: 'movie', title: 'Gladiator', themeName: 'Now We Are Free', year: 2000, aliases: ['gladiator 2000'], q: 'Now We Are Free Lisa Gerrard Topic' },
  { key: 'pirates-2', category: 'movie', title: "Pirates of the Caribbean: Dead Man's Chest", themeName: "Davy Jones", year: 2006, aliases: ['dead mans chest', 'davy jones theme'], q: 'Davy Jones Hans Zimmer Topic' },
  { key: 'hp-azkaban', category: 'movie', title: 'Harry Potter and the Prisoner of Azkaban', themeName: 'A Window to the Past', year: 2004, aliases: ['prisoner of azkaban', 'azkaban'], q: 'A Window to the Past John Williams Topic' },
  { key: 'hp-goblet', category: 'movie', title: 'Harry Potter and the Goblet of Fire', themeName: 'Hogwarts Hymn', year: 2005, aliases: ['goblet of fire'], q: 'Hogwarts Hymn Patrick Doyle Topic' },
  { key: 'lotr-rotk', category: 'movie', title: 'The Lord of the Rings: The Return of the King', themeName: 'The Return of the King', year: 2003, aliases: ['return of the king', 'lotr 3'], q: 'The Return of the King Howard Shore Topic' },
  { key: 'hobbit', category: 'movie', title: 'The Hobbit: An Unexpected Journey', themeName: 'Misty Mountains', year: 2012, aliases: ['hobbit 1', 'unexpected journey'], q: 'Misty Mountains Hobbit Topic' },
  { key: 'sw-rotj', category: 'movie', title: 'Star Wars: Return of the Jedi', themeName: 'Luke and Leia', year: 1983, aliases: ['return of the jedi', 'episode vi'], q: 'Luke and Leia John Williams Topic' },
  { key: 'sw-force', category: 'movie', title: 'Star Wars: The Force Awakens', themeName: "Rey's Theme", year: 2015, aliases: ['force awakens', 'episode vii'], q: "Rey's Theme John Williams Topic" },
  { key: 'sw-rogue', category: 'movie', title: 'Rogue One: A Star Wars Story', themeName: 'Hope', year: 2016, aliases: ['rogue one'], q: 'Hope Giacchino Rogue One Topic' },
  { key: 'jurassic-world', category: 'movie', title: 'Jurassic World', themeName: 'Welcome to Jurassic World', year: 2015, aliases: ['jurassic world 2015'], q: 'Welcome to Jurassic World Michael Giacchino Topic' },
  { key: 'et', category: 'movie', title: 'E.T. the Extra-Terrestrial', themeName: 'Flying', year: 1982, aliases: ['et', 'e.t.'], q: 'Flying E.T. John Williams Topic' },
  { key: 'jaws', category: 'movie', title: 'Jaws', themeName: 'Main Title', year: 1975, aliases: ['jaws theme'], q: 'Jaws Main Title John Williams Topic' },
  { key: 'superman', category: 'movie', title: 'Superman', themeName: 'Main Title', year: 1978, aliases: ['superman 1978', 'superman the movie'], q: 'Superman Main Title John Williams Topic' },
  { key: 'home-alone', category: 'movie', title: 'Home Alone', themeName: 'Somewhere in My Memory', year: 1990, aliases: ['home alone'], q: 'Somewhere in My Memory John Williams Topic' },
  { key: 'schindler', category: 'movie', title: "Schindler's List", themeName: "Schindler's List Theme", year: 1993, aliases: ['schindlers list'], q: "Schindler's List Theme Itzhak Perlman Topic" },
  { key: 'forrest', category: 'movie', title: 'Forrest Gump', themeName: 'Forrest Gump Suite', year: 1994, aliases: ['forrest gump'], q: 'Forrest Gump Suite Alan Silvestri Topic' },
  { key: 'up', category: 'movie', title: 'Up', themeName: 'Married Life', year: 2009, aliases: ['up pixar', 'up 2009'], q: 'Married Life Michael Giacchino Topic' },
  { key: 'wall-e', category: 'movie', title: 'WALL-E', themeName: 'Define Dancing', year: 2008, aliases: ['walle', 'wall-e'], q: 'Define Dancing Thomas Newman Topic' },
  { key: 'finding-nemo', category: 'movie', title: 'Finding Nemo', themeName: 'Nemo Egg', year: 2003, aliases: ['finding nemo'], q: 'Nemo Egg Thomas Newman Topic' },
  { key: 'incredibles', category: 'movie', title: 'The Incredibles', themeName: 'The Glory Days', year: 2004, aliases: ['incredibles'], q: 'The Glory Days Michael Giacchino Topic' },
  { key: 'ratatouille', category: 'movie', title: 'Ratatouille', themeName: 'Le Festin', year: 2007, aliases: ['ratatouille'], q: 'Le Festin Camille Topic' },
  { key: 'coco-2', category: 'movie', title: 'Coco', themeName: 'Un Poco Loco', year: 2017, aliases: ['un poco loco'], q: 'Un Poco Loco Coco Topic' },
  { key: 'frozen-2', category: 'movie', title: 'Frozen II', themeName: 'Into the Unknown', year: 2019, aliases: ['frozen 2', 'frozen ii'], q: 'Into the Unknown Idina Menzel Topic' },
  { key: 'moana-2', category: 'movie', title: 'Moana 2', themeName: 'Beyond', year: 2024, aliases: ['moana 2', 'moana two'], q: 'Beyond Auli Cravalho Moana 2 Topic' },
  { key: 'tangled', category: 'movie', title: 'Tangled', themeName: 'I See the Light', year: 2010, aliases: ['tangled', 'rapunzel'], q: 'I See the Light Tangled Topic' },
  { key: 'mulan', category: 'movie', title: 'Mulan', themeName: "I'll Make a Man Out of You", year: 1998, aliases: ['mulan 1998'], q: "I'll Make a Man Out of You Mulan Topic" },
  { key: 'beauty', category: 'movie', title: 'Beauty and the Beast', themeName: 'Beauty and the Beast', year: 1991, aliases: ['beauty and the beast 1991'], q: 'Beauty and the Beast Angela Lansbury Topic' },
  { key: 'little-mermaid-2', category: 'movie', title: 'The Little Mermaid', themeName: 'Part of Your World', year: 1989, aliases: ['part of your world'], q: 'Part of Your World Jodi Benson Topic' },
  { key: 'hercules', category: 'movie', title: 'Hercules', themeName: 'Go the Distance', year: 1997, aliases: ['hercules 1997'], q: 'Go the Distance Hercules Topic' },
  { key: 'tarzan', category: 'movie', title: 'Tarzan', themeName: "You'll Be in My Heart", year: 1999, aliases: ['tarzan 1999'], q: "You'll Be in My Heart Phil Collins Topic" },
  { key: 'pocahontas', category: 'movie', title: 'Pocahontas', themeName: 'Colors of the Wind', year: 1995, aliases: ['pocahontas'], q: 'Colors of the Wind Judy Kuhn Topic' },
  { key: 'nightmare', category: 'movie', title: 'The Nightmare Before Christmas', themeName: 'This Is Halloween', year: 1993, aliases: ['nightmare before christmas'], q: 'This Is Halloween Nightmare Before Christmas Topic' },
  { key: 'coraline', category: 'movie', title: 'Coraline', themeName: 'Exploration', year: 2009, aliases: ['coraline'], q: 'Exploration Bruno Coulais Topic' },
  { key: 'la-la-land', category: 'movie', title: 'La La Land', themeName: 'City of Stars', year: 2016, aliases: ['la la land'], q: 'City of Stars Ryan Gosling Topic' },
  { key: 'whiplash', category: 'movie', title: 'Whiplash', themeName: 'Whiplash', year: 2014, aliases: ['whiplash 2014'], q: 'Whiplash Hank Levy Topic' },
  { key: 'social-network', category: 'movie', title: 'The Social Network', themeName: 'Hand Covers Bruise', year: 2010, aliases: ['social network'], q: 'Hand Covers Bruise Reznor Ross Topic' },
  { key: 'truman', category: 'movie', title: 'The Truman Show', themeName: 'Father Kolbe’s Preaching', year: 1998, aliases: ['truman show'], q: 'Father Kolbe Preaching Burkhard Dallwitz Topic' },
  { key: 'matrix', category: 'movie', title: 'The Matrix', themeName: 'Clubbed to Death', year: 1999, aliases: ['the matrix', 'matrix 1999'], q: 'Clubbed to Death Rob Dougan Topic' },
  { key: 'pulp', category: 'movie', title: 'Pulp Fiction', themeName: 'Misirlou', year: 1994, aliases: ['pulp fiction'], q: 'Misirlou Dick Dale Topic' },
  { key: 'reservoir', category: 'movie', title: 'Reservoir Dogs', themeName: 'Little Green Bag', year: 1992, aliases: ['reservoir dogs'], q: 'Little Green Bag George Baker Topic' },
  { key: 'kill-bill', category: 'movie', title: 'Kill Bill: Vol. 1', themeName: 'Battle Without Honor or Humanity', year: 2003, aliases: ['kill bill', 'kill bill 1'], q: 'Battle Without Honor or Humanity Tomoyasu Hotei Topic' },
  { key: 'django', category: 'movie', title: 'Django Unchained', themeName: 'Django', year: 2012, aliases: ['django unchained'], q: 'Django Luis Bacalov Topic' },
  { key: 'once-upon', category: 'movie', title: 'Once Upon a Time in Hollywood', themeName: 'Brother', year: 2019, aliases: ['once upon a time in hollywood'], q: 'Brother Bill Conti Topic' },
  { key: 'grease', category: 'movie', title: 'Grease', themeName: "You're the One That I Want", year: 1978, aliases: ['grease 1978'], q: "You're the One That I Want Grease Topic" },
  { key: 'dirty-dancing', category: 'movie', title: 'Dirty Dancing', themeName: "(I've Had) The Time of My Life", year: 1987, aliases: ['dirty dancing'], q: 'The Time of My Life Bill Medley Topic' },
  { key: 'footloose', category: 'movie', title: 'Footloose', themeName: 'Footloose', year: 1984, aliases: ['footloose 1984'], q: 'Footloose Kenny Loggins Topic' },
  { key: 'top-gun-maverick', category: 'movie', title: 'Top Gun: Maverick', themeName: 'Hold My Hand', year: 2022, aliases: ['top gun maverick'], q: 'Hold My Hand Lady Gaga Topic' },
  { key: 'mission', category: 'movie', title: 'Mission: Impossible', themeName: 'Main Theme', year: 1996, aliases: ['mission impossible', 'mi 1996'], q: 'Mission Impossible Theme Lalo Schifrin Topic' },
  { key: 'bourne', category: 'movie', title: 'The Bourne Identity', themeName: 'Extreme Ways', year: 2002, aliases: ['bourne identity'], q: 'Extreme Ways Moby Topic' },
  { key: 'john-wick', category: 'movie', title: 'John Wick', themeName: 'Killing Strangers', year: 2014, aliases: ['john wick 2014'], q: 'Killing Strangers Marilyn Manson Topic' },
  { key: 'mad-max', category: 'movie', title: 'Mad Max: Fury Road', themeName: 'Brothers in Arms', year: 2015, aliases: ['fury road', 'mad max fury road'], q: 'Brothers in Arms Junkie XL Topic' },
  { key: 'blade-runner', category: 'movie', title: 'Blade Runner', themeName: 'Memories of Green', year: 1982, aliases: ['blade runner 1982'], q: 'Memories of Green Vangelis Topic' },
  { key: 'blade-runner-2049', category: 'movie', title: 'Blade Runner 2049', themeName: '2049', year: 2017, aliases: ['blade runner 2049'], q: '2049 Hans Zimmer Benjamin Wallfisch Topic' },
  { key: 'arrival', category: 'movie', title: 'Arrival', themeName: 'Heptapod B', year: 2016, aliases: ['arrival 2016'], q: 'Heptapod B Johann Johannsson Topic' },
  { key: 'gravity', category: 'movie', title: 'Gravity', themeName: 'Gravity', year: 2013, aliases: ['gravity 2013'], q: 'Gravity Steven Price Topic' },
  { key: 'gravity-not', category: 'movie', title: 'The Grand Budapest Hotel', themeName: 'Canto at Gabelmeisters Peak', year: 2014, aliases: ['grand budapest hotel'], q: 'Canto at Gabelmeisters Peak Alexandre Desplat Topic' },
  { key: 'moonrise', category: 'movie', title: 'Moonrise Kingdom', themeName: 'The Young Person’s Guide', year: 2012, aliases: ['moonrise kingdom'], q: 'Young Persons Guide Britten Moonrise Topic' },
  { key: 'royal-tenenbaums', category: 'movie', title: 'The Royal Tenenbaums', themeName: 'These Days', year: 2001, aliases: ['royal tenenbaums'], q: 'These Days Nico Topic' },
  { key: 'almost-famous', category: 'movie', title: 'Almost Famous', themeName: 'Tiny Dancer', year: 2000, aliases: ['almost famous'], q: 'Tiny Dancer Elton John Topic' },
  { key: 'almost-famous-skip', category: 'movie', title: 'School of Rock', themeName: 'School of Rock', year: 2003, aliases: ['school of rock'], q: 'School of Rock Jack Black Topic' },
  { key: 'wizard', category: 'movie', title: 'The Wizard of Oz', themeName: 'Over the Rainbow', year: 1939, aliases: ['wizard of oz'], q: 'Over the Rainbow Judy Garland Topic' },
  { key: 'sound-music', category: 'movie', title: 'The Sound of Music', themeName: 'Do-Re-Mi', year: 1965, aliases: ['sound of music'], q: 'Do-Re-Mi Sound of Music Topic' },
  { key: 'west-side', category: 'movie', title: 'West Side Story', themeName: 'America', year: 1961, aliases: ['west side story 1961'], q: 'America West Side Story Topic' },
  { key: 'chicago', category: 'movie', title: 'Chicago', themeName: 'Cell Block Tango', year: 2002, aliases: ['chicago 2002'], q: 'Cell Block Tango Chicago Topic' },
  { key: 'les-mis', category: 'movie', title: 'Les Misérables', themeName: 'I Dreamed a Dream', year: 2012, aliases: ['les miserables 2012'], q: 'I Dreamed a Dream Anne Hathaway Topic' },
  { key: 'wicked', category: 'movie', title: 'Wicked', themeName: 'Defying Gravity', year: 2024, aliases: ['wicked 2024', 'wicked part one'], q: 'Defying Gravity Cynthia Erivo Topic' },
  { key: 'wonka', category: 'movie', title: 'Wonka', themeName: 'A World of Your Own', year: 2023, aliases: ['wonka 2023'], q: 'A World of Your Own Timothee Chalamet Topic' },
  { key: 'elvis', category: 'movie', title: 'Elvis', themeName: 'Vegas', year: 2022, aliases: ['elvis 2022'], q: 'Vegas Elvis Movie Topic' },
  { key: 'bohemian', category: 'movie', title: 'Bohemian Rhapsody', themeName: 'Bohemian Rhapsody', year: 2018, aliases: ['bohemian rhapsody movie'], q: 'Bohemian Rhapsody Queen Topic' },
  { key: 'rocketman', category: 'movie', title: 'Rocketman', themeName: 'Rocket Man', year: 2019, aliases: ['rocketman 2019'], q: 'Rocket Man Elton John Topic' },

  // Games
  { key: 'botw', category: 'game', title: 'The Legend of Zelda: Breath of the Wild', themeName: 'Main Theme', year: 2017, aliases: ['botw', 'breath of the wild'], q: 'Breath of the Wild Main Theme Topic' },
  { key: 'totk', category: 'game', title: 'The Legend of Zelda: Tears of the Kingdom', themeName: 'Main Theme', year: 2023, aliases: ['totk', 'tears of the kingdom'], q: 'Tears of the Kingdom Main Theme Topic' },
  { key: 'oot', category: 'game', title: 'The Legend of Zelda: Ocarina of Time', themeName: 'Title Theme', year: 1998, aliases: ['ocarina of time', 'oot'], q: 'Ocarina of Time Title Theme Topic' },
  { key: 'mm', category: 'game', title: 'The Legend of Zelda: Majora’s Mask', themeName: 'Clock Town', year: 2000, aliases: ['majora', 'majoras mask'], q: 'Clock Town Majora Mask Topic' },
  { key: 'tp', category: 'game', title: 'The Legend of Zelda: Twilight Princess', themeName: 'Hyrule Field', year: 2006, aliases: ['twilight princess'], q: 'Hyrule Field Twilight Princess Topic' },
  { key: 'ww', category: 'game', title: 'The Legend of Zelda: The Wind Waker', themeName: 'The Great Sea', year: 2002, aliases: ['wind waker'], q: 'The Great Sea Wind Waker Topic' },
  { key: 'ss', category: 'game', title: 'The Legend of Zelda: Skyward Sword', themeName: 'Ballad of the Goddess', year: 2011, aliases: ['skyward sword'], q: 'Ballad of the Goddess Topic' },
  { key: 'mario-odyssey', category: 'game', title: 'Super Mario Odyssey', themeName: 'Jump Up, Super Star!', year: 2017, aliases: ['mario odyssey', 'super mario odyssey'], q: 'Jump Up Super Star Super Mario Odyssey Topic' },
  { key: 'mario-galaxy', category: 'game', title: 'Super Mario Galaxy', themeName: 'Gusty Garden Galaxy', year: 2007, aliases: ['mario galaxy', 'gusty garden'], q: 'Gusty Garden Galaxy Topic' },
  { key: 'mario-64', category: 'game', title: 'Super Mario 64', themeName: 'Dire Dire Docks', year: 1996, aliases: ['mario 64', 'super mario 64'], q: 'Dire Dire Docks Topic' },
  { key: 'smo-cascade', category: 'game', title: 'Super Mario Odyssey', themeName: 'Cascade Kingdom', year: 2017, aliases: ['cascade kingdom'], q: 'Cascade Kingdom Super Mario Odyssey Topic' },
  { key: 'smash', category: 'game', title: 'Super Smash Bros. Ultimate', themeName: 'Lifelight', year: 2018, aliases: ['smash ultimate', 'ssbu'], q: 'Lifelight Super Smash Bros Topic' },
  { key: 'pokemon-rb', category: 'game', title: 'Pokémon Red and Blue', themeName: 'Title Screen', year: 1996, aliases: ['pokemon red', 'pokemon blue'], q: 'Pokemon Red Blue Title Screen Topic' },
  { key: 'pokemon-gold', category: 'game', title: 'Pokémon Gold and Silver', themeName: 'National Park', year: 1999, aliases: ['pokemon gold', 'pokemon silver'], q: 'National Park Pokemon Gold Silver Topic' },
  { key: 'ff7-prelude', category: 'game', title: 'Final Fantasy VII', themeName: 'Prelude', year: 1997, aliases: ['ff7 prelude'], q: 'Prelude Final Fantasy VII Topic' },
  { key: 'ff10', category: 'game', title: 'Final Fantasy X', themeName: 'To Zanarkand', year: 2001, aliases: ['ffx', 'final fantasy 10'], q: 'To Zanarkand Final Fantasy X Topic' },
  { key: 'ff14', category: 'game', title: 'Final Fantasy XIV', themeName: 'Answers', year: 2013, aliases: ['ff14', 'ffxiv', 'a realm reborn'], q: 'Answers Final Fantasy XIV Topic' },
  { key: 'ff15', category: 'game', title: 'Final Fantasy XV', themeName: 'Stand By Me', year: 2016, aliases: ['ff15', 'ffxv', 'final fantasy 15'], q: 'Stand By Me Florence Final Fantasy XV Topic' },
  { key: 'kh2', category: 'game', title: 'Kingdom Hearts II', themeName: 'Sanctuary', year: 2005, aliases: ['kh2', 'kingdom hearts 2'], q: 'Sanctuary Utada Hikaru Topic' },
  { key: 'persona-4', category: 'game', title: 'Persona 4', themeName: 'Reach Out To The Truth', year: 2008, aliases: ['p4', 'persona 4'], q: 'Reach Out To The Truth Persona 4 Topic' },
  { key: 'persona-3', category: 'game', title: 'Persona 3', themeName: 'Mass Destruction', year: 2006, aliases: ['p3', 'persona 3'], q: 'Mass Destruction Persona 3 Topic' },
  { key: 'chrono', category: 'game', title: 'Chrono Trigger', themeName: 'Corridors of Time', year: 1995, aliases: ['chrono trigger'], q: 'Corridors of Time Chrono Trigger Topic' },
  { key: 'chrono-cross', category: 'game', title: 'Chrono Cross', themeName: 'Time of the Dreamwatch', year: 1999, aliases: ['chrono cross'], q: 'Time of the Dreamwatch Chrono Cross Topic' },
  { key: 'xenoblade', category: 'game', title: 'Xenoblade Chronicles', themeName: 'Engage the Enemy', year: 2010, aliases: ['xenoblade', 'xenoblade chronicles'], q: 'Engage the Enemy Xenoblade Topic' },
  { key: 'xenoblade-2', category: 'game', title: 'Xenoblade Chronicles 2', themeName: 'Battle!!', year: 2017, aliases: ['xenoblade 2'], q: 'Battle!! Xenoblade Chronicles 2 Topic' },
  { key: 'nier', category: 'game', title: 'NieR', themeName: 'Grandma', year: 2010, aliases: ['nier gestalt', 'nier replicant'], q: 'Grandma Destruction NieR Topic' },
  { key: 'sekiro', category: 'game', title: 'Sekiro: Shadows Die Twice', themeName: 'Sekiro', year: 2019, aliases: ['sekiro'], q: 'Sekiro Shadows Die Twice Theme Topic' },
  { key: 'elden', category: 'game', title: 'Elden Ring', themeName: 'Elden Ring', year: 2022, aliases: ['elden ring'], q: 'Elden Ring Main Theme Topic' },
  { key: 'bloodborne', category: 'game', title: 'Bloodborne', themeName: 'The Night Unfurls', year: 2015, aliases: ['bloodborne'], q: 'The Night Unfurls Bloodborne Topic' },
  { key: 'ds3', category: 'game', title: 'Dark Souls III', themeName: 'Epilogue', year: 2016, aliases: ['dark souls 3', 'ds3'], q: 'Epilogue Dark Souls III Topic' },
  { key: 'ds1', category: 'game', title: 'Dark Souls', themeName: 'Firelink Shrine', year: 2011, aliases: ['dark souls 1', 'ds1'], q: 'Firelink Shrine Dark Souls Topic' },
  { key: 'witcher3', category: 'game', title: 'The Witcher 3: Wild Hunt', themeName: 'The Wolven Storm', year: 2015, aliases: ['witcher 3', 'wild hunt'], q: 'The Wolven Storm Priscilla Topic' },
  { key: 'witcher3-hunt', category: 'game', title: 'The Witcher 3: Wild Hunt', themeName: 'Hunt or Be Hunted', year: 2015, aliases: ['witcher 3 hunt'], q: 'Hunt or Be Hunted Witcher 3 Topic' },
  { key: 'rdr1', category: 'game', title: 'Red Dead Redemption', themeName: 'Far Away', year: 2010, aliases: ['rdr', 'red dead redemption 1'], q: 'Far Away Jose Gonzalez Topic' },
  { key: 'gtav', category: 'game', title: 'Grand Theft Auto V', themeName: 'Welcome to Los Santos', year: 2013, aliases: ['gta 5', 'gta v'], q: 'Welcome to Los Santos Oh No Topic' },
  { key: 'gta-sa', category: 'game', title: 'Grand Theft Auto: San Andreas', themeName: 'Grove Street', year: 2004, aliases: ['gta sa', 'san andreas'], q: 'Grove Street San Andreas Topic' },
  { key: 'last-of-us-left', category: 'game', title: 'The Last of Us Part II', themeName: 'It Can’t Last', year: 2020, aliases: ['tlou2', 'last of us 2', 'last of us part 2'], q: 'It Cannot Last Gustavo Santaolalla Topic' },
  { key: 'uncharted', category: 'game', title: 'Uncharted 2: Among Thieves', themeName: 'Nate’s Theme', year: 2009, aliases: ['uncharted 2'], q: 'Nates Theme Greg Edmonson Topic' },
  { key: 'gow-ragnarok', category: 'game', title: 'God of War Ragnarök', themeName: 'God of War Ragnarök', year: 2022, aliases: ['gow ragnarok', 'ragnarok'], q: 'God of War Ragnarok Bear McCreary Topic' },
  { key: 'horizon', category: 'game', title: 'Horizon Zero Dawn', themeName: 'Aloy’s Theme', year: 2017, aliases: ['horizon zero dawn', 'hzd'], q: 'Aloys Theme Horizon Zero Dawn Topic' },
  { key: 'spider-game', category: 'game', title: 'Marvel’s Spider-Man', themeName: 'Spider-Man', year: 2018, aliases: ['spider-man ps4', 'marvels spider-man'], q: 'Spider-Man John Paesano Topic' },
  { key: 'ghost', category: 'game', title: 'Ghost of Tsushima', themeName: 'The Way of the Ghost', year: 2020, aliases: ['ghost of tsushima'], q: 'The Way of the Ghost Ilan Eshkeri Topic' },
  { key: 'hades', category: 'game', title: 'Hades', themeName: 'Out of Tartarus', year: 2020, aliases: ['hades game'], q: 'Out of Tartarus Hades Darren Korb Topic' },
  { key: 'hades-2', category: 'game', title: 'Hades II', themeName: 'Death to Chronos', year: 2024, aliases: ['hades 2'], q: 'Death to Chronos Hades II Topic' },
  { key: 'celeste-2', category: 'game', title: 'Celeste', themeName: 'Reach for the Summit', year: 2018, aliases: ['reach for the summit'], q: 'Reach for the Summit Lena Raine Topic' },
  { key: 'undertale-2', category: 'game', title: 'Undertale', themeName: 'Heartache', year: 2015, aliases: ['heartache undertale'], q: 'Heartache Undertale Toby Fox Topic' },
  { key: 'deltarune-2', category: 'game', title: 'Deltarune Chapter 1', themeName: 'The World Revolving', year: 2018, aliases: ['world revolving'], q: 'The World Revolving Deltarune Topic' },
  { key: 'hollow', category: 'game', title: 'Hollow Knight', themeName: 'Hornet', year: 2017, aliases: ['hollow knight hornet'], q: 'Hornet Hollow Knight Christopher Larkin Topic' },
  { key: 'silksong', category: 'game', title: 'Hollow Knight: Silksong', themeName: 'Lace', year: 2025, aliases: ['silksong'], q: 'Lace Hollow Knight Silksong Topic' },
  { key: 'ori', category: 'game', title: 'Ori and the Blind Forest', themeName: 'Resting Grounds', year: 2015, aliases: ['ori blind forest'], q: 'Resting Grounds Ori Blind Forest Topic' },
  { key: 'ori-2', category: 'game', title: 'Ori and the Will of the Wisps', themeName: 'Main Theme', year: 2020, aliases: ['ori will of the wisps'], q: 'Ori Will of the Wisps Main Theme Topic' },
  { key: 'outer-wilds', category: 'game', title: 'Outer Wilds', themeName: 'Travelers', year: 2019, aliases: ['outer wilds'], q: 'Travelers Outer Wilds Topic' },
  { key: 'outer-wilds-2', category: 'game', title: 'Outer Wilds', themeName: 'Timber Hearth', year: 2019, aliases: ['timber hearth'], q: 'Timber Hearth Outer Wilds Topic' },
  { key: 'stardew', category: 'game', title: 'Stardew Valley', themeName: 'Spring (The Valley Comes Alive)', year: 2016, aliases: ['stardew valley'], q: 'Spring The Valley Comes Alive ConcernedApe Topic' },
  { key: 'animal-crossing', category: 'game', title: 'Animal Crossing: New Horizons', themeName: 'Title Theme', year: 2020, aliases: ['new horizons', 'acnh'], q: 'Animal Crossing New Horizons Title Theme Topic' },
  { key: 'splatoon', category: 'game', title: 'Splatoon 2', themeName: 'Now or Never!', year: 2017, aliases: ['splatoon 2'], q: 'Now or Never Splatoon 2 Topic' },
  { key: 'splatoon-3', category: 'game', title: 'Splatoon 3', themeName: 'Now or Never!', year: 2022, aliases: ['splatoon 3'], q: 'Now or Never Splatoon 3 Topic' },
  { key: 'kirby', category: 'game', title: 'Kirby Super Star', themeName: 'Gourmet Race', year: 1996, aliases: ['kirby super star', 'gourmet race'], q: 'Gourmet Race Kirby Topic' },
  { key: 'metroid', category: 'game', title: 'Super Metroid', themeName: 'Theme of Super Metroid', year: 1994, aliases: ['super metroid'], q: 'Theme of Super Metroid Topic' },
  { key: 'metroid-dread', category: 'game', title: 'Metroid Dread', themeName: 'Dread', year: 2021, aliases: ['metroid dread'], q: 'Metroid Dread Main Theme Topic' },
  { key: 'donkey-kong', category: 'game', title: 'Donkey Kong Country', themeName: 'Aquatic Ambience', year: 1994, aliases: ['dkc', 'donkey kong country'], q: 'Aquatic Ambience Donkey Kong Country Topic' },
  { key: 'star-fox', category: 'game', title: 'Star Fox 64', themeName: 'Corneria', year: 1997, aliases: ['star fox 64', 'lylat wars'], q: 'Corneria Star Fox 64 Topic' },
  { key: 'f-zero', category: 'game', title: 'F-Zero', themeName: 'Mute City', year: 1990, aliases: ['fzero', 'f-zero', 'mute city'], q: 'Mute City F-Zero Topic' },
  { key: 'earthbound', category: 'game', title: 'EarthBound', themeName: 'Pollyanna', year: 1994, aliases: ['earthbound', 'mother 2'], q: 'Pollyanna EarthBound Topic' },
  { key: 'mgs1', category: 'game', title: 'Metal Gear Solid', themeName: 'Encounter', year: 1998, aliases: ['mgs1', 'metal gear solid 1'], q: 'Encounter Metal Gear Solid Topic' },
  { key: 'mgs4', category: 'game', title: 'Metal Gear Solid 4', themeName: 'Love Theme', year: 2008, aliases: ['mgs4'], q: 'Love Theme Metal Gear Solid 4 Topic' },
  { key: 're4', category: 'game', title: 'Resident Evil 4', themeName: 'Save Theme', year: 2005, aliases: ['re4', 'resident evil 4'], q: 'Save Theme Resident Evil 4 Topic' },
  { key: 're2', category: 'game', title: 'Resident Evil 2', themeName: 'The Front Hall', year: 1998, aliases: ['re2', 'resident evil 2'], q: 'The Front Hall Resident Evil 2 Topic' },
  { key: 'silent-hill', category: 'game', title: 'Silent Hill 2', themeName: 'Theme of Laura', year: 2001, aliases: ['silent hill 2'], q: 'Theme of Laura Silent Hill 2 Topic' },
  { key: 'bioshock', category: 'game', title: 'BioShock', themeName: 'Cohen’s Masterpiece', year: 2007, aliases: ['bioshock'], q: 'Cohen Masterpiece BioShock Topic' },
  { key: 'halflife', category: 'game', title: 'Half-Life 2', themeName: 'Hazardous Environments', year: 2004, aliases: ['hl2', 'half life 2'], q: 'Hazardous Environments Half-Life 2 Topic' },
  { key: 'portal-2', category: 'game', title: 'Portal 2', themeName: 'Want You Gone', year: 2011, aliases: ['portal 2', 'want you gone'], q: 'Want You Gone Portal 2 Topic' },
  { key: 'tf2', category: 'game', title: 'Team Fortress 2', themeName: 'Team Fortress 2', year: 2007, aliases: ['tf2'], q: 'Team Fortress 2 Main Theme Topic' },
  { key: 'overwatch', category: 'game', title: 'Overwatch', themeName: 'Overwatch Theme', year: 2016, aliases: ['overwatch 1'], q: 'Overwatch Theme Derek Duke Topic' },
  { key: 'wow', category: 'game', title: 'World of Warcraft', themeName: 'Taverns', year: 2004, aliases: ['wow', 'world of warcraft'], q: 'Taverns World of Warcraft Topic' },
  { key: 'wow-legion', category: 'game', title: 'World of Warcraft: Legion', themeName: 'The Last Guardian', year: 2016, aliases: ['wow legion'], q: 'The Last Guardian Legion Topic' },
  { key: 'diablo', category: 'game', title: 'Diablo II', themeName: 'Wilderness', year: 2000, aliases: ['diablo 2', 'd2'], q: 'Wilderness Diablo II Topic' },
  { key: 'starcraft', category: 'game', title: 'StarCraft', themeName: 'Terran 1', year: 1998, aliases: ['starcraft 1', 'terran theme'], q: 'Terran 1 StarCraft Topic' },
  { key: 'mass-effect', category: 'game', title: 'Mass Effect', themeName: 'Uncharted Worlds', year: 2007, aliases: ['mass effect 1'], q: 'Uncharted Worlds Mass Effect Topic' },
  { key: 'mass-effect-2', category: 'game', title: 'Mass Effect 2', themeName: 'The Illusive Man', year: 2010, aliases: ['mass effect 2', 'me2'], q: 'The Illusive Man Mass Effect 2 Topic' },
  { key: 'destiny', category: 'game', title: 'Destiny', themeName: 'The Traveler’s Dream', year: 2014, aliases: ['destiny 1'], q: "The Traveler's Dream Destiny Topic" },
  { key: 'destiny-2', category: 'game', title: 'Destiny 2', themeName: 'Journey', year: 2017, aliases: ['destiny 2'], q: 'Journey Destiny 2 Topic' },
  { key: 'halo-infinite', category: 'game', title: 'Halo Infinite', themeName: 'Infinite', year: 2021, aliases: ['halo infinite'], q: 'Infinite Halo Infinite Topic' },
  { key: 'halo-odst', category: 'game', title: 'Halo 3: ODST', themeName: 'Overture', year: 2009, aliases: ['odst', 'halo odst'], q: 'Overture Halo 3 ODST Topic' },
  { key: 'doom-eternal', category: 'game', title: 'DOOM Eternal', themeName: 'The Only Thing They Fear Is You', year: 2020, aliases: ['doom eternal'], q: 'The Only Thing They Fear Is You Topic' },
  { key: 'doom-2', category: 'game', title: 'DOOM (2016)', themeName: 'BFG Division', year: 2016, aliases: ['bfg division'], q: 'BFG Division Mick Gordon Topic' },
  { key: 'cuphead-2', category: 'game', title: 'Cuphead', themeName: 'Floral Fury', year: 2017, aliases: ['floral fury'], q: 'Floral Fury Cuphead Topic' },
  { key: 'minecraft-2', category: 'game', title: 'Minecraft', themeName: 'Wet Hands', year: 2011, aliases: ['wet hands'], q: 'Wet Hands C418 Topic' },
  { key: 'minecraft-3', category: 'game', title: 'Minecraft', themeName: 'Subwoofer Lullaby', year: 2011, aliases: ['subwoofer lullaby'], q: 'Subwoofer Lullaby C418 Topic' },
  { key: 'skyrim-2', category: 'game', title: 'The Elder Scrolls V: Skyrim', themeName: 'Secunda', year: 2011, aliases: ['secunda'], q: 'Secunda Jeremy Soule Topic' },
  { key: 'oblivion', category: 'game', title: 'The Elder Scrolls IV: Oblivion', themeName: 'Harvest Dawn', year: 2006, aliases: ['oblivion', 'tes iv'], q: 'Harvest Dawn Oblivion Topic' },
  { key: 'morrowind', category: 'game', title: 'The Elder Scrolls III: Morrowind', themeName: 'Nerevar Rising', year: 2002, aliases: ['morrowind', 'tes iii'], q: 'Nerevar Rising Morrowind Topic' },
]

async function main() {
  const pending = queries.filter((item) => !existing[item.key])
  console.log(`pending ${pending.length} / ${queries.length}`)
  const queue = [...pending]
  const workers = Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const item = queue.shift()
      if (!item) return
      try {
        const hit = await findOne(item.q)
        existing[item.key] = { ...item, hit }
        writeFileSync(OUT, JSON.stringify(existing, null, 2))
        console.log(hit ? `OK ${item.key} ${hit.youtubeId} | ${hit.author} | ${hit.title}` : `MISS ${item.key}`)
      } catch (err) {
        console.log(`ERR ${item.key} ${err.message}`)
        await new Promise((r) => setTimeout(r, 2000))
      }
      await new Promise((r) => setTimeout(r, 200))
    }
  })
  await Promise.all(workers)
}

main()
