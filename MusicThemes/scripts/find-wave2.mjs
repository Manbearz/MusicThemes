import { readFileSync, writeFileSync, existsSync } from 'node:fs'

async function search(query) {
  const html = await fetch(
    `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
    { headers: { 'accept-language': 'en-US,en;q=0.9' } },
  ).then((r) => r.text())
  return [...new Set([...html.matchAll(/watch\?v=([a-zA-Z0-9_-]{11})/g)].map((m) => m[1]))].slice(0, 6)
}

function isOfficial(author = '', title = '') {
  if (/karaoke|cover|8-bit|remix|hour |fan.?made|from "/i.test(title)) return false
  if (/Geek Music|TV Theme|Theme Band|Miura Jam|Studio Yuraki|8-Bit|Video Game Players|Vmak /i.test(author)) {
    return false
  }
  return / - Topic$/.test(author) || /VEVO/i.test(author) || /WaterTower|MarvelMusic|DisneyMusic|Atlantic Records|Xbox|PlayStation|Square Enix|Aniplex|Toho/i.test(author)
}

async function findOne(query) {
  for (const id of await search(query)) {
    const res = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`)
    if (!res.ok) continue
    const info = await res.json()
    if (isOfficial(info.author_name, info.title)) {
      return { youtubeId: id, title: info.title, author: info.author_name }
    }
  }
  return null
}

const OUT = new URL('./found-wave2.json', import.meta.url)
const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {}

const queries = [
  // Anime unique
  { key: 'cardcaptor', category: 'anime', title: 'Cardcaptor Sakura', themeName: 'Catch You Catch Me', year: 1998, aliases: ['cardcaptor sakura'], q: 'Catch You Catch Me Cardcaptor Sakura Topic' },
  { key: 'fruits-basket', category: 'anime', title: 'Fruits Basket', themeName: 'For Fruits Basket', year: 2001, aliases: ['fruits basket'], q: 'For Fruits Basket Ritsuko Okazaki Topic' },
  { key: 'ouran', category: 'anime', title: 'Ouran High School Host Club', themeName: 'Sakura Kiss', year: 2006, aliases: ['ouran', 'host club'], q: 'Sakura Kiss Chieko Kawabe Topic' },
  { key: 'nana', category: 'anime', title: 'NANA', themeName: 'Rose', year: 2006, aliases: ['nana anime'], q: 'Rose ANNA TSUCHIYA inspi NANA Topic' },
  { key: 'beck', category: 'anime', title: 'BECK: Mongolian Chop Squad', themeName: 'Above the Clouds', year: 2004, aliases: ['beck mongolian'], q: 'Above the Clouds BECK Topic' },
  { key: 'noragami', category: 'anime', title: 'Noragami', themeName: 'Goya no Machiawase', year: 2014, aliases: ['noragami'], q: 'Goya no Machiawase Hello Sleepwalkers Topic' },
  { key: 'soul-eater', category: 'anime', title: 'Soul Eater', themeName: 'Resonance', year: 2008, aliases: ['soul eater'], q: 'Resonance T.M.Revolution Topic' },
  { key: 'blue-exorcist', category: 'anime', title: 'Blue Exorcist', themeName: 'CORE PRIDE', year: 2011, aliases: ['ao no exorcist', 'blue exorcist'], q: 'CORE PRIDE UVERworld Topic' },
  { key: 'durarara', category: 'anime', title: 'Durarara!!', themeName: 'Complication', year: 2010, aliases: ['durarara'], q: 'Complication Rookiez is Punkd Topic' },
  { key: 'hyouka', category: 'anime', title: 'Hyouka', themeName: 'Yasashisa no Riyuu', year: 2012, aliases: ['hyouka'], q: 'Yasashisa no Riyuu ChouCho Topic' },
  { key: 'erased-ed', category: 'anime', title: 'Erased', themeName: 'Sore wa Chiisana Hikari no Youna', year: 2016, aliases: ['erased ed'], q: 'Sore wa Chiisana Hikari no Youna Sayuri Topic' },
  { key: 'to-your-eternity', category: 'anime', title: 'To Your Eternity', themeName: 'PinocchioP', year: 2021, aliases: ['fumetsu no anata e'], q: 'PinocchioP To Your Eternity Topic' },
  { key: 'ranking-of-kings', category: 'anime', title: 'Ranking of Kings', themeName: 'BOY', year: 2021, aliases: ['ousama ranking'], q: 'BOY King Gnu Ranking of Kings Topic' },
  { key: 'odd-taxi', category: 'anime', title: 'Odd Taxi', themeName: 'ODDTAXI', year: 2021, aliases: ['odd taxi'], q: 'ODDTAXI Skirt and PUNPEE Topic' },
  { key: 'komi', category: 'anime', title: "Komi Can't Communicate", themeName: 'Cinderella', year: 2021, aliases: ['komi san', 'komi cant communicate'], q: 'Cinderella Cidergirl Topic' },
  { key: 'dress-up', category: 'anime', title: 'My Dress-Up Darling', themeName: 'Sansan', year: 2022, aliases: ['sono bisque doll', 'dress up darling'], q: 'Sansan HoneyWorks Topic' },
  { key: 'quintuplets', category: 'anime', title: 'The Quintessential Quintuplets', themeName: 'Gotoubun no Kimochi', year: 2019, aliases: ['gotoubun', 'quintessential quintuplets'], q: 'Gotoubun no Kimochi Nakano-ke no Itsutsugo Topic' },
  { key: 'wotakoi', category: 'anime', title: 'Wotakoi: Love Is Hard for Otaku', themeName: 'Fiction', year: 2018, aliases: ['wotakoi'], q: 'Fiction sumika Topic' },
  { key: 'ghost-shell', category: 'anime', title: 'Ghost in the Shell: Stand Alone Complex', themeName: 'inner universe', year: 2002, aliases: ['gitssac', 'stand alone complex'], q: 'inner universe Origa Topic' },
  { key: 'lain', category: 'anime', title: 'Serial Experiments Lain', themeName: 'Duvet', year: 1998, aliases: ['lain', 'serial experiments lain'], q: 'Duvet Bôa Topic' },
  { key: 'flcl', category: 'anime', title: 'FLCL', themeName: 'Ride on Shooting Star', year: 2000, aliases: ['fooly cooly', 'flcl'], q: 'Ride on Shooting Star the pillows Topic' },
  { key: 'gurren-2', category: 'anime', title: 'Gurren Lagann', themeName: 'Sorairo Days', year: 2007, aliases: ['gurren lagann', 'ttgl'], q: 'Sorairo Days Shoko Nakagawa Topic' },
  { key: 'black-clover-2', category: 'anime', title: 'Black Clover', themeName: 'Black Rover', year: 2018, aliases: ['black clover'], q: 'Black Rover Vickeblanka Topic' },
  { key: 'tokyo-rev', category: 'anime', title: 'Tokyo Revengers', themeName: 'Cry Baby', year: 2021, aliases: ['tokyo revengers'], q: 'Cry Baby Official HIGE DANdism Topic' },
  { key: 'jigokuraku', category: 'anime', title: "Hell's Paradise", themeName: 'Wozwald', year: 2023, aliases: ['jigokuraku'], q: 'Wozwald Tatsuya Kitani Topic' },
  { key: 'made-abyss', category: 'anime', title: 'Made in Abyss', themeName: 'Deep in Abyss', year: 2017, aliases: ['made in abyss'], q: 'Deep in Abyss Miyu Tomita Topic' },
  { key: 'overlord-2', category: 'anime', title: 'Overlord', themeName: 'Clattanoia', year: 2015, aliases: ['overlord'], q: 'Clattanoia OxT Topic' },
  { key: 'aot-my-war', category: 'anime', title: 'Attack on Titan', themeName: 'My War', year: 2020, aliases: ['boku no sensou', 'aot s4'], q: 'Boku no Sensou Shinsei Kamattechan Topic' },
  { key: 'mha-odd', category: 'anime', title: 'My Hero Academia', themeName: 'Odd Future', year: 2018, aliases: ['mha odd future'], q: 'Odd Future UVERworld Topic' },
  { key: 'jjk-ao', category: 'anime', title: 'Jujutsu Kaisen', themeName: 'Ao no Sumika', year: 2023, aliases: ['ao no sumika'], q: 'Ao no Sumika Kitani Tatsuya Topic' },
  { key: 'ds-homura', category: 'anime', title: 'Demon Slayer: Kimetsu no Yaiba', themeName: 'Homura', year: 2020, aliases: ['homura aimer', 'mugen train'], q: 'Homura Aimer Topic' },
  { key: 'op-brand', category: 'anime', title: 'One Piece', themeName: 'Brand New World', year: 2004, aliases: ['one piece brand new world'], q: 'Brand New World D-51 Topic' },
  { key: 'naruto-haruka', category: 'anime', title: 'Naruto Shippuden', themeName: 'Haruka Kanata', year: 2002, aliases: ['haruka kanata'], q: 'Haruka Kanata Asian Kung-Fu Generation Topic' },
  { key: 'dbz-power', category: 'anime', title: 'Dragon Ball Z', themeName: 'We Gotta Power', year: 1993, aliases: ['we gotta power'], q: 'We Gotta Power Dragon Ball Z Topic' },
  { key: 'eva-komm', category: 'anime', title: 'Neon Genesis Evangelion', themeName: 'Komm, süsser Tod', year: 1997, aliases: ['komm susser tod', 'end of evangelion'], q: 'Komm susser Tod Evangelion Topic' },
  { key: 'ponyo', category: 'anime', title: 'Ponyo', themeName: 'Ponyo on the Cliff by the Sea', year: 2008, aliases: ['gake no ue no ponyo'], q: 'Ponyo on the Cliff by the Sea Topic' },
  { key: 'arrietty', category: 'anime', title: 'The Secret World of Arrietty', themeName: 'Arrietty’s Song', year: 2010, aliases: ['arrietty', 'karigurashi'], q: 'Arrietty Song Cecile Corbel Topic' },
  { key: 'wind-rises', category: 'anime', title: 'The Wind Rises', themeName: 'Hikoukigumo', year: 2013, aliases: ['kaze tachinu', 'the wind rises'], q: 'Hikoukigumo Yumi Matsutoya Topic' },
  { key: 'boy-heron', category: 'anime', title: 'The Boy and the Heron', themeName: 'Spinning Globe', year: 2023, aliases: ['kimitachi wa do', 'boy and the heron'], q: 'Spinning Globe Kenshi Yonezu Topic' },
  { key: 'paprika', category: 'anime', title: 'Paprika', themeName: 'The Girl in Byakkoya', year: 2006, aliases: ['paprika 2006'], q: 'The Girl in Byakkoya Paprika Topic' },
  { key: 'perfect-blue', category: 'anime', title: 'Perfect Blue', themeName: 'Angel of Love', year: 1997, aliases: ['perfect blue'], q: 'Angel of Love Perfect Blue Topic' },

  // Movie extras + unique
  { key: 'encanto-2', category: 'movie', title: 'Encanto', themeName: 'Surface Pressure', year: 2021, aliases: ['surface pressure'], q: 'Surface Pressure Jessica Darrow Topic' },
  { key: 'frozen-snowman', category: 'movie', title: 'Frozen', themeName: 'Do You Want to Build a Snowman?', year: 2013, aliases: ['do you want to build a snowman'], q: 'Do You Want to Build a Snowman Kristen Bell Topic' },
  { key: 'lion-wait', category: 'movie', title: 'The Lion King', themeName: "I Just Can't Wait to Be King", year: 1994, aliases: ['i just cant wait to be king'], q: "I Just Can't Wait to Be King Jason Weaver Topic" },
  { key: 'aladdin-1992', category: 'movie', title: 'Aladdin (1992)', themeName: 'A Whole New World', year: 1992, aliases: ['aladdin 1992'], q: 'A Whole New World Brad Kane Lea Salonga Topic' },
  { key: 'tangled-2', category: 'movie', title: 'Tangled', themeName: 'I See the Light', year: 2010, aliases: ['tangled', 'rapunzel'], q: 'I See the Light Mandy Moore Zachary Levi Topic' },
  { key: 'frog', category: 'movie', title: 'The Princess and the Frog', themeName: 'Almost There', year: 2009, aliases: ['princess and the frog'], q: 'Almost There Anika Noni Rose Topic' },
  { key: 'zootopia', category: 'movie', title: 'Zootopia', themeName: 'Try Everything', year: 2016, aliases: ['zootopia'], q: 'Try Everything Shakira Topic' },
  { key: 'big-hero', category: 'movie', title: 'Big Hero 6', themeName: 'Immortals', year: 2014, aliases: ['big hero 6'], q: 'Immortals Fall Out Boy Topic' },
  { key: 'ralph', category: 'movie', title: 'Wreck-It Ralph', themeName: 'When Can I See You Again?', year: 2012, aliases: ['wreck it ralph'], q: 'When Can I See You Again Owl City Topic' },
  { key: 'inside-out', category: 'movie', title: 'Inside Out', themeName: 'Bundle of Joy', year: 2015, aliases: ['inside out 2015'], q: 'Bundle of Joy Michael Giacchino Topic' },
  { key: 'inside-out-2', category: 'movie', title: 'Inside Out 2', themeName: 'Riley’s Theme', year: 2024, aliases: ['inside out 2'], q: 'Inside Out 2 Andrea Datzman Topic' },
  { key: 'soul', category: 'movie', title: 'Soul', themeName: "It's All Right", year: 2020, aliases: ['soul pixar'], q: "It's All Right Jon Batiste Topic" },
  { key: 'luca', category: 'movie', title: 'Luca', themeName: 'Il Gatto e la Volpe Volpe', year: 2021, aliases: ['luca pixar'], q: 'Luca Giacchino Main Theme Topic' },
  { key: 'turning-red', category: 'movie', title: 'Turning Red', themeName: 'Nobody Like U', year: 2022, aliases: ['turning red'], q: 'Nobody Like U 4TOWN Topic' },
  { key: 'elemental', category: 'movie', title: 'Elemental', themeName: 'Steal the Show', year: 2023, aliases: ['elemental pixar'], q: 'Steal the Show Lauv Topic' },
  { key: 'wish', category: 'movie', title: 'Wish', themeName: 'This Wish', year: 2023, aliases: ['wish disney'], q: 'This Wish Ariana DeBose Topic' },
  { key: 'raya', category: 'movie', title: 'Raya and the Last Dragon', themeName: 'Lead the Way', year: 2021, aliases: ['raya'], q: 'Lead the Way Jhené Aiko Topic' },
  { key: 'brave', category: 'movie', title: 'Brave', themeName: 'Touch the Sky', year: 2012, aliases: ['brave pixar'], q: 'Touch the Sky Julie Fowlis Topic' },
  { key: 'cars', category: 'movie', title: 'Cars', themeName: 'Life Is a Highway', year: 2006, aliases: ['cars pixar'], q: 'Life Is a Highway Rascal Flatts Topic' },
  { key: 'monsters', category: 'movie', title: 'Monsters, Inc.', themeName: 'If I Didn’t Have You', year: 2001, aliases: ['monsters inc'], q: "If I Didn't Have You Billy Crystal Topic" },
  { key: 'toy-story-2', category: 'movie', title: 'Toy Story 2', themeName: 'When She Loved Me', year: 1999, aliases: ['toy story 2'], q: 'When She Loved Me Sarah McLachlan Topic' },
  { key: 'toy-story-3', category: 'movie', title: 'Toy Story 3', themeName: 'We Belong Together', year: 2010, aliases: ['toy story 3'], q: 'We Belong Together Randy Newman Topic' },
  { key: 'up-2', category: 'movie', title: 'Up', themeName: 'Married Life', year: 2009, aliases: ['up pixar'], q: 'Married Life Michael Giacchino Topic' },
  { key: 'incredibles-2', category: 'movie', title: 'The Incredibles', themeName: 'The Glory Days', year: 2004, aliases: ['incredibles'], q: 'The Glory Days Michael Giacchino Topic' },
  { key: 'finding-nemo-2', category: 'movie', title: 'Finding Nemo', themeName: 'Wow', year: 2003, aliases: ['finding nemo'], q: 'Wow Finding Nemo Thomas Newman Topic' },
  { key: 'hp-chamber', category: 'movie', title: 'Harry Potter and the Chamber of Secrets', themeName: 'Fawkes the Phoenix', year: 2002, aliases: ['chamber of secrets', 'harry potter 2'], q: 'Fawkes the Phoenix John Williams Topic' },
  { key: 'hp-order', category: 'movie', title: 'Harry Potter and the Order of the Phoenix', themeName: 'Professor Umbridge', year: 2007, aliases: ['order of the phoenix'], q: 'Professor Umbridge Nicholas Hooper Topic' },
  { key: 'sw-phantom', category: 'movie', title: 'Star Wars: The Phantom Menace', themeName: 'Duel of the Fates', year: 1999, aliases: ['phantom menace', 'episode i'], q: 'Duel of the Fates John Williams Topic' },
  { key: 'sw-clones', category: 'movie', title: 'Star Wars: Attack of the Clones', themeName: 'Across the Stars', year: 2002, aliases: ['attack of the clones', 'episode ii'], q: 'Across the Stars John Williams Topic' },
  { key: 'indiana-2', category: 'movie', title: 'Indiana Jones and the Last Crusade', themeName: 'Scherzo for Motorcycle and Orchestra', year: 1989, aliases: ['last crusade'], q: 'Scherzo for Motorcycle and Orchestra John Williams Topic' },
  { key: 'jp-2', category: 'movie', title: 'Jurassic Park', themeName: 'Journey to the Island', year: 1993, aliases: ['journey to the island'], q: 'Journey to the Island John Williams Topic' },
  { key: 'et-2', category: 'movie', title: 'E.T. the Extra-Terrestrial', themeName: 'Flying', year: 1982, aliases: ['et', 'e.t.'], q: 'Flying Theme E.T. John Williams Topic' },
  { key: 'jaws-2', category: 'movie', title: 'Jaws', themeName: 'Main Title', year: 1975, aliases: ['jaws theme'], q: 'Main Title Jaws John Williams Topic' },
  { key: 'dark-knight-2', category: 'movie', title: 'The Dark Knight', themeName: 'Aggressive Expansion', year: 2008, aliases: ['dark knight'], q: 'Aggressive Expansion Hans Zimmer Topic' },
  { key: 'interstellar-2', category: 'movie', title: 'Interstellar', themeName: 'No Time for Caution', year: 2014, aliases: ['no time for caution'], q: 'No Time for Caution Hans Zimmer Topic' },
  { key: 'inception-2', category: 'movie', title: 'Inception', themeName: 'Dream Is Collapsing', year: 2010, aliases: ['dream is collapsing'], q: 'Dream Is Collapsing Hans Zimmer Topic' },
  { key: 'gladiator-2', category: 'movie', title: 'Gladiator', themeName: 'Honor Him', year: 2000, aliases: ['honor him'], q: 'Honor Him Hans Zimmer Topic' },
  { key: 'pirates-2b', category: 'movie', title: "Pirates of the Caribbean: Dead Man's Chest", themeName: 'Davy Jones', year: 2006, aliases: ['dead mans chest'], q: 'Davy Jones Hans Zimmer Topic' },
  { key: 'hobbit-2', category: 'movie', title: 'The Hobbit: An Unexpected Journey', themeName: 'Misty Mountains', year: 2012, aliases: ['unexpected journey'], q: 'Misty Mountains Cold Hobbit Topic' },
  { key: 'lotr-3', category: 'movie', title: 'The Lord of the Rings: The Return of the King', themeName: 'The Return of the King', year: 2003, aliases: ['return of the king'], q: 'Return of the King Howard Shore Topic' },
  { key: 'iron-man-2', category: 'movie', title: 'Iron Man', themeName: 'Driving With the Top Down', year: 2008, aliases: ['iron man 2008'], q: 'Driving With the Top Down Ramin Djawadi Topic' },
  { key: 'gotg-hooked', category: 'movie', title: 'Guardians of the Galaxy', themeName: 'Hooked on a Feeling', year: 2014, aliases: ['hooked on a feeling'], q: 'Hooked on a Feeling Blue Swede Topic' },
  { key: 'spiderverse-2', category: 'movie', title: 'Spider-Man: Into the Spider-Verse', themeName: "What's Up Danger", year: 2018, aliases: ['whats up danger'], q: "What's Up Danger Blackway Topic" },
  { key: 'barbie-dance', category: 'movie', title: 'Barbie', themeName: 'Dance the Night', year: 2023, aliases: ['dance the night'], q: 'Dance the Night Dua Lipa Topic' },
  { key: 'greatest-2', category: 'movie', title: 'The Greatest Showman', themeName: 'The Greatest Show', year: 2017, aliases: ['the greatest show'], q: 'The Greatest Show Hugh Jackman Topic' },
  { key: 'coco-familia', category: 'movie', title: 'Coco', themeName: 'The World Es Mi Familia', year: 2017, aliases: ['world es mi familia'], q: 'The World Es Mi Familia Anthony Gonzalez Topic' },
  { key: 'titanic-2', category: 'movie', title: 'Titanic', themeName: 'Hymn to the Sea', year: 1997, aliases: ['hymn to the sea'], q: 'Hymn to the Sea James Horner Topic' },
  { key: 'ghostbusters-2', category: 'movie', title: 'Ghostbusters', themeName: 'Cleanin’ Up the Town', year: 1984, aliases: ['cleanin up the town'], q: 'Cleanin Up the Town The BusBoys Topic' },
  { key: 'bttf-2', category: 'movie', title: 'Back to the Future', themeName: 'Back to the Future', year: 1985, aliases: ['bttf theme'], q: 'Back to the Future Alan Silvestri Topic' },
  { key: 'skyfall-2', category: 'movie', title: 'Skyfall', themeName: 'Komodo Dragon', year: 2012, aliases: ['komodo dragon'], q: 'Komodo Dragon Thomas Newman Topic' },
  { key: 'wicked-2', category: 'movie', title: 'Wicked', themeName: 'Popular', year: 2024, aliases: ['wicked popular'], q: 'Popular Ariana Grande Wicked Topic' },
  { key: 'la-la-2', category: 'movie', title: 'La La Land', themeName: 'Another Day of Sun', year: 2016, aliases: ['another day of sun'], q: 'Another Day of Sun La La Land Topic' },
  { key: 'nightmare-2', category: 'movie', title: 'The Nightmare Before Christmas', themeName: "What's This?", year: 1993, aliases: ['whats this'], q: "What's This Danny Elfman Topic" },

  // Game extras + unique
  { key: 'sunshine', category: 'game', title: 'Super Mario Sunshine', themeName: 'Delfino Plaza', year: 2002, aliases: ['mario sunshine', 'isle delfino'], q: 'Delfino Plaza Super Mario Sunshine Topic' },
  { key: 'mario-kart', category: 'game', title: 'Mario Kart 8', themeName: 'Rainbow Road', year: 2014, aliases: ['mario kart 8'], q: 'Rainbow Road Mario Kart 8 Topic' },
  { key: 'smash-melee', category: 'game', title: 'Super Smash Bros. Melee', themeName: 'Menu', year: 2001, aliases: ['smash melee', 'ssbm'], q: 'Menu Super Smash Bros Melee Topic' },
  { key: 'pokemon-xy', category: 'game', title: 'Pokémon X and Y', themeName: 'Bicycle', year: 2013, aliases: ['pokemon xy', 'pokemon x'], q: 'Bicycle Pokemon X Y Topic' },
  { key: 'botw-stable', category: 'game', title: 'The Legend of Zelda: Breath of the Wild', themeName: 'Stable', year: 2017, aliases: ['botw stable'], q: 'Stable Breath of the Wild Topic' },
  { key: 'oot-market', category: 'game', title: 'The Legend of Zelda: Ocarina of Time', themeName: 'Hyrule Field', year: 1998, aliases: ['oot hyrule field'], q: 'Hyrule Field Ocarina of Time Topic' },
  { key: 'ff10-otherworld', category: 'game', title: 'Final Fantasy X', themeName: 'To Zanarkand', year: 2001, aliases: ['ffx', 'zanarkand'], q: 'To Zanarkand Nobuo Uematsu Topic' },
  { key: 'ff7-tifa', category: 'game', title: 'Final Fantasy VII', themeName: "Tifa's Theme", year: 1997, aliases: ['tifa theme'], q: "Tifa's Theme Final Fantasy VII Topic" },
  { key: 'kh-simple', category: 'game', title: 'Kingdom Hearts', themeName: 'Simple and Clean', year: 2002, aliases: ['simple and clean'], q: 'Simple and Clean Utada Hikaru Topic' },
  { key: 'p5-life', category: 'game', title: 'Persona 5', themeName: 'Life Will Change', year: 2016, aliases: ['life will change'], q: 'Life Will Change Persona 5 Topic' },
  { key: 'p5-rivers', category: 'game', title: 'Persona 5', themeName: 'Rivers in the Desert', year: 2016, aliases: ['rivers in the desert'], q: 'Rivers in the Desert Persona 5 Topic' },
  { key: 'elden-2', category: 'game', title: 'Elden Ring', themeName: 'Godfrey, First Elden Lord', year: 2022, aliases: ['godfrey theme'], q: 'Godfrey First Elden Lord Topic' },
  { key: 'sekiro-2', category: 'game', title: 'Sekiro: Shadows Die Twice', themeName: 'Sekiro', year: 2019, aliases: ['sekiro'], q: 'Sekiro Main Theme Yuka Kitamura Topic' },
  { key: 'bloodborne-2', category: 'game', title: 'Bloodborne', themeName: 'Cleric Beast', year: 2015, aliases: ['cleric beast'], q: 'Cleric Beast Bloodborne Topic' },
  { key: 'witcher-kaer', category: 'game', title: 'The Witcher 3: Wild Hunt', themeName: 'Kaer Morhen', year: 2015, aliases: ['kaer morhen'], q: 'Kaer Morhen Witcher 3 Topic' },
  { key: 'rdr2-american', category: 'game', title: 'Red Dead Redemption 2', themeName: "That's the Way It Is", year: 2018, aliases: ['thats the way it is'], q: "That's The Way It Is Daniel Lanois Topic" },
  { key: 'gow-memories', category: 'game', title: 'God of War (2018)', themeName: 'Memories of Mother', year: 2018, aliases: ['memories of mother'], q: 'Memories of Mother Bear McCreary Topic' },
  { key: 'horizon-2', category: 'game', title: 'Horizon Zero Dawn', themeName: 'Motherless', year: 2017, aliases: ['motherless'], q: 'Motherless Horizon Zero Dawn Topic' },
  { key: 'hades-lament', category: 'game', title: 'Hades', themeName: 'Lament of Orpheus', year: 2020, aliases: ['lament of orpheus'], q: 'Lament of Orpheus Hades Topic' },
  { key: 'celeste-check', category: 'game', title: 'Celeste', themeName: 'Checking In', year: 2018, aliases: ['checking in'], q: 'Checking In Lena Raine Topic' },
  { key: 'undertale-spear', category: 'game', title: 'Undertale', themeName: 'Spear of Justice', year: 2015, aliases: ['spear of justice'], q: 'Spear of Justice Toby Fox Topic' },
  { key: 'undertale-ruins', category: 'game', title: 'Undertale', themeName: 'Ruins', year: 2015, aliases: ['undertale ruins'], q: 'Ruins Undertale Toby Fox Topic' },
  { key: 'deltarune-field', category: 'game', title: 'Deltarune Chapter 1', themeName: 'Field of Hopes and Dreams', year: 2018, aliases: ['field of hopes and dreams'], q: 'Field of Hopes and Dreams Deltarune Topic' },
  { key: 'hollow-city', category: 'game', title: 'Hollow Knight', themeName: 'City of Tears', year: 2017, aliases: ['city of tears'], q: 'City of Tears Christopher Larkin Topic' },
  { key: 'minecraft-chris', category: 'game', title: 'Minecraft', themeName: 'Chris', year: 2011, aliases: ['minecraft chris'], q: 'Chris C418 Topic' },
  { key: 'minecraft-haggstrom', category: 'game', title: 'Minecraft', themeName: 'Haggstrom', year: 2011, aliases: ['haggstrom'], q: 'Haggstrom C418 Topic' },
  { key: 'skyrim-sovngarde', category: 'game', title: 'The Elder Scrolls V: Skyrim', themeName: 'Sovngarde', year: 2011, aliases: ['sovngarde'], q: 'Sovngarde Jeremy Soule Topic' },
  { key: 'halo-ce-2', category: 'game', title: 'Halo: Combat Evolved', themeName: 'A Walk in the Woods', year: 2001, aliases: ['halo ce walk'], q: 'A Walk In the Woods Halo Topic' },
  { key: 'halo-3-never', category: 'game', title: 'Halo 3', themeName: 'Never Forget', year: 2007, aliases: ['never forget halo'], q: 'Never Forget Halo 3 Topic' },
  { key: 'halo-2-amber', category: 'game', title: 'Halo 2', themeName: 'In Amber Clad', year: 2004, aliases: ['in amber clad'], q: 'In Amber Clad Martin O Donnell Topic' },
  { key: 'sonic-2', category: 'game', title: 'Sonic the Hedgehog 2', themeName: 'Chemical Plant Zone', year: 1992, aliases: ['sonic 2', 'chemical plant'], q: 'Chemical Plant Zone Sonic 2 Topic' },
  { key: 'sonic-adv', category: 'game', title: 'Sonic Adventure', themeName: 'Open Your Heart', year: 1998, aliases: ['sonic adventure'], q: 'Open Your Heart Crush 40 Topic' },
  { key: 'sonic-gen', category: 'game', title: 'Sonic Generations', themeName: 'Escape from the City', year: 2011, aliases: ['escape from the city'], q: 'Escape from the City Crush 40 Topic' },
  { key: 'ac-black', category: 'game', title: "Assassin's Creed IV: Black Flag", themeName: 'The Parting Glass', year: 2013, aliases: ['black flag', 'ac4'], q: 'The Parting Glass Assassins Creed Black Flag Topic' },
  { key: 'ac-origins', category: 'game', title: "Assassin's Creed Origins", themeName: 'Ezio’s Family', year: 2017, aliases: ['ac origins'], q: 'Ezio Family Origins Sarah Schachner Topic' },
  { key: 'portal-science', category: 'game', title: 'Portal 2', themeName: 'Reconstructing More Science', year: 2011, aliases: ['reconstructing more science'], q: 'Reconstructing More Science Portal 2 Topic' },
  { key: 'doom-rip2', category: 'game', title: 'DOOM (2016)', themeName: 'Rip & Tear', year: 2016, aliases: ['rip and tear'], q: 'Rip and Tear Mick Gordon Topic' },
  { key: 'cuphead-die', category: 'game', title: 'Cuphead', themeName: 'Die House', year: 2017, aliases: ['die house'], q: 'Die House Cuphead Topic' },
  { key: 'celeste-mirror', category: 'game', title: 'Celeste', themeName: 'In the Mirror', year: 2018, aliases: ['in the mirror'], q: 'In the Mirror Lena Raine Topic' },
  { key: 'stardew-winter', category: 'game', title: 'Stardew Valley', themeName: 'Winter (The Wind Can Be Still)', year: 2016, aliases: ['stardew winter'], q: 'Winter The Wind Can Be Still ConcernedApe Topic' },
  { key: 'outer-nomai', category: 'game', title: 'Outer Wilds', themeName: 'The Search', year: 2019, aliases: ['the search outer wilds'], q: 'The Search Outer Wilds Andrew Prahlow Topic' },
  { key: 'nier-park', category: 'game', title: 'NieR: Automata', themeName: 'Amusement Park', year: 2017, aliases: ['amusement park nier'], q: 'Amusement Park NieR Automata Topic' },
  { key: 'bg3-down', category: 'game', title: "Baldur's Gate 3", themeName: 'Down by the River', year: 2023, aliases: ['down by the river'], q: 'Down by the River Baldurs Gate 3 Topic' },
  { key: 'civ-6', category: 'game', title: 'Civilization VI', themeName: 'Sogno di Volare', year: 2016, aliases: ['civ 6', 'civilization 6'], q: 'Sogno di Volare Civilization VI Topic' },
  { key: 'wow-invincible', category: 'game', title: 'World of Warcraft', themeName: 'Invincible', year: 2010, aliases: ['wow invincible'], q: 'Invincible World of Warcraft Topic' },
  { key: 'mass-effect-suicide', category: 'game', title: 'Mass Effect 2', themeName: 'Suicide Mission', year: 2010, aliases: ['suicide mission'], q: 'Suicide Mission Mass Effect 2 Topic' },
  { key: 'uncharted-4', category: 'game', title: 'Uncharted 4: A Thief’s End', themeName: 'A Thief’s End', year: 2016, aliases: ['uncharted 4'], q: 'A Thiefs End Henry Jackman Topic' },
  { key: 'tlou2-allowed', category: 'game', title: 'The Last of Us Part II', themeName: 'Allowed to be Happy', year: 2020, aliases: ['tlou2 happy'], q: 'Allowed to be Happy Gustavo Santaolalla Topic' },
  { key: 'spider-miles', category: 'game', title: "Marvel's Spider-Man: Miles Morales", themeName: 'I’m Bigger', year: 2020, aliases: ['miles morales game'], q: 'Im Bigger Miles Morales Topic' },
  { key: 'ghost-jin', category: 'game', title: 'Ghost of Tsushima', themeName: 'Jin Sakai', year: 2020, aliases: ['jin sakai'], q: 'Jin Sakai Ghost of Tsushima Topic' },
  { key: 'metroid-brinstar', category: 'game', title: 'Super Metroid', themeName: 'Brinstar', year: 1994, aliases: ['brinstar'], q: 'Brinstar Super Metroid Topic' },
  { key: 'dkc-bonus', category: 'game', title: 'Donkey Kong Country', themeName: 'Bonus Room Blitz', year: 1994, aliases: ['bonus room blitz'], q: 'Bonus Room Blitz Donkey Kong Country Topic' },
  { key: 'earthbound-eight', category: 'game', title: 'EarthBound', themeName: 'Eight Melodies', year: 1994, aliases: ['eight melodies'], q: 'Eight Melodies EarthBound Topic' },
  { key: 'mgs3-way', category: 'game', title: 'Metal Gear Solid 3: Snake Eater', themeName: 'Way to Fall', year: 2004, aliases: ['way to fall'], q: 'Way to Fall Starsailor Topic' },
  { key: 're4-serenity', category: 'game', title: 'Resident Evil 4', themeName: 'Serenity', year: 2005, aliases: ['re4 serenity'], q: 'Serenity Resident Evil 4 Topic' },
  { key: 'silent-promise', category: 'game', title: 'Silent Hill 2', themeName: 'Promise', year: 2001, aliases: ['silent hill 2 promise'], q: 'Promise Silent Hill 2 Akira Yamaoka Topic' },
  { key: 'tf2-more', category: 'game', title: 'Team Fortress 2', themeName: 'Playing With Danger', year: 2007, aliases: ['playing with danger'], q: 'Playing With Danger Team Fortress 2 Topic' },
  { key: 'overwatch-more', category: 'game', title: 'Overwatch', themeName: 'Rally the Heroes', year: 2016, aliases: ['rally the heroes'], q: 'Rally the Heroes Overwatch Topic' },

  // TV extras
  { key: 'bb-negro', category: 'tv', title: 'Breaking Bad', themeName: 'Negro y Azul', year: 2008, aliases: ['negro y azul'], q: 'Negro y Azul Los Cuates de Sinaloa Topic' },
  { key: 'got-light', category: 'tv', title: 'Game of Thrones', themeName: 'Mhysa', year: 2011, aliases: ['mhysa'], q: 'Mhysa Ramin Djawadi Topic' },
  { key: 'st-upside', category: 'tv', title: 'Stranger Things', themeName: 'Upside Down', year: 2016, aliases: ['upside down theme'], q: 'Upside Down Kyle Dixon Michael Stein Topic' },
  { key: 'mandalorian-2', category: 'tv', title: 'The Mandalorian', themeName: 'Ahsoka Lives', year: 2020, aliases: ['ahsoka lives'], q: 'Ahsoka Lives Ludwig Goransson Topic' },
  { key: 'succession-2', category: 'tv', title: 'Succession', themeName: 'Andante', year: 2018, aliases: ['succession andante'], q: 'Andante Nicholas Britell Topic' },
  { key: 'sherlock-2', category: 'tv', title: 'Sherlock', themeName: 'Prepared to Do Anything', year: 2010, aliases: ['prepared to do anything'], q: 'Prepared to do Anything David Arnold Topic' },
  { key: 'dexter-2', category: 'tv', title: 'Dexter', themeName: 'Blood Theme', year: 2006, aliases: ['dexter blood'], q: 'Blood Theme Dexter Daniel Licht Topic' },
  { key: 'bridgerton-2', category: 'tv', title: 'Bridgerton', themeName: 'Wildest Dreams', year: 2020, aliases: ['bridgerton wildest dreams'], q: 'Wildest Dreams Vitamin String Quartet Bridgerton Topic' },
  { key: 'wednesday-2', category: 'tv', title: 'Wednesday', themeName: 'Wednesday’s Dance', year: 2022, aliases: ['wednesday dance'], q: 'Wednesday Dance Danny Elfman Topic' },
  { key: 'squid-2', category: 'tv', title: 'Squid Game', themeName: 'Pink Soldiers', year: 2021, aliases: ['pink soldiers'], q: 'Pink Soldiers Squid Game Topic' },
  { key: 'boys-2', category: 'tv', title: 'The Boys', themeName: 'Homelander', year: 2019, aliases: ['homelander theme'], q: 'Homelander Christopher Lennertz Topic' },
  { key: 'severance-2', category: 'tv', title: 'Severance', themeName: 'Defiant Jazz', year: 2022, aliases: ['defiant jazz'], q: 'Defiant Jazz Theodore Shapiro Topic' },
  { key: 'lotus-2', category: 'tv', title: 'The White Lotus', themeName: 'Aloha! (Reprise)', year: 2021, aliases: ['white lotus reprise'], q: 'Aloha Reprise White Lotus Topic' },
  { key: 'andor-2', category: 'tv', title: 'Andor', themeName: 'Andor', year: 2022, aliases: ['andor suite'], q: 'Andor Nicholas Britell Topic' },
  { key: 'loki-2', category: 'tv', title: 'Loki', themeName: 'TVA', year: 2021, aliases: ['tva theme'], q: 'TVA Natalie Holt Topic' },
  { key: 'fallout-2', category: 'tv', title: 'Fallout', themeName: 'The Fallout Theme', year: 2024, aliases: ['fallout theme 2024'], q: 'The Vaults Ramin Djawadi Topic' },
  { key: 'crown-2', category: 'tv', title: 'The Crown', themeName: 'New Queen', year: 2016, aliases: ['new queen crown'], q: 'New Queen Hans Zimmer Topic' },
  { key: 'office-2', category: 'tv', title: 'The Office', themeName: 'The Office Theme (Full)', year: 2005, aliases: ['office theme full'], q: 'The Office Main Theme Jay Ferguson Topic' },
  { key: 'bbt-2', category: 'tv', title: 'The Big Bang Theory', themeName: 'History of Everything (Long)', year: 2007, aliases: ['big bang long'], q: 'History of Everything Barenaked Ladies Topic' },
  { key: 'b99-2', category: 'tv', title: 'Brooklyn Nine-Nine', themeName: 'Brooklyn Nine-Nine End Title', year: 2013, aliases: ['b99 end'], q: 'Brooklyn Nine-Nine End Title Topic' },
  { key: 'himym-2', category: 'tv', title: 'How I Met Your Mother', themeName: 'You Just Have to Be There', year: 2005, aliases: ['you just have to be there'], q: 'You Just Have to Be There The Solids Topic' },
  { key: 'community-2', category: 'tv', title: 'Community', themeName: 'At Least It Was Here', year: 2009, aliases: ['at least it was here'], q: 'At Least It Was Here The 88 Topic' },
  { key: 'madmen-2', category: 'tv', title: 'Mad Men', themeName: 'A Beautiful Mine (Extended)', year: 2007, aliases: ['beautiful mine extended'], q: 'A Beautiful Mine RJD2 Topic' },
  { key: 'soa-2', category: 'tv', title: 'Sons of Anarchy', themeName: 'This Life (Reprise)', year: 2008, aliases: ['this life reprise'], q: 'This Life Curtis Stigers Sons of Anarchy Topic' },
  { key: 'walking-2', category: 'tv', title: 'The Walking Dead', themeName: 'The Walking Dead Theme', year: 2010, aliases: ['twd theme'], q: 'The Walking Dead Theme Bear McCreary Topic' },
  { key: 'atla-2', category: 'tv', title: 'Avatar: The Last Airbender', themeName: 'Four Nations', year: 2005, aliases: ['four nations'], q: 'Four Nations Jeremy Zuckerman Topic' },
  { key: 'korra-2', category: 'tv', title: 'The Legend of Korra', themeName: 'Leaves from the Vine', year: 2012, aliases: ['leaves from the vine korra'], q: 'Leaves from the Vine Legend of Korra Topic' },
  { key: 'rick-2', category: 'tv', title: 'Rick and Morty', themeName: 'Goodbye Moonmen', year: 2015, aliases: ['goodbye moonmen'], q: 'Goodbye Moonmen Fart Topic' },
  { key: 'bojack-2', category: 'tv', title: 'BoJack Horseman', themeName: 'Back in the 90s', year: 2014, aliases: ['back in the 90s'], q: 'Back in the 90s Grouplove Topic' },
  { key: 'adventure-2', category: 'tv', title: 'Adventure Time', themeName: 'Island Song', year: 2010, aliases: ['island song'], q: 'Island Song Adventure Time Topic' },
  { key: 'gravity-2', category: 'tv', title: 'Gravity Falls', themeName: 'Disco Girl', year: 2012, aliases: ['disco girl'], q: 'Disco Girl Gravity Falls Topic' },
  { key: 'steven-2', category: 'tv', title: 'Steven Universe', themeName: 'Love Like You', year: 2016, aliases: ['love like you'], q: 'Love Like You Rebecca Sugar Topic' },
  { key: 'curb-2', category: 'tv', title: 'Curb Your Enthusiasm', themeName: 'Frolic (Full)', year: 2000, aliases: ['frolic full'], q: 'Frolic Luciano Michelini Topic' },
  { key: 'penguin-2', category: 'tv', title: 'The Penguin', themeName: 'A New Day, a New Life', year: 2024, aliases: ['penguin new day'], q: 'A New Day a New Life Mick Giacchino Topic' },
  { key: 'invincible-2', category: 'tv', title: 'Invincible', themeName: 'Invincible Theme', year: 2021, aliases: ['invincible theme'], q: 'Invincible John Paesano Topic' },
  { key: 'what-we-2', category: 'tv', title: 'What We Do in the Shadows', themeName: 'What We Do in the Shadows Theme', year: 2019, aliases: ['wwdits theme'], q: 'What We Do in the Shadows Theme Mark Mothersbaugh Topic' },
  { key: 'good-omens-2', category: 'tv', title: 'Good Omens', themeName: 'Garden of Earthly Delights', year: 2019, aliases: ['garden of earthly delights'], q: 'Garden of Earthly Delights David Arnold Topic' },
  { key: 'fleabag-2', category: 'tv', title: 'Fleabag', themeName: 'Fleabag Theme', year: 2016, aliases: ['fleabag theme'], q: 'Fleabag Theme Isobel Waller-Bridge Topic' },
  { key: 'true-blood-2', category: 'tv', title: 'True Blood', themeName: 'Bad Things', year: 2008, aliases: ['bad things'], q: 'Bad Things Jace Everett Topic' },
  { key: 'alias-2', category: 'tv', title: 'Alias', themeName: 'Alias Main Title', year: 2001, aliases: ['alias theme'], q: 'Alias Main Title Michael Giacchino Topic' },
  { key: 'outlander-2', category: 'tv', title: 'Outlander', themeName: 'The Skye Boat Song', year: 2014, aliases: ['skye boat song'], q: 'The Skye Boat Song Bear McCreary Topic' },
  { key: 'veep-2', category: 'tv', title: 'Veep', themeName: 'Veep Theme', year: 2012, aliases: ['veep theme'], q: 'Veep Theme Topic' },
  { key: 'silicon-2', category: 'tv', title: 'Silicon Valley', themeName: 'Silicon Valley Theme', year: 2014, aliases: ['silicon valley theme'], q: 'Silicon Valley Theme Topic' },
  { key: 'abbott-2', category: 'tv', title: 'Abbott Elementary', themeName: 'Abbott Elementary Theme', year: 2021, aliases: ['abbott theme'], q: 'Abbott Elementary Theme Song Topic' },
  { key: 'killing-2', category: 'tv', title: 'Killing Eve', themeName: 'Killing Eve', year: 2018, aliases: ['killing eve theme'], q: 'Killing Eve Theme David Holmes Topic' },
  { key: 'family-guy-2', category: 'tv', title: 'Family Guy', themeName: 'Family Guy Theme', year: 1999, aliases: ['family guy theme'], q: 'Family Guy Opening Walter Murphy Topic' },
  { key: 'frasier-2', category: 'tv', title: 'Frasier', themeName: 'Tossed Salads and Scrambled Eggs', year: 1993, aliases: ['tossed salads'], q: 'Tossed Salads and Scrambled Eggs Kelsey Grammer Topic' },
]

const pending = queries.filter((item) => !existing[item.key])
console.log('pending', pending.length)
for (const item of pending) {
  try {
    const hit = await findOne(item.q)
    existing[item.key] = { ...item, hit }
    writeFileSync(OUT, JSON.stringify(existing, null, 2))
    console.log(hit ? `OK ${item.key} ${hit.youtubeId} | ${hit.title}` : `MISS ${item.key}`)
  } catch (err) {
    console.log('ERR', item.key, err.message)
    await new Promise((r) => setTimeout(r, 1200))
  }
  await new Promise((r) => setTimeout(r, 150))
}
