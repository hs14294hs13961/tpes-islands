// 太平群島進入點：讀資料 → 蓋島 → 放人 → 掛介面 → 開始動畫。
import * as THREE from 'three';
import { CSS2DRenderer } from 'three/addons/CSS2DRenderer.js';
import { SCHOOL, buildIslandList } from './data/islands.js';
import { loadData } from './data/records.js';
import { loadReading, readingRecords } from './data/reading.js';
import { buildWorld } from './scene/world.js';
import { createEnv } from './scene/env.js';
import { createMapControls } from './scene/mapControls.js';
import { createPeople } from './scene/people.js';
import { loadCharacters } from './scene/characters.js';
import { createLabels } from './ui/labels.js';
import { createHud } from './ui/hud.js';
import { createDialog } from './ui/dialog.js';
import { createGuide } from './ui/guide.js';
import { createQChick } from './scene/qchick.js';
import { createQCat } from './scene/qcat.js';
import { createEggMarkers } from './scene/eggMarkers.js';
import { createEggs } from './ui/eggs.js';
import { createStaffTalk } from './ui/staffTalk.js';
import { createGameOverlay } from './ui/gameOverlay.js';
import { loadSocial } from './data/social.js';
import { createMusic } from './audio/music.js';
import { liveMode } from './scene/env.js';
import { GLOW, HEX } from './scene/kit.js';

const mobile = matchMedia('(max-width: 760px)').matches;
const stage = document.getElementById('stage');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // 建築和樹都不動，影子不用每張畫面重算，見動畫迴圈
renderer.toneMapping = THREE.NeutralToneMapping;
stage.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer({ element: document.getElementById('labels') });
labelRenderer.setSize(innerWidth, innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(mobile ? 40 : 32, innerWidth / innerHeight, 1, 1200);

// 操作方式（拖曳移動、右鍵轉角度、觸控板、鍵盤）都在 scene/mapControls.js
const controls = createMapControls(camera, renderer.domElement, { overlay: document.getElementById('labels') });

const [data, reading] = await Promise.all([loadData(), loadReading()]);
reading.recordCount = readingRecords(data, reading).length;
const islands = buildIslandList(data.currentYear, data, reading);
const world = buildWorld(scene, islands);
const people = createPeople(scene, world.clusters, { onTalk: (p) => talkTo(p) });
loadCharacters(people.upgrade); // 不等模型，先讓島浮出來，下載好的島民再換裝

// ── 鏡頭 ─────────────────────────────────────────────

// 島會越長越大，全景的位置和距離要照現在每座島的實際範圍算
const main = world.clusters.filter((c) => !c.small);
const bounds = new THREE.Box3();
main.forEach((c) => c.tiles.forEach((t) => bounds.expandByPoint(t.pos)));
bounds.expandByScalar(HEX);
const size = bounds.getSize(new THREE.Vector3());
const extent = Math.max(size.x, size.z) / 2; // 群島半徑
const home = { target: bounds.getCenter(new THREE.Vector3()).setY(0), dist: 175, polar: 0.82 };

/** 找最近、又能把所有島放進畫面的距離；上下要留給標題列和工具列。 */
function fitHome() {
  const up = Math.sin(home.polar), back = Math.cos(home.polar); // 地面往前一公尺，在畫面上的高度與深度變化
  const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const tanX = tanY * camera.aspect;
  const portrait = camera.aspect < 0.8;
  const top = portrait ? 0.6 : 0.74, bottom = portrait ? 0.66 : 0.76, side = portrait ? 1.15 : 0.94; // 手機直式很窄，最外側的島允許超出一點點，不然全部縮得太小
  // 地面上的點 z（相對視線中心 rel）：畫面高度＝ -rel·back / ((d - rel·up)·tanY)。
  // 由此反推上緣、下緣剛好貼齊時，視線中心各要放在哪裡；下緣的位置不超過上緣的，就代表放得下
  const solve = (d) => {
    const tzTop = bounds.min.z + (d * top * tanY) / (back - top * tanY * up);
    const tzBottom = bounds.max.z - (d * bottom * tanY) / (back + bottom * tanY * up);
    const tz = (tzTop + tzBottom) / 2;
    const nearDepth = d - (bounds.max.z - tz) * up; // 最靠近鏡頭的那一排最寬
    return { ok: tzBottom <= tzTop && nearDepth * tanX * side >= size.x / 2, tz };
  };
  let d = 120;
  while (d < 1000 && !solve(d).ok) d += 5;
  home.dist = d;
  home.target.set((bounds.min.x + bounds.max.x) / 2, 0, solve(d).tz);
  controls.maxDistance = Math.max(380, d * 1.35);
  camera.far = Math.max(1200, controls.maxDistance * 4);
  camera.updateProjectionMatrix();
}
fitHome();
const margin = 25; // 視線中心可以移到最外圈的島再多一點
const all = new THREE.Box3();
world.clusters.forEach((c) => all.expandByPoint(c.center));
all.union(bounds);
controls.bounds = { minX: all.min.x - margin, maxX: all.max.x + margin, minZ: all.min.z - margin, maxZ: all.max.z + margin };
const env = createEnv(scene, { lamps: world.lamps, haloMat: world.haloMat, mobile, extent, center: home.target, viewDist: home.dist });

function flyTo(target, dist, polar = 0.9, azimuth = null) {
  controls.flyTo(target, dist, polar, azimuth);
}

function goHome(instant = false) {
  if (instant) controls.jumpTo(home.target, home.dist, home.polar, 0);
  else flyTo(home.target, home.dist, home.polar, 0);
}
goHome(true);

let onTileOpen = null; // 太平Q喵躲在設施裡：點開那一格牠才跑出來
function pick({ cluster, tile }) {
  if (tile) flyTo(tile.pos.clone().setY(1), mobile ? 50 : 38, 0.95);
  else flyTo(cluster.center.clone().setY(1), cluster.small ? 40 : cluster.radius * 3.2 + 20, 0.9);
  if (tile && onTileOpen?.(tile)) { guide.enterIsland(cluster); return; } // 找到貓就不擋住畫面
  hud.showInfo({ cluster, tile });
  guide.enterIsland(cluster);
}

// 導覽用：鏡頭飛到島上，但不打開資訊卡
function focus(cluster) {
  flyTo(cluster.center.clone().setY(1), cluster.small ? 40 : cluster.radius * 3.2 + 20, 0.9);
  qchick.moveTo(cluster.center, cluster.radius);
}

// ── 介面 ─────────────────────────────────────────────

const labels = createLabels(scene, world.clusters, pick);
let showNames = true;
let paused = false;

const residents = islands.reduce((n, c) => n + (c.people || []).filter((p) => !p.guest).length, 0);
// 3D 共讀站目前有哪幾個月的閱讀挑戰賽（讀不到就只顯示「走進共讀站」）
let quizMonths = [];
fetch(`${SCHOOL.mapUrl}src/data/reading-challenges/index.json`).then((r) => r.json()).then((d) => { quizMonths = d.challenges || []; }).catch(() => {});
const hud = createHud({
  playQuiz: (id) => games.open(id ? { room: 'reading', quiz: id } : { room: 'reading' }),
  quizMonths: () => quizMonths,
  school: SCHOOL,
  data,
  reading,
  residents,
  onGo: (clusterId, tileIndex) => {
    const cluster = world.clusters.find((c) => c.id === clusterId);
    pick({ cluster, tile: tileIndex === undefined ? undefined : cluster.tiles[tileIndex] });
  },
  onTime: (m) => env.setMode(m),
  onToggle: (key, on) => {
    if (key === 'names') showNames = on;
    if (key === 'pause') paused = on;
  },
  onHome: () => { birdOff(); qchick.leave(); goHome(); },
  onButler: () => guide.menu(),
  getSocial: () => social,
  onBird: (on) => {
    if (on) {
      flyTo(home.target, home.dist * 1.25, 0.02, 0);
    } else goHome();
  },
});

const qchick = createQChick(scene, { camera, controls });
const dialog = createDialog({ onOpen: () => qchick.speak(true), onClose: () => qchick.speak(false) });
// 背景音樂（校歌音樂盒版）：第一次點畫面才開始；下方「音樂」鍵可以關，會記住
const music = createMusic();
const musicBtn = document.getElementById('btn-music');
const showMusic = () => { musicBtn.classList.toggle('on', music.on); musicBtn.setAttribute('aria-pressed', String(music.on)); };
musicBtn.addEventListener('click', () => { music.toggle(); showMusic(); });
showMusic();
const eggs = createEggs({ onFound: () => { qchick.hop(); music.chime(); } });
const guide = createGuide({ dialog, qchick, hud, data, reading, clusters: world.clusters, pick, focus, goHome, eggs, playGame: (g) => games.open(g) });

// 教職員、太平Q喵、藏在島上的彩蛋
const qcat = createQCat(scene, { camera });
const isNight = () => (env.mode === 'live' ? liveMode() : env.mode) === 'night';
const eggMarkers = createEggMarkers(scene, world.clusters, { isFound: (id) => eggs.found(id), isNight, renderer });
// 小遊戲在群島頁面上全螢幕打開；開著的時候群島先停止繪圖，收起來再補跳彩蛋卡
const games = createGameOverlay({ mapUrl: SCHOOL.mapUrl, onClose: () => eggs.checkNew() });
const staff = createStaffTalk({ dialog, eggs, qcat, reading, clusters: world.clusters, mapUrl: SCHOOL.mapUrl, pick, playGame: games.open });
onTileOpen = (tile) => staff.openedTile(tile);
let social = { comments: {}, reflections: [] };
loadSocial().then((s) => { social = s; });

function talkTo(person) {
  hud.closeInfo();
  const at = person.root.position;
  flyTo(at.clone().setY(1.5), mobile ? 26 : 20, 1.05);
  people.hold(person, 14, camera.position);
  staff.talk(person);
}

// 從 3D 校園小遊戲回來：補跳那邊拿到的彩蛋
addEventListener('visibilitychange', () => { if (!document.hidden) eggs.checkNew(); });

function birdOff() {
  document.getElementById('btn-bird').classList.remove('on');
}

// 點地面也能選格子（拖曳移動時不算點擊）
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let down = false;
renderer.domElement.addEventListener('pointerdown', (e) => { down = e.button === 0; });
renderer.domElement.addEventListener('pointerup', (e) => {
  const click = down && !controls.dragged;
  down = false;
  if (!click) return;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (qchick.hit(ray)) { guide.menu(); return; }
  if (qcat.hit(ray)) { staff.meetCat(); return; }
  const egg = eggMarkers.hit(ray);
  if (egg) { eggs.unlock(egg); return; }
  const hit = ray.intersectObjects(world.pickables, false)[0];
  if (!hit) return;
  const { cluster, tile } = hit.object.userData.pick;
  const c = world.clusters.find((x) => x.id === cluster);
  pick({ cluster: c, tile: c.tiles[tile] });
});

// 畫面右側的按鈕：按住就一直轉、一直縮放，放開就停
document.querySelectorAll('[data-move]').forEach((b) => {
  const action = b.dataset.move;
  const stop = () => controls.hold(action, false);
  b.addEventListener('pointerdown', (e) => { if (e.button === 0) controls.hold(action, true); });
  for (const t of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) b.addEventListener(t, stop);
  b.addEventListener('contextmenu', (e) => e.preventDefault()); // 平板長按不要跳選單
  b.addEventListener('click', (e) => { if (e.detail === 0) { controls.hold(action, true); setTimeout(stop, 220); } }); // 用鍵盤按
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  fitHome();
  renderer.setSize(innerWidth, innerHeight);
  labelRenderer.setSize(innerWidth, innerHeight);
});

// ── 動畫 ─────────────────────────────────────────────

const clock = new THREE.Clock();
let frame = 0;
let simTime = 0;

const viewerEl = document.getElementById('viewer');
const eggModalEl = document.getElementById('egg-modal');

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  music.pause(!viewerEl.hidden); // 看作品時（可能有影片）音樂先停
  controls.enabled = viewerEl.hidden && !games.isOpen && eggModalEl.hidden;
  if (!viewerEl.hidden || games.isOpen) return; // 看成果、玩小遊戲時 3D 先停，手機才不會同時撐兩邊
  if (!paused) simTime += dt;

  controls.update(dt);

  env.update(dt, simTime);
  if (!paused) people.update(dt, simTime);
  qchick.update(dt, clock.elapsedTime);
  qcat.update(dt, clock.elapsedTime);
  eggMarkers.update(clock.elapsedTime, camera);
  for (const f of world.flames) f.scale.y = 1 + Math.sin(simTime * 12 + f.id) * 0.15;
  GLOW.fire.emissiveIntensity = 0.7 + Math.sin(simTime * 9) * 0.15;
  labels.update(camera, showNames, people.tags);

  // 影子每 10 張畫面更新一次（日夜變化夠用）；太平Q喵跑出來時改成每 2 張，牠的影子才跟得上
  renderer.shadowMap.needsUpdate = frame++ % (qcat.visible ? 2 : 10) === 0;
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
});

hud.ready();
guide.start();
setTimeout(() => eggs.checkNew(), 1500);
