// Franky's Jukebox — runs on your Mac, plays to your whole home Wi-Fi.
// No accounts, no tokens, no internet host. Reads your music straight off this
// Mac's disk and serves it to any phone/tablet/computer on the same Wi-Fi.
// Needs Node.js installed once (from nodejs.org). Uses only built-in modules —
// nothing to "npm install".

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const url = require('url');

/* ---------- find your Music folder ---------- */
const HOME = os.homedir();
const CANDIDATES = [
  process.argv[2],
  process.env.MUSIC_DIR,
  path.join(HOME, 'Dropbox/Mac/Music/Music/Media.localized/Music'),
  path.join(HOME, 'Library/CloudStorage/Dropbox/Mac/Music/Music/Media.localized/Music'),
  path.join(HOME, 'Dropbox (Personal)/Mac/Music/Music/Media.localized/Music'),
  path.join(HOME, 'Dropbox/Mac/Music'),
].filter(Boolean);
let MUSIC_DIR = CANDIDATES.find(p => { try { return fs.statSync(p).isDirectory(); } catch (_) { return false; } });
if (!MUSIC_DIR) {
  console.error('\n  Could not find your Music folder automatically.');
  console.error('  Start it again, dragging your Music folder onto the Terminal window:');
  console.error('      node server.js "/path/to/your/Music"\n');
  process.exit(1);
}
MUSIC_DIR = path.resolve(MUSIC_DIR);

const AUDIO = /\.(mp3|m4a|m4p|flac|wav|aac|wma|ogg|aiff?)$/i;

/* ---------- genre classification (grouped by artist) ---------- */
const RULES = [["beatles", "Classic Rock"], ["beach boys", "Classic Rock"], ["hootie", "Rock"], ["b 52", "Rock"], ["embers", "Beach / Shag"], ["catalinas", "Beach / Shag"], ["band of oz", "Beach / Shag"], ["coastline", "Beach / Shag"], ["chairman", "Beach / Shag"], ["chairmen", "Beach / Shag"], ["general johnson", "Beach / Shag"], ["doug clark", "Beach / Shag"], ["diamond creek", "Beach / Shag"], ["marley", "Reggae"], ["beastie", "Hip-Hop / Rap"], ["black eyed", "Hip-Hop / Rap"], ["nelly", "Hip-Hop / Rap"], ["run d", "Hip-Hop / Rap"], ["run-d", "Hip-Hop / Rap"], ["sugarhill", "Hip-Hop / Rap"], ["sugar hill", "Hip-Hop / Rap"], ["timbaland", "Hip-Hop / Rap"], ["will smith", "Hip-Hop / Rap"], ["kc & the sunshine", "Disco / Funk"], ["sunshine band", "Disco / Funk"], ["ce ce peniston", "Disco / Funk"], ["morris day", "Disco / Funk"], ["rick james", "Disco / Funk"], ["aretha", "R&B / Soul"], ["otis redding", "R&B / Soul"], ["percy sledge", "R&B / Soul"], ["wilson pickett", "R&B / Soul"], ["clarence carter", "R&B / Soul"], ["ray charles", "R&B / Soul"], ["stevie wonder", "R&B / Soul"], ["tina turner", "R&B / Soul"], ["chaka khan", "R&B / Soul"], ["boyz ii men", "R&B / Soul"], ["john legend", "R&B / Soul"], ["diana ross", "R&B / Soul"], ["prince", "R&B / Soul"], ["four tops", "R&B / Soul"], ["spinners", "R&B / Soul"], ["supremes", "R&B / Soul"], ["temptations", "R&B / Soul"], ["platters", "R&B / Soul"], ["coasters", "R&B / Soul"], ["drifters", "R&B / Soul"], ["chiffons", "R&B / Soul"], ["little richard", "R&B / Soul"], ["fats domino", "R&B / Soul"], ["bo diddley", "R&B / Soul"], ["aaron neville", "R&B / Soul"], ["aron neville", "R&B / Soul"], ["janet jackson", "R&B / Soul"], ["earth", "R&B / Soul"], ["b b king", "R&B / Soul"], ["b.b. king", "R&B / Soul"], ["bb king", "R&B / Soul"], ["elvis", "Country"], ["george jones", "Country"], ["george strait", "Country"], ["blake shelton", "Country"], ["brad paisley", "Country"], ["chet atkins", "Country"], ["garth brooks", "Country"], ["carrie underwood", "Country"], ["miranda lambert", "Country"], ["little big town", "Country"], ["jason aldean", "Country"], ["charlie pride", "Country"], ["faith hill", "Country"], ["bellamy", "Country"], ["brooks & dunn", "Country"], ["charlie rich", "Country"], ["lady antebellum", "Country"], ["chely wright", "Country"], ["lee brice", "Country"], ["alabama", "Country"], ["alan jackson", "Country"], ["eddie rabbit", "Country"], ["brantley gilbert", "Country"], ["charlie daniels", "Country"], ["eric church", "Country"], ["gatlin", "Country"], ["jake owen", "Country"], ["dierks bentley", "Country"], ["luke bryan", "Country"], ["scotty mccreery", "Country"], ["keith urban", "Country"], ["darius rucker", "Country"], ["tim mcgraw", "Country"], ["trace adkins", "Country"], ["dwight yoakam", "Country"], ["chris ledoux", "Country"], ["chric ledoux", "Country"], ["jason michael carroll", "Country"], ["billy crash", "Country"], ["randy houser", "Country"], ["conway twitty", "Country"], ["johnny cash", "Country"], ["johnny paycheck", "Country"], ["merle haggard", "Country"], ["randy travis", "Country"], ["reba mcentire", "Country"], ["ricky van shelton", "Country"], ["shania twain", "Country"], ["sugarland", "Country"], ["toby keith", "Country"], ["tracy byrd", "Country"], ["trisha yearwood", "Country"], ["vern gosdin", "Country"], ["willie nelson", "Country"], ["wynonna", "Country"], ["kenny chesney", "Country"], ["rascal flatts", "Country"], ["sara evans", "Country"], ["lee ann womack", "Country"], ["clay walker", "Country"], ["clint black", "Country"], ["gretchen wilson", "Country"], ["montgomery gentry", "Country"], ["big & rich", "Country"], ["colt ford", "Country"], ["florida georgia", "Country"], ["thomas rhett", "Country"], ["sam hunt", "Country"], ["justin moore", "Country"], ["dustin lynch", "Country"], ["easton corbin", "Country"], ["chris young", "Country"], ["billy currington", "Country"], ["parmalee", "Country"], ["pistol annies", "Country"], ["the band perry", "Country"], ["lost trailers", "Country"], ["hunter hayes", "Country"], ["jamey johnson", "Country"], ["james otto", "Country"], ["jerrod niemann", "Country"], ["john michael montgomery", "Country"], ["kellie pickler", "Country"], ["lauren alaina", "Country"], ["hank williams", "Country"], ["alison krauss", "Country"], ["asleep at the wheel", "Country"], ["jimmy buffett", "Country"], ["jimmie buffett", "Country"], ["buffett", "Country"], ["cox family", "Country"], ["38 special", "Classic Rock"], ["aerosmith", "Classic Rock"], ["bad company", "Classic Rock"], ["boston", "Classic Rock"], ["bob seger", "Classic Rock"], ["bob segar", "Classic Rock"], ["springsteen", "Classic Rock"], ["cheap trick", "Classic Rock"], ["creedence", "Classic Rock"], ["doobie", "Classic Rock"], ["doors", "Classic Rock"], ["eagles", "Classic Rock"], ["fleetwood", "Classic Rock"], ["foreigner", "Classic Rock"], ["grateful dead", "Classic Rock"], ["guns n", "Classic Rock"], ["great white", "Classic Rock"], ["mellencamp", "Classic Rock"], ["journey", "Classic Rock"], ["kansas", "Classic Rock"], ["led zeppelin", "Classic Rock"], ["lynyrd", "Classic Rock"], ["night ranger", "Classic Rock"], ["pink floyd", "Classic Rock"], ["poison", "Classic Rock"], ["queen", "Classic Rock"], ["rod stewart", "Classic Rock"], ["steve miller", "Classic Rock"], ["styx", "Classic Rock"], ["survivor", "Classic Rock"], ["allman", "Classic Rock"], ["almond brothers", "Classic Rock"], ["black crowes", "Classic Rock"], ["moody blues", "Classic Rock"], ["rolling stones", "Classic Rock"], ["the who", "Classic Rock"], ["tom petty", "Classic Rock"], ["toto", "Classic Rock"], ["van halen", "Classic Rock"], ["whitesnake", "Classic Rock"], ["zz top", "Classic Rock"], ["alan parsons", "Classic Rock"], ["outfield", "Classic Rock"], ["starship", "Classic Rock"], ["mr mister", "Classic Rock"], ["mr. mister", "Classic Rock"], ["bon jovi", "Classic Rock"], ["bryan adams", "Classic Rock"], ["thorogood", "Classic Rock"], ["stevie ray", "Classic Rock"], ["omar", "Classic Rock"], ["steve winwood", "Classic Rock"], ["winwood", "Classic Rock"], ["u2", "Classic Rock"], ["big country", "Classic Rock"], ["cheryl", "Pop"], ["john fogerty", "Classic Rock"], ["bonnie raitt", "Classic Rock"], ["stevie nicks", "Classic Rock"], ["billy idol", "Classic Rock"], ["robert palmer", "Classic Rock"], ["rick springfield", "Classic Rock"], ["red hot chili", "Rock"], ["coldplay", "Rock"], ["maroon 5", "Rock"], ["nickelback", "Rock"], ["onerepublic", "Rock"], ["one republic", "Rock"], ["rehab", "Rock"], ["uncle kracker", "Rock"], ["unkle cracker", "Rock"], ["santana", "Rock"], ["the police", "Rock"], ["sting", "Rock"], ["the cars", "Rock"], ["cars", "Rock"], ["the cure", "Rock"], ["b-52", "Rock"], ["peter gabriel", "Rock"], ["adele", "Pop"], ["air supply", "Pop"], ["alanis", "Pop"], ["billy joel", "Pop"], ["billy ocean", "Pop"], ["britney", "Pop"], ["celine", "Pop"], ["cher", "Pop"], ["christina aguilera", "Pop"], ["fergie", "Pop"], ["gwen stefani", "Pop"], ["hall & oates", "Pop"], ["justin bieber", "Pop"], ["justin timberlake", "Pop"], ["kelly clarkson", "Pop"], ["lady gaga", "Pop"], ["lionel richie", "Pop"], ["lorde", "Pop"], ["madonna", "Pop"], ["miley", "Pop"], ["olivia newton", "Pop"], ["p nk", "Pop"], ["pink", "Pop"], ["paul mccartney", "Pop"], ["paul simon", "Pop"], ["pet shop", "Pop"], ["peter cetera", "Pop"], ["phil collins", "Pop"], ["richard marx", "Pop"], ["robin thicke", "Pop"], ["sean kingston", "Pop"], ["sheryl crow", "Pop"], ["taylor swift", "Pop"], ["wham", "Pop"], ["whitney", "Pop"], ["chicago", "Pop"], ["bee gees", "Pop"], ["everly", "Pop"], ["b j thomas", "Pop"], ["b.j. thomas", "Pop"], ["bj thomas", "Pop"], ["linda ron", "Pop"], ["lionel", "Pop"], ["maroon", "Pop"], ["gwen", "Pop"], ["christmas", "Holiday"], ["mantovani", "Standards / Easy"], ["studio 99", "Karaoke / Covers"], ["various", "Soundtrack / Various"], ["soundtrack", "Soundtrack / Various"], ["vh1", "Soundtrack / Various"], ["natalie macmaster", "Folk / World"]];
const MERGE = { 'Folk / World':'Other','Holiday':'Other','Karaoke / Covers':'Other','Standards / Easy':'Other' };
function norm(s){return s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9& ]+/g,' ').replace(/\s+/g,' ').trim();}
function genreOf(a){const n=norm(a);for(const [kw,g] of RULES) if(n.includes(kw)) return MERGE[g]||g; return 'Other';}

/* ---------- scan the folder + build the song list (once) ---------- */
function walk(dir, rel, out){
  let names; try{ names = fs.readdirSync(dir); }catch(_){ return; }
  for(const name of names){
    if(name.startsWith('.')) continue;
    const full = path.join(dir,name), r = rel ? rel+'/'+name : name;
    let st; try{ st = fs.statSync(full); }catch(_){ continue; }
    if(st.isDirectory()) walk(full, r, out);
    else if(AUDIO.test(name)) out.push({ r, size: st.size });
  }
}
let CATALOG = null;
function buildCatalog(){
  if(CATALOG) return CATALOG;
  const files = []; walk(MUSIC_DIR, '', files);
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const tracks = files.map(f => {
    const parts = f.r.split('/');
    const artist = parts[0] || '(unknown)';
    const album = parts.length >= 3 ? parts[1] : '(loose)';
    const title = (parts[parts.length-1] || '').replace(/\.[^.]+$/, '');
    return { t:title, a:artist, al:album, s:Math.round(f.size/1048576*10)/10, p:f.r, g:genreOf(artist), d:'' };
  });
  tracks.sort((x,y)=> (x.a+'|'+x.al+'|'+x.t).toLowerCase() < (y.a+'|'+y.al+'|'+y.t).toLowerCase() ? -1 : 1);
  tracks.forEach((t,i)=>{ t.c = L[Math.floor(i/10)%L.length] + (i%10); });
  const am={}, gm={}, albums=new Set(); let mb=0;
  for(const t of tracks){ am[t.a]=(am[t.a]||0)+1; gm[t.g]=(gm[t.g]||0)+1; albums.add(t.a+'|'+t.al); mb+=t.s; }
  const artists = Object.keys(am).sort((a,b)=>a.toLowerCase()<b.toLowerCase()?-1:1).map(n=>({n,c:am[n]}));
  const genres = Object.entries(gm).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).map(([n,c])=>({n,c}));
  const stats = { tracks:tracks.length, artists:artists.length, albums:albums.size, gb:Math.round(mb/1024*10)/10 };
  CATALOG = { base:'', tracks, artists, genres, stats };
  console.log('  Song list ready: ' + tracks.length + ' tracks, ' + artists.length + ' artists.');
  return CATALOG;
}

/* ---------- stream one track (with seek support) ---------- */
function streamAudio(req, res, rel){
  const safe = path.normalize(rel).replace(/^(\.\.(\/|\\|$))+/, '');
  const file = path.join(MUSIC_DIR, safe);
  if(!file.startsWith(MUSIC_DIR)){ res.writeHead(400); return res.end('bad path'); }
  let st; try{ st = fs.statSync(file); }catch(_){ res.writeHead(404); return res.end('not found'); }
  const range = req.headers.range;
  if(range){
    const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
    let start = parseInt(m[1] || '0', 10); let end = m[2] ? parseInt(m[2], 10) : st.size - 1;
    if(isNaN(start)) start = 0; if(isNaN(end) || end >= st.size) end = st.size - 1;
    res.writeHead(206, { 'Content-Range':`bytes ${start}-${end}/${st.size}`, 'Accept-Ranges':'bytes', 'Content-Length':end-start+1, 'Content-Type':'audio/mpeg' });
    fs.createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Length':st.size, 'Accept-Ranges':'bytes', 'Content-Type':'audio/mpeg' });
    fs.createReadStream(file).pipe(res);
  }
}

/* ---------- the web server ---------- */
const INDEX = fs.readFileSync(path.join(__dirname, 'index.html'));
const server = http.createServer((req, res) => {
  const u = url.parse(req.url, true);
  if(u.pathname === '/'){ res.writeHead(200, {'Content-Type':'text/html'}); return res.end(INDEX); }
  if(u.pathname === '/api/catalog'){ res.writeHead(200, {'Content-Type':'application/json'}); return res.end(JSON.stringify(buildCatalog())); }
  if(u.pathname === '/audio'){ return streamAudio(req, res, u.query.p || ''); }
  res.writeHead(404); res.end('not found');
});
const PORT = process.env.PORT || 8080;
server.listen(PORT, '0.0.0.0', () => {
  const ifaces = os.networkInterfaces(); const ips = [];
  for(const k in ifaces) for(const i of ifaces[k]) if(i.family === 'IPv4' && !i.internal) ips.push(i.address);
  console.log('\n  🎵  Franky\'s Jukebox is ON.\n');
  console.log('  On THIS Mac:        http://localhost:' + PORT);
  ips.forEach(ip => console.log('  On phones (Wi-Fi):  http://' + ip + ':' + PORT));
  console.log('\n  Music folder: ' + MUSIC_DIR);
  console.log('  Keep this window open while people listen. Close it to stop the jukebox.\n');
});
