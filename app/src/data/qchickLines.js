// 太平G米花的台詞。要改文字改這裡就好，不用動程式。主要讀者是家長與民眾，用語親切、一次一句短話。
// face 是表情：wave 揮手、happy 開心、think 思考、wow 驚訝。

export const LINES = {
  opening: { face: 'wave', text: '歡迎來到太平群島！我是太平G米花。太平國小孩子們的學習成果都在這裡，想從哪裡開始？' },
  welcomeBack: { face: 'happy', text: '歡迎回來！想看什麼，點我一下就好。' },
  menu: { face: 'happy', text: '有什麼我可以幫忙的嗎？' },
  games: { face: 'happy', text: '想玩哪一個？過關就能拿到一顆彩蛋！' },
  gameCat: { face: 'think', text: '校長在太平本島的校長室附近。拉近一點，點她的名牌「聊聊」，她會請你幫忙找太平Q喵。' },
  pickClass: { face: 'think', text: '每一屆都有自己的島，想看哪一班的作品？' },
  exploreFree: { face: 'happy', text: '好的！拖曳畫面可以移動，按住滑鼠右鍵拖曳可以轉角度，滾輪可以放大；用平板就用兩根手指。點島名或格子能直接飛過去。' },
  quietOn: { face: 'think', text: '好，我先安靜。還是可以隨時點我。' },
  quietOff: { face: 'happy', text: '我回來了！之後到新的島，我會再幫你介紹。' },
  slots: { face: 'think', text: '共用平板的話，可以各選一格，進度就不會混在一起，也不用填名字。現在要用哪一格？' },
  slotPicked: (n) => ({ face: 'happy', text: `好的，現在用第 ${n} 格。` }),
  clearAsk: (n) => ({ face: 'wow', text: `確定要清除第 ${n} 格嗎？清除後，我會當成第一次見面。` }),
  cleared: (n) => ({ face: 'happy', text: `第 ${n} 格清好了。` }),
  tourPickClass: { face: 'think', text: '接下來是班級島，每一班都有自己的島。想先看哪一班？我帶你飛過去。' },
  tourEnd: { face: 'wow', text: '導覽結束，謝謝你陪我逛一圈！接下來想看什麼？' },
};

// 功能介紹：一次一句
export const HELP = [
  { face: 'wave', text: '每座班級島都是一屆孩子。點島名或地上的格子，就能看到這裡的作品。' },
  { face: 'happy', text: '孩子的成果越多，島就越大，每 10 件升一級。成果提到閱讀、AI、防災這些主題時，島上也會長出對應的布景。' },
  { face: 'think', text: '用滑鼠：左鍵拖曳移動，右鍵拖曳轉角度，滾輪縮放。用觸控板：兩指滑動移動，按住 Shift 滑動轉角度，兩指開合縮放。右邊也有按鈕可以按。' },
  { face: 'think', text: '右上角的「全景」可以回到整片群島；下方的按鈕能暫停畫面、切換鳥瞰。' },
  { face: 'happy', text: '作品可以直接在這裡打開看，也能用「另開」在新分頁看，還能給孩子留言鼓勵。' },
  { face: 'wow', text: '點大人的名牌可以和他們聊天！校長、叔公、總務主任和五甲黃薇老師都有事想請你幫忙，完成了能拿到彩蛋。' },
];

/** 導覽的一站：cluster 省略表示全景。 */
export const TOUR = [
  { stop: 'home', face: 'wave', text: () => '這就是太平群島！中間是太平本島，周圍的班級島各是一屆孩子，會跟著他們一起長大。' },
  { stop: 'class' }, // 由訪客自己選班，台詞是 LINES.tourPickClass 與 islandIntro
  { stop: 'campus', face: 'think', text: () => '這是太平校園島，照真實校園縮小蓋的，校門、球場、夢想雞舍都找得到。' },
  { stop: 'reading', face: 'wow', text: ({ month }) => `這是閱讀島！這個月的書展主題是「${month.theme}」，書單和孩子的閱讀成果都在這裡。` },
  { stop: 'grad', face: 'happy', text: ({ cluster }) => `畢業後，島會漂到外圈變成小島，這座是「${cluster.name}」。作品一直都在，隨時能回來看。` },
];

/** 第一次登上某座島時說的話。 */
export function islandIntro({ cluster, count, month }) {
  if (cluster.id === 'reading') {
    return { face: 'wow', text: `這個月的書展主題是「${month.theme}」，可以看書單、問題卡和孩子的閱讀成果。` };
  }
  if (cluster.id === 'hub') return { face: 'wave', text: `這裡是太平本島，全校與跨年級活動的成果放在這裡，共有 ${count} 件。` };
  if (cluster.id === 'campus') return { face: 'think', text: '這是照真實校園縮小蓋的校園島，點格子認識校園的每個角落。' };
  if (cluster.small) return { face: 'happy', text: `這是「${cluster.name}」的小島，${count} 件成果都留在這裡。` };
  if (!count) return { face: 'think', text: `這是${cluster.name}的島，正在等第一件作品上架喔！` };
  return { face: 'happy', text: `這是${cluster.name}的島，已經有 ${count} 件成果了。點地上的格子就能看！` };
}
