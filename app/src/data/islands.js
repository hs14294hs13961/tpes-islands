// 太平群島的單一設定來源：島在哪、每格是什麼、島上有誰。
// 座標是尖頂六角形的 axial (q, r)；r 越大越靠近鏡頭（南方）。
// 加島、改格局、換老師，只改這個檔案。
// 班級島和太平本島會依成果自動長大：件數決定大小（islandGrowth.js），內容主題決定布景（themes.js）。
import { THEME } from './themes.js';
import { islandCells, levelOf, placeIslands, tilesByLevel } from './islandGrowth.js';

export const SCHOOL = {
  name: '太平群島',
  en: 'TAIPING ISLANDS',
  school: '新竹縣關西鎮太平國民小學',
  // 老師上傳成果仍在電子書櫃
  uploadUrl: 'https://script.google.com/a/macros/tpes.hcc.edu.tw/s/AKfycbyzgcnqi0FfQzPmVZv7503wCspJNTwYMViYlbnIdPQ2ZdDHCZK90GeBCkwLJp4wmNCO/exec',
  // 電子書櫃的唯讀資料介面（只回傳上架成果的公開欄位）
  apiUrl: 'https://script.google.com/macros/s/AKfycbyzgcnqi0FfQzPmVZv7503wCspJNTwYMViYlbnIdPQ2ZdDHCZK90GeBCkwLJp4wmNCO/exec?api=islands',
  // 閱讀島內容表的唯讀介面（獨立的 Apps Script，部署後把網址填在這裡；空字串＝用內建 reading.json）
  readingApiUrl: 'https://script.google.com/macros/s/AKfycby02HfGXZnDwb-CrnGh5MJWlNm8AT1c0zZA2SZkeZttXTutywqKsqJX9DV36lQsIJPz/exec',
  // 3D 校園地圖：GitHub Pages 上和群島同一個網域，小遊戲過關可以直接寫進群島的存檔
  mapUrl: mapUrl(),
};

function mapUrl() {
  if (typeof location === 'undefined') return 'https://hs14294hs13961.github.io/tpes-3d-map/';
  if (location.hostname === 'localhost') return 'http://localhost:5173/';
  return new URL(location.pathname.includes('/preview/') ? '../../tpes-3d-map/preview/' : '../tpes-3d-map/', location.href).href;
}

// 品牌色（PRD 第 7 節：仙草花紫＋小雞橘）
export const PALETTE = {
  primary: '#6B5B95',
  accent: '#EF8A3C',
  leaf: '#7FA66A',
  paper: '#FBF6EC',
  ink: '#2B201C',
};

const GRADE_NAME = ['', '一', '二', '三', '四', '五', '六'];

// 班級島的位置：依「目前年級」排，從西邊開始順時針繞。
// 這是最靠近本島的位置；島長大以後會自動沿同一個方向往外移，不用改這裡
const CLASS_SLOTS = [[-5, 1], [-3, -3], [1, -5], [5, -5], [6, -1]];
// 離鏡頭最近、看起來最大的位置，留給累積成果最多的班級。
// 不然件數較少的島站在這裡，會因為近大遠小，看起來反而比成果最多的島還大。
const FRONT_SLOT = [4, 3];

// 屆別島：以入學學年度為身分（PRD 決策 A2），男女人數跟著這一屆走（115 學年實際人數）
export const COHORTS = [
  { entry: 115, boys: 5, girls: 4 },
  { entry: 114, boys: 2, girls: 4 },
  { entry: 113, boys: 3, girls: 2 },
  { entry: 112, boys: 2, girls: 3 },
  { entry: 111, boys: 3, girls: 2 },
  { entry: 110, boys: 2, girls: 2 },
];

// 導師依「目前年級」配（每年 8 月改這裡）；來源：教師名冊.xlsx
export const HOMEROOM = { 1: '李曉櫻', 2: '羅梅華', 3: '潘宛宜', 4: '邱惠雯', 5: '黃薇', 6: '盧志玲' };

// 科目 → 地標類型
export const SUBJECT_TYPE = {
  國語: 'books', 英語: 'english', 數學: 'math', 自然: 'greenhouse', 社會: 'globe',
  藝術: 'art', 健體: 'sports', 綜合: 'campfire', 生活: 'garden', 客語: 'hakka',
  主題活動: 'stage', 太平歲閱: 'library', 農情永續: 'farm', 智造太平: 'maker', 社團: 'club',
};

// 一座島的前 7 格：中心＋外圈 6 格，依這個順序長出來；第 8 格起由 islandGrowth.js 繼續往外排
export const RING = [[0, 0], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];

// 固定的島（不隨學年變動）
const FIXED = [
  {
    id: 'hub', name: '太平本島', en: 'TAIPING MAIN ISLAND', center: [0, 0], dataKey: 'hub',
    tagline: '校長、主任與組長在這裡；跨年級與全校活動的成果都放在本島',
    tiles: [
      { name: '主題活動廣場', type: 'plaza', ground: 'stone', subject: '主題活動' },
      { name: '校長室', type: 'principal', ground: 'lawn' },
      { name: '英語村', type: 'english', ground: 'lawn' },
      { name: '太平歲閱館', type: 'library', ground: 'stone', subject: '太平歲閱', link: { cluster: 'reading', label: '到閱讀島看本月書展' } },
      { name: '行政中心', type: 'office', ground: 'stone' },
      { name: '農情永續田', type: 'farm', ground: 'farm', subject: '農情永續' },
      { name: '智造太平工坊', type: 'maker', ground: 'stone', subject: '智造太平' },
    ],
    people: [
      { role: '校長', name: '黃春嫺', gender: 'f', tile: 1 },
      { role: '教導主任', name: '陳美華', gender: 'f', tile: 4, prop: 'clipboard' },
      { role: '總務主任', name: '莊紹群', gender: 'm', tile: 4, prop: 'clipboard' },
      { role: '幹事', name: '李易霖', gender: 'm', tile: 4 },
      { role: '教學組長', name: '楊瑞華', gender: 'f', tile: 0 },
      { role: '學務組長', name: '簡翠華', gender: 'f', tile: 0 },
      { role: '英文老師', name: '鄧芸妃', gender: 'f', tile: 2, prop: 'book' },
    ],
  },
  {
    id: 'campus', name: '太平校園島', en: 'CAMPUS ISLE', center: [-1, 5],
    tagline: '真實校園的縮小版；也可以走進 3D 校園地圖，到處走走看',
    link: { map: true, label: '走進 3D 校園地圖 ↗' },
    // 依真實校園配置：校門在最南端，進門是水池，正中央是球場，後方是教學大樓與司令台
    tiles: [
      { name: '球場', type: 'court', ground: 'lawn', bare: true, desc: '校園正中央，紅色跑道圍著綠色球場，下課時最熱鬧的地方。' },
      { name: '樹屋', type: 'treehouse', ground: 'lawn', bare: true, desc: '太平樹屋：兩根彩色水泥管撐起木平台，旁邊就是老樹和稻田。' },
      { name: '水池', type: 'pond', ground: 'lawn', bare: true, desc: '一進校門就看得到的水池，有睡蓮、白鷺和停在枝頭的八哥。' },
      { name: '水稻田', type: 'paddy', ground: 'lawn', bare: true, desc: '學校自己的小稻田，旁邊還種著太平G米花最愛的仙草。' },
      { name: '夢想雞舍', type: 'coop', ground: 'lawn', bare: true, desc: '太平國小 27 屆夢想雞舍，由孩子們一起照顧。' },
      { name: '教學大樓', type: 'campus', ground: 'stone', bare: true, noWalk: true, desc: 'U 形的兩層樓校舍，屋頂鋪著太陽能板，把司令台抱在中間。' },
      { name: '司令台', type: 'campusStage', ground: 'stone', bare: true, noWalk: true, desc: '波浪頂棚下的舞台，背牆與底座的彩繪都是校園裡真實的壁畫。' },
      { name: '校門', type: 'gate', ground: 'street', bare: true, at: [-1, 2], desc: '新竹縣關西鎮太平國民小學，歡迎光臨。' },
    ],
    people: [
      { role: '叔公', gender: 'm', tile: 0, worker: true, age: 'mid' },
      { role: '叔公', gender: 'm', tile: 4, worker: true, age: 'old' },
      { role: '叔公', gender: 'm', tile: 7, worker: true, age: 'old' },
    ],
  },
  {
    id: 'grad-109', name: '114 學年畢業生', en: 'CLASS OF 114', center: [-8, -2], small: true, entry: 109,
    tagline: '畢業後整座島會漂到外圈，成果一直留著',
    tiles: [{ name: '畢業紀念亭', type: 'pavilion', ground: 'lawn' }],
    people: [],
  },
  {
    // 不隨學年變動；內容每月換，由閱讀島內容表控制。guest：不算在島民人數裡
    id: 'reading', name: '閱讀島', en: 'READING ISLE', center: [-6, 5], bridgeFrom: 'campus',
    tagline: '全校一起讀的每月主題書展：書單、問題卡、文章、學習單與大家的閱讀成果',
    tiles: [
      { name: '主題書展館', type: 'bookHall', ground: 'stone', section: 'hall', bare: true },
      { name: '書櫃長廊', type: 'bookShelves', ground: 'lawn', section: 'books' },
      { name: '問題卡亭', type: 'quizBooth', ground: 'lawn', section: 'questions' },
      { name: '得報閱報亭', type: 'newsstand', ground: 'stone', section: 'articles' },
      { name: '學習單小屋', type: 'sheetHut', ground: 'lawn', section: 'sheets' },
      { name: '四大家族擂台', type: 'familyStage', ground: 'stone', section: 'events' },
      { name: '閱讀成果廊', type: 'readingGallery', ground: 'lawn', section: 'gallery' },
    ],
    people: [
      { role: '故事媽媽', gender: 'f', tile: 5, guest: true },
      { student: true, gender: 'm', tile: 1, guest: true },
      { student: true, gender: 'f', tile: 6, guest: true },
    ],
  },
];

// 閱讀島格子上的數字與旗幟顏色，都跟著目前的書展
function readingIsland(f, reading) {
  const m = reading.months[reading.current];
  const counts = { books: m.books.length, questions: m.questions.length, articles: m.articles.length, sheets: reading.worksheets.length, events: m.events.length, gallery: reading.recordCount };
  return {
    ...f, kind: f.id,
    sub: `${m.month} 月書展・SDG ${m.sdg}`,
    tiles: f.tiles.map((t) => ({ ...t, count: counts[t.section], month: m, color: m.color })),
  };
}

/** 還沒有專屬地標的科目（電子書櫃之後新增的），先用展示亭。 */
const subjectTile = ([subject, count]) => ({ name: subject, type: SUBJECT_TYPE[subject] || 'showcase', ground: 'lawn', count, subject });

/** 一座會長大的島：原本固定的格子之後，補上內容主題的布景，剩下的是等新成果上架的花草地。 */
function growTiles(tiles, themes, size, turn) {
  const out = [...tiles];
  const ranked = Object.entries(themes); // 件數多的在前
  const room = Math.max(0, size - tiles.length);
  ranked.slice(0, room).forEach(([id, count]) => {
    out.push({ name: THEME[id].name, type: 'theme', theme: id, ground: THEME[id].ground, count, desc: THEME[id].text });
  });
  while (out.length < size) {
    out.push({ name: '新生草地', type: 'meadow', ground: 'lawn', desc: '島長大後新長出來的土地，等著更多成果上架。' });
  }
  // 小布景：還沒輪到自己一格的主題先擺，其他主題再輪流，讓整座島都看得出在學什麼
  const props = [...ranked.slice(room), ...ranked.slice(0, room)].map(([id]) => id);
  if (props.length) tiles.forEach((t, i) => { out[i] = { ...t, prop: props[i % props.length] }; });
  const cells = islandCells(out.length, RING, turn);
  return out.map((t, i) => ({ ...t, at: cells[i] }));
}

/**
 * 依目前學年度與成果資料，組出完整群島。
 * 班級島：中心＝教室、接著成果館與每一個有成果的科目，再來是內容主題的布景。
 * 班級島與太平本島的大小看累積件數，每 10 件升一級；校園島、閱讀島、畢業生島維持固定大小。
 */
export function buildIslandList(currentYear, data, reading) {
  const none = { total: 0, subjects: {}, themes: {} };
  const classes = COHORTS.map((c) => {
    const grade = currentYear - c.entry + 1;
    const stats = data.cohorts?.[c.entry] || none;
    const tiles = [
      // 五甲教室有閱讀角，照真實教室做成剖面
      grade === 5
        ? { name: '五甲教室・閱讀角', type: 'readingCorner', ground: 'lawn', desc: '五甲教室裡的閱讀角：巧拼地墊、一櫃子的書，還有大貓熊和大象陪著看書。', link: { cluster: 'reading', label: '到閱讀島看本月書展' } }
        : { name: `${GRADE_NAME[grade]}甲教室`, type: 'classroom', ground: 'lawn' },
      { name: '成果館', type: 'gallery', ground: 'stone', count: stats.total },
      ...Object.entries(stats.subjects).map(subjectTile),
    ];
    const count = c.boys + c.girls;
    return {
      id: `c${c.entry}`, kind: 'class', grade, entry: c.entry,
      name: `${GRADE_NAME[grade]}年甲班`, en: `GRADE ${grade} ISLAND`,
      sub: `${c.entry} 學年入學・${count} 位同學`,
      tagline: `${c.entry} 學年入學的這一屆，一起長大的島`,
      total: stats.total, themes: stats.themes, tiles,
      people: [
        { role: `${GRADE_NAME[grade]}年級導師`, name: HOMEROOM[grade], gender: 'f', tile: 0 },
        ...Array.from({ length: count }, (_, i) => ({ student: true, gender: i < c.boys ? 'm' : 'f', tile: i })),
      ],
    };
  });

  // 成果最多的班級站最前面（件數一樣時年級高的優先），其他班照年級順序從左邊繞過去
  const byGrade = [...classes].sort((a, b) => a.grade - b.grade);
  const front = byGrade.reduce((a, b) => (b.total >= a.total ? b : a));
  front.center = FRONT_SLOT;
  byGrade.filter((c) => c !== front).forEach((c, i) => { c.center = CLASS_SLOTS[i]; });

  const [hub, campus, grad, isle] = FIXED.map((f) => {
    const stats = f.dataKey ? data[f.dataKey] : null;
    const tiles = f.tiles.map((t, i) => ({ ...t, at: t.at || RING[i], count: t.subject && stats ? stats.subjects[t.subject] || 0 : undefined }));
    return { ...f, kind: f.id, total: stats?.total, themes: stats?.themes, tiles };
  });
  // 本島原本沒有的科目也要看得到
  const known = new Set(hub.tiles.map((t) => t.subject));
  hub.tiles.push(...Object.entries(data.hub?.subjects || {}).filter(([s]) => !known.has(s)).map(subjectTile));

  const growing = [hub, ...classes];
  growing.forEach((g) => { g.level = levelOf(g.total || 0); });
  const sizes = tilesByLevel(growing.map((g) => ({ level: g.level, fixed: g.tiles.length, themes: Object.keys(g.themes || {}).length })));
  growing.forEach((g) => {
    // 新土地從背對本島的那一側先長，才不會往本島擠
    const [q, r] = g.center;
    g.tiles = growTiles(g.tiles, g.themes || {}, sizes[g.level], Math.atan2(1.5 * r, Math.sqrt(3) * (q + r / 2)) - Math.PI / 2);
  });

  const all = [hub, ...classes, campus, grad, readingIsland(isle, reading)];
  // 本島、校園島、閱讀島先卡位，班級島再依序往外排，畢業生小島在最外圈
  const order = [all[0], all[classes.length + 1], all[classes.length + 3], ...classes, all[classes.length + 2]];
  placeIslands(order.map((i) => ({ center: i.center, cells: i.tiles.map((t) => t.at) }))).forEach((c, i) => { order[i].center = c; });
  return all;
}
