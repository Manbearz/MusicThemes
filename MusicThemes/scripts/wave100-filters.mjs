export const rejectTitle =
  /karaoke|cover version|8-bit|8 bit|piano only|1 hour|10 hours|fan.?made|reupload|nightcore|sped up|sped-up|speed up|slowed|reverb|reaction|compilation|remix|extended mix|live at|live from|live 20|live in|homecoming live|juliet|acoustic|english version|demo version|tribute|gameplay|ost playlist|full ost|music video|official video(?!\s*audio)|8d audio|lyric video|ringtone|instrumental|tv size|tvsize|piano/i

export const rejectAuthor =
  /Geek Music|TV Theme|Theme Players|Theme Band|Miura Jam|Studio Yuraki|London Film Score|London Music Works|City of Prague|8-Bit Arcade|Video Game Players|Karaoke|Sing King|Party Tyme|Piano Dreamers|Release - Topic|SCREENONYMOUS|Various Artists|The Commercials|Retro Commercials|Vintage Ads|Old Commercials|Adverts of the Past|Classic TV Ads|Vmak |Olive Marigold|Miyazaki Castle|Orchestre Philharmonique|The Breeders|Nielson Lucas|Bill McDonald|Dominik Hauser|Speed Geek|Mr Dooves|Dooves|Hexacorp|Vitamin String|Twinkle Twinkle|Kids Camp|Movie Sounds|Gaming Music|Anime Hits|Soundtrack Orchestra|Theme Song|Piano Tribute|Lullaby|Music Box|8 Bit|Midnite String|The Lullabeats|Relaxing Piano|Soundtrack Wonder Band|TV Themes|Movie Themes|Game Tunes|Anime Tunes|The Sitcoms|Cathodic Orchestra|Action & Adventure Ringtones|FIFA Sound|Nova Gt|The Original Television Orchestra|Rumon Gamba|Theme Orchestra|Movie Themes Inc|Gaming Tunes|Anime Soundtrack|Sheet Music|Coded Channel|Inheres|CLUSTER|Cristina Vee|Doug Astrop|Infinity - Topic|Screenshots|Daniel Caine|The Living Tombstone|Aryes Anime|Yashida|superfila|Rescore|AmaLee|izzie|The Covers Duo|Mewsic|Anime Zing|Luxia Piano|VGM Spin|Anime Sound Box|Oddscure|Everrune|Hands Like Houses|Josh Westminster|Andrew Skeet|Sencit|PlayfulSound|afterlives|The Benjis|Sports Team|Fermín|Flux Pavillion|Jake Kaufman|Crazy Ari|Aesop Rock|Know Boundaries|Bones - Topic|United Sons|Utah Wind|L'Orchestra|Mark Mancina|T-Roc|Lil Geek|Corporate Hearts|The Chameleons|Marco Iodice|Pickwick|Frank Chacksfield|Screens - Topic|WANTA - Topic|Explizit|KBOSS|Noah Williams|Frank Enea|Hot Chelle Rae|Lou Reed|Blue Kangaroo|Alstroemeria/i

export function unofficialHit(author = '', title = '', category = '') {
  if (rejectTitle.test(title) || rejectAuthor.test(author)) return true
  if (/Pierre Trottier|British National T\.V|Logan's Run|Yuki No Hana \(Silent|Anjer - Topic/i.test(`${author} ${title}`)) return true
  if (category !== 'music' && /\(From [“"'‘’]/.test(title) && /Theme|Main Title/i.test(title) && !/Motion Picture|Original Soundtrack|Showtime Original/i.test(title)) {
    return true
  }
  return false
}
