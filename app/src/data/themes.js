// 內容主題：看成果的「標題與說明」在講什麼，島上就長出對應的布景（和科目無關）。
// 例如標題提到 AI，那座島就會多一格「AI 機器人基地」；提到書展、繪本，就多一格「閱讀書香園」。
// 要加新主題：這裡加一筆（關鍵字、名稱），再到 scene/themeScenes.js 加同名的布景。
// ground：地面材質（scene/landmarks.js 的 GROUND）。
// title：標題出現就算。desc：說明出現才算；說明通常很長、常順帶提到別的事，所以只放很明確的字。

export const THEMES = [
  {
    id: 'reading', ground: 'stone', name: '閱讀書香園',
    title: /書展|閱讀|共讀|讀書|繪本|得報|圖書|讀見/, desc: /主題書展|繪本|共讀/,
    text: '書展、繪本、得報與閱讀分享的成果，讓這裡長出一片可以看書的地方。',
  },
  {
    id: 'ai', ground: 'stone', name: 'AI 機器人基地',
    // 前後不能是英文字母，才不會把 rain、said 當成 AI
    title: /(^|[^A-Za-z])AI([^A-Za-z]|$)|人工智慧|機器人|人機協作/i, desc: /(^|[^A-Za-z])AI([^A-Za-z]|$)|人工智慧|機器人|Gemini|ChatGPT/,
    text: '和 AI、機器人一起學習的成果，機器人就會來島上報到。',
  },
  {
    id: 'digital', ground: 'stone', name: '數位學習站',
    title: /數位|雲端|HiTeach|Hi-?teach|Padlet|PaGamO|Canva|平板/i, desc: /平板|Padlet|PaGamO|Canva/i,
    text: '用平板、雲端心智圖和線上工具完成的成果。',
  },
  {
    id: 'earth', ground: 'lawn', name: '永續地球村',
    title: /SDG|永續|環保|平等|公平/i, desc: /SDG|永續|環保|回收|recycle/i,
    text: '環保、平等與永續發展目標（SDGs）的成果。',
  },
  {
    id: 'nature', ground: 'lawn', name: '香草小農場',
    title: /香草|植物|插秧|水稻|食農|向日葵|生態|水生|認識米|托斯卡尼|柚子/, desc: /香草|食農|桂圓|生態池/,
    text: '種植、食農與觀察自然的成果。',
  },
  {
    id: 'festival', ground: 'stone', name: '節慶廣場',
    title: /聖誕|萬聖|中秋|教師節|校慶|畢業|新希望|Christmas|Halloween|trick-or-treat|Moon Festival|薑餅/i, desc: /聖誕|萬聖|校慶/,
    text: '校慶、聖誕、萬聖節和各種節日的成果。',
  },
  {
    id: 'art', ground: 'lawn', name: '創作花園',
    title: /藝術|創作|美術|畫|作品|貝多芬|彌生|蒙娜麗莎|花盆|手作|\bart\b|collage|sketch|picasso|ornament/i, desc: /素描|藝術流派|藝術領域/,
    text: '畫畫、手作、音樂與立體創作的成果。',
  },
  {
    id: 'safety', ground: 'street', name: '防災小站',
    title: /防災|地震|避難|earthquake|emergency|unsafe/i, desc: /防災|避難|地震/,
    text: '認識地震、防災與保護自己的成果。',
  },
  {
    id: 'travel', ground: 'sand', name: '世界與家鄉',
    title: /家鄉|東平宮|走讀|戶外教育|地球村|羅浮宮|countries|鏡頭下的太平|太平美景/i, desc: /家鄉|countries|世界各國/i,
    text: '認識家鄉、走出校園、看看世界的成果。',
  },
  {
    id: 'move', ground: 'stone', name: '動感舞台',
    title: /律動|舞躍|跳舞|舞蹈|運動會|接力/, desc: /律動|舞蹈/,
    text: '跳舞、律動與運動的成果。',
  },
];

export const THEME = Object.fromEntries(THEMES.map((t) => [t.id, t]));

/** 這筆成果屬於哪些內容主題（可以不只一個，也可能沒有）。 */
export function themesOf(record) {
  const title = record.title || '';
  const desc = record.desc || '';
  return THEMES.filter((t) => t.title.test(title) || t.desc.test(desc)).map((t) => t.id);
}
