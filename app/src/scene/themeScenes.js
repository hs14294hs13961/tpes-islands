// 內容主題的布景：成果提到 AI 就有機器人、提到書展就有大書和書櫃……主題與關鍵字在 data/themes.js。
// SCENES 是佔一整格的大布景（收在半徑約 3 公尺內）；PROPS 是放在其他格子角落的小布景（半徑約 0.7 公尺）。
// 正面都朝 +z（鏡頭這一側）。
import * as THREE from 'three';
import { box, cyl, cone, ball, torus, roof, tree, xiancao, bench, GLOW } from './kit.js';

const RED = 0xe0574a;
const ORANGE = 0xf2913d;
const YELLOW = 0xf7c948;
const GREEN = 0x86c25c;
const TEAL = 0x3f9fa8;
const BLUE = 0x5b8ac9;
const PURPLE = 0xa883d8;
const PINK = 0xf28fad;
const WHITE = 0xfaf6ee;
const PAGES = 0xfff8ea;
const WOOD = 0xc9834f;
const WOOD_DARK = 0x9a6233;
const METAL = 0xb9c4d0;
const DARK = 0x3a3440;
const LEAF = 0x5f9b4c;

const group = (p, x = 0, y = 0, z = 0, rotY = 0, s = 1) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(s);
  p.add(g);
  return g;
};

/** 圓滾滾的機器人：大頭螢幕臉、天線、胸口燈，一手舉起來打招呼。 */
function robot(p, x, z, s, color, rotY = 0) {
  const g = group(p, x, 0, z, rotY, s);
  for (const k of [-0.28, 0.28]) {
    cyl(g, 0.17, 0.2, 0.4, 14, METAL, k, 0.08, 0);
    box(g, 0.38, 0.16, 0.5, color, k, 0, 0.06);
  }
  box(g, 1.1, 1.0, 0.8, WHITE, 0, 0.45, 0);
  box(g, 0.62, 0.42, 0.06, color, 0, 0.72, 0.4);
  ball(g, 0.09, GLOW.bulb, 0, 0.93, 0.44);
  cyl(g, 0.16, 0.16, 0.14, 12, METAL, 0, 1.43, 0);
  box(g, 1.35, 0.95, 0.95, WHITE, 0, 1.55, 0);
  box(g, 1.1, 0.68, 0.06, DARK, 0, 1.68, 0.47);
  for (const k of [-0.26, 0.26]) ball(g, 0.11, GLOW.bulb, k, 2.08, 0.5);
  box(g, 0.34, 0.07, 0.04, YELLOW, 0, 1.8, 0.5);
  for (const k of [-0.72, 0.72]) cyl(g, 0.16, 0.16, 0.14, 14, color, k, 1.96, 0).rotation.z = Math.PI / 2;
  cyl(g, 0.035, 0.035, 0.36, 8, METAL, 0, 2.48, 0);
  ball(g, 0.12, color, 0, 2.92, 0);
  for (const [k, rz, y] of [[-1, 0.25, 0.6], [1, 2.5, 1.2]]) { // 一手放下、一手舉高
    const arm = group(g, k * 0.62, y + 0.6, 0);
    arm.rotation.z = k * rz;
    cyl(arm, 0.11, 0.11, 0.6, 12, METAL, 0, -0.62, 0);
    ball(arm, 0.18, color, 0, -0.7, 0);
  }
}

/** 站著的書。 */
function standingBook(p, w, h, d, color, x, z, rotY = 0) {
  const g = group(p, x, 0, z, rotY);
  box(g, w, h, d, color);
  box(g, w * 0.92, h * 0.9, d * 0.7, PAGES, w * 0.07, h * 0.05, 0);
  box(g, w * 0.5, h * 0.12, d + 0.03, WHITE, 0, h * 0.66, 0);
}

/** 平放的書。 */
function flatBook(p, w, h, d, color, x, y, z, rotY = 0) {
  const g = group(p, x, y, z, rotY);
  box(g, w, h * 0.22, d, color);
  box(g, w * 0.92, h * 0.6, d * 0.92, PAGES, w * 0.03, h * 0.2, 0);
  box(g, w, h * 0.22, d, color, 0, h * 0.78, 0);
}

function pumpkin(p, x, z, s = 1) {
  const g = group(p, x, 0, z, 0, s);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ball(g, 0.34, ORANGE, Math.cos(a) * 0.2, 0.34, Math.sin(a) * 0.2);
  }
  cyl(g, 0.05, 0.08, 0.24, 8, LEAF, 0, 0.62, 0);
  for (const k of [-0.15, 0.15]) box(g, 0.13, 0.12, 0.05, DARK, k, 0.4, 0.5);
  box(g, 0.3, 0.07, 0.05, DARK, 0, 0.22, 0.51);
}

function xmasTree(p, x, z, s = 1) {
  const g = group(p, x, 0, z, 0, s);
  cyl(g, 0.2, 0.24, 0.5, 12, WOOD_DARK);
  [[1.05, 1.2, 0.4], [0.82, 1.05, 1.1], [0.56, 0.95, 1.75]].forEach(([r, h, y]) => cone(g, r, h, 16, 0x3f8f57, 0, y, 0));
  const balls = [RED, YELLOW, BLUE, PINK, WHITE];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, y = 0.62 + i * 0.2, r = 0.98 - i * 0.085;
    ball(g, 0.1, balls[i % 5], Math.cos(a) * r, y, Math.sin(a) * r);
  }
  ball(g, 0.16, GLOW.bulb, 0, 2.78, 0);
}

function globe(p, x, y, z, r) {
  ball(p, r, 0x4f9fd8, x, y, z);
  // 陸地：貼在球面上的扁綠塊
  for (const [a, b, s] of [[0.5, 0.5, 0.55], [-0.6, 0.15, 0.42], [1.5, -0.2, 0.5], [2.8, 0.3, 0.55], [-1.7, -0.3, 0.45], [0.2, -0.6, 0.35]]) {
    const land = ball(p, r * s, GREEN, x + Math.sin(a) * Math.cos(b) * r * 0.62, y + Math.sin(b) * r * 0.62, z + Math.cos(a) * Math.cos(b) * r * 0.62);
    land.castShadow = false;
  }
}

function pencil(p, x, z, h, color, tilt = 0) {
  const g = group(p, x, 0, z);
  g.rotation.z = tilt;
  cone(g, 0.2, 0.42, 6, 0xf2d7a8, 0, h, 0);
  cone(g, 0.08, 0.17, 6, DARK, 0, h + 0.27, 0);
  cyl(g, 0.2, 0.2, h - 0.35, 6, color, 0, 0.35, 0);
  cyl(g, 0.21, 0.21, 0.12, 12, METAL, 0, 0.27, 0);
  cyl(g, 0.2, 0.2, 0.28, 12, PINK, 0, 0, 0);
}

function tablet(p, w, h, color, x, y, z, rotX = -0.18) {
  const g = group(p, x, y, z);
  g.rotation.x = rotX;
  box(g, w, h, 0.16, DARK);
  box(g, w * 0.9, h * 0.86, 0.06, color, 0, h * 0.07, 0.08);
  return g;
}

function extinguisher(p, x, z, s = 1) {
  const g = group(p, x, 0, z, 0, s);
  cyl(g, 0.26, 0.28, 0.9, 16, RED);
  cyl(g, 0.09, 0.12, 0.16, 10, DARK, 0, 0.88, 0);
  box(g, 0.34, 0.08, 0.1, DARK, 0.06, 1.04, 0);
  box(g, 0.3, 0.26, 0.04, WHITE, 0, 0.42, 0.26);
  const hose = torus(g, 0.22, 0.04, DARK, 0.26, 0.8, 0);
  hose.rotation.y = 0.2;
}

function drum(p, x, z, s, color) {
  const g = group(p, x, 0, z, 0, s);
  cyl(g, 0.5, 0.5, 0.62, 18, color);
  cyl(g, 0.52, 0.52, 0.08, 18, WHITE, 0, 0.6, 0);
  cyl(g, 0.53, 0.53, 0.07, 18, YELLOW, 0, 0.05, 0);
}

export const SCENES = {
  reading(g) { // 弧形書牆、像沙發的攤開大書、疊起來的書凳
    const colors = [RED, BLUE, GREEN, ORANGE, PURPLE, YELLOW, TEAL, PINK];
    colors.forEach((c, i) => {
      const a = -1.05 + i * 0.3;
      standingBook(g, 0.66, 2.0 + (i % 3) * 0.34, 0.4, c, Math.sin(a) * 2.35, 0.35 - Math.cos(a) * 2.35, -a);
    });
    for (const s of [-1, 1]) { // 地上攤開的大書
      const page = box(g, 1.15, 0.16, 1.5, PAGES, s * 0.6, 0.12, 0.75);
      page.rotation.z = s * 0.13;
      for (let i = 0; i < 4; i++) box(g, 0.8, 0.02, 0.07, 0xb9ae9d, s * 0.6, 0.29, 0.3 + i * 0.28).rotation.z = s * 0.13;
    }
    box(g, 2.5, 0.1, 1.65, RED, 0, 0, 0.75);
    flatBook(g, 0.8, 0.24, 0.6, BLUE, -2.05, 0, 1.25, 0.3);
    flatBook(g, 0.72, 0.24, 0.54, YELLOW, -2.05, 0.24, 1.25, -0.1);
    flatBook(g, 0.8, 0.24, 0.6, GREEN, 2.05, 0, 1.25, -0.4);
  },

  ai(g) { // 大機器人帶兩隻小機器人，後面是控制台
    box(g, 4.2, 0.18, 2.6, 0xdfe6ee, 0, 0, -0.5);
    box(g, 3.6, 1.7, 0.3, DARK, 0, 0.18, -1.75);
    [[-1.15, TEAL], [0, PURPLE], [1.15, ORANGE]].forEach(([x, c]) => {
      box(g, 0.95, 0.75, 0.06, c, x, 0.95, -1.58);
      for (let i = 0; i < 3; i++) box(g, 0.16, 0.12 + i * 0.13, 0.05, WHITE, x - 0.25 + i * 0.25, 1.05, -1.54);
    });
    robot(g, 0, -0.35, 1.02, TEAL);
    robot(g, -1.85, 0.75, 0.55, ORANGE, 0.35);
    robot(g, 1.85, 0.75, 0.55, PURPLE, -0.35);
    for (const x of [-2.3, 2.3]) { // 訊號塔
      cyl(g, 0.06, 0.09, 2.5, 8, METAL, x, 0, -1.3);
      ball(g, 0.15, GLOW.bulb, x, 2.6, -1.3);
      torus(g, 0.34, 0.035, TEAL, x, 2.6, -1.3);
    }
  },

  digital(g) { // 立起來的大平板、心智圖、雲朵
    box(g, 2.6, 0.24, 1.2, 0xdfe6ee, 0, 0, -0.9);
    const t = tablet(g, 2.7, 2.1, 0x6fc3d0, 0, 0.2, -0.8);
    ball(t, 0.2, ORANGE, 0, 1.1, 0.14); // 心智圖：中間一個想法連到四周
    [[-0.8, 1.6, RED], [0.8, 1.6, PURPLE], [-0.8, 0.6, YELLOW], [0.8, 0.6, GREEN]].forEach(([x, y, c]) => {
      box(t, 0.42, 0.28, 0.06, c, x, y - 0.14, 0.13);
      const line = box(t, 0.72, 0.05, 0.04, WHITE, x / 2, 1.1 + (y - 1.1) / 2, 0.12);
      line.rotation.z = Math.atan2(y - 1.1, x);
    });
    for (const [x, y, z, r] of [[-1.9, 2.75, -0.9, 0.36], [-1.5, 2.9, -0.9, 0.46], [-1.05, 2.75, -0.9, 0.34]]) ball(g, r, WHITE, x, y, z);
    [[-1.7, ORANGE], [1.7, PURPLE]].forEach(([x, c]) => { // 兩張小桌，各放一台平板
      cyl(g, 0.55, 0.55, 0.1, 18, WOOD, x, 0.62, 0.9);
      cyl(g, 0.1, 0.16, 0.62, 10, WOOD_DARK, x, 0, 0.9);
      tablet(g, 0.7, 0.5, c, x, 0.72, 0.85, -0.45);
    });
  },

  earth(g) { // 地球、風車、分類回收桶
    cyl(g, 0.65, 0.85, 0.4, 20, 0xf0dfc4, -0.2, 0, -0.5);
    globe(g, -0.2, 1.55, -0.5, 1.15);
    for (const [x, z, s] of [[-2.35, -1.3, 1], [2.1, -1.5, 1.15]]) {
      const w = group(g, x, 0, z, 0, s);
      cyl(w, 0.07, 0.13, 2.7, 12, WHITE);
      ball(w, 0.15, ORANGE, 0, 2.74, 0.1);
      for (let i = 0; i < 3; i++) {
        const blade = group(w, 0, 2.74, 0.14);
        blade.rotation.z = (i * Math.PI * 2) / 3 + 0.3;
        box(blade, 0.17, 1.05, 0.06, WHITE, 0, 0.1, 0);
      }
    }
    [[0.95, BLUE], [1.6, YELLOW], [2.25, GREEN]].forEach(([x, c]) => {
      box(g, 0.52, 0.72, 0.5, c, x, 0, 0.95);
      box(g, 0.58, 0.12, 0.56, WHITE, x, 0.72, 0.95);
      box(g, 0.28, 0.05, 0.05, DARK, x, 0.55, 1.2);
    });
    ball(g, 0.2, LEAF, -1.6, 0.42, 1.1); // 小樹苗
    cyl(g, 0.24, 0.18, 0.3, 12, ORANGE, -1.6, 0, 1.1);
  },

  nature(g) { // 一畦一畦的香草、灑水壺、小木屋
    for (let r = 0; r < 3; r++) {
      box(g, 3.0, 0.24, 0.55, 0x7a5a3a, -0.75, 0, -1.4 + r * 0.95);
      for (let i = 0; i < 5; i++) {
        const x = -1.95 + i * 0.6, z = -1.4 + r * 0.95;
        if (r === 0) { cone(g, 0.08, 0.55, 8, PURPLE, x, 0.4, z); ball(g, 0.17, LEAF, x, 0.34, z); }
        else if (r === 1) ball(g, 0.24, i % 2 ? 0x7cc75f : LEAF, x, 0.4, z);
        else xiancao(g, x, z, 0.75);
      }
    }
    box(g, 1.3, 1.2, 1.2, 0xf8e8cf, 1.85, 0, -1.1);
    roof(g, 1.6, 0.75, 1.6, GREEN, 1.85, 1.2, -1.1, false);
    box(g, 0.45, 0.8, 0.06, WOOD_DARK, 1.85, 0, -0.48);
    const can = group(g, 1.85, 0, 0.85); // 灑水壺
    cyl(can, 0.34, 0.38, 0.55, 16, TEAL);
    cyl(can, 0.05, 0.08, 0.6, 8, TEAL, -0.5, 0.25, 0).rotation.z = 0.8;
    torus(can, 0.24, 0.045, TEAL, 0.34, 0.36, 0);
    cyl(g, 0.045, 0.045, 1.5, 8, LEAF, -2.65, 0, 0.9); // 向日葵
    cyl(g, 0.4, 0.4, 0.09, 18, YELLOW, -2.65, 1.45, 0.9).rotation.x = Math.PI / 2;
    cyl(g, 0.2, 0.2, 0.12, 14, WOOD_DARK, -2.65, 1.45, 0.93).rotation.x = Math.PI / 2;
  },

  festival(g) { // 聖誕樹、南瓜、天燈柱、禮物盒，四季的節日放在一起
    cyl(g, 2.5, 2.6, 0.12, 24, 0xf6d9c0, 0, 0, -0.2);
    xmasTree(g, 0, -0.9, 1.12);
    pumpkin(g, -1.65, 0.95, 1);
    pumpkin(g, -0.85, 1.4, 0.62);
    for (const [x, c] of [[-2.2, RED], [2.2, ORANGE]]) { // 燈籠
      cyl(g, 0.06, 0.08, 2.4, 8, WOOD_DARK, x, 0, -1.1);
      box(g, 0.8, 0.07, 0.07, WOOD_DARK, x * 0.87, 2.34, -1.1);
      ball(g, 0.32, c, x * 0.78, 1.95, -1.1).scale.y = 1.15;
      cyl(g, 0.12, 0.12, 0.08, 10, YELLOW, x * 0.78, 1.55, -1.1);
    }
    [[1.25, 0.95, 0.72, TEAL, YELLOW], [1.95, 0.75, 0.5, PINK, WHITE], [1.6, 1.55, 0.42, PURPLE, YELLOW]].forEach(([x, z, s, c, rib]) => {
      box(g, s, s, s, c, x, 0.1, z);
      box(g, s * 0.2, s + 0.03, s + 0.03, rib, x, 0.1, z);
      ball(g, s * 0.17, rib, x, s + 0.18, z);
    });
  },

  art(g) { // 大調色盤、畫架、彩色鉛筆
    const pal = group(g, 0, 1.25, -1.15);
    pal.rotation.x = Math.PI / 2 - 0.25;
    cyl(pal, 1.3, 1.3, 0.14, 28, 0xe8c48f, 0, 0, 0).scale.x = 1.15;
    [RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE].forEach((c, i) => {
      const a = -2.9 + i * 0.75;
      ball(pal, 0.24, c, Math.cos(a) * 1.0, 0.14, Math.sin(a) * 0.86).scale.y = 0.55;
    });
    for (const x of [-0.6, 0.6]) cyl(g, 0.07, 0.09, 1.0, 8, WOOD_DARK, x, 0, -1.35);
    pencil(g, -2.2, -0.7, 2.1, RED, 0.1);
    pencil(g, -2.65, 0.1, 1.5, YELLOW, 0.16);
    pencil(g, 2.3, -0.7, 1.9, BLUE, -0.1);
    const easel = group(g, 1.45, 0, 0.95, -0.25);
    for (const x of [-0.35, 0.35]) box(easel, 0.07, 1.35, 0.07, WOOD_DARK, x, 0, 0);
    box(easel, 1.05, 0.8, 0.07, WHITE, 0, 0.55, 0.06);
    ball(easel, 0.17, YELLOW, 0.24, 1.12, 0.1).scale.z = 0.3;
    box(easel, 0.86, 0.22, 0.05, GREEN, 0, 0.63, 0.09);
    [[-1.5, 1.2, PINK], [-0.95, 1.45, TEAL], [-0.4, 1.2, ORANGE]].forEach(([x, z, c]) => { // 顏料罐
      cyl(g, 0.24, 0.24, 0.42, 14, WHITE, x, 0, z);
      cyl(g, 0.2, 0.2, 0.08, 14, c, x, 0.4, z);
    });
  },

  safety(g) { // 消防車、三角錐、集合點
    const car = group(g, -0.35, 0, -0.75);
    box(car, 3.4, 0.95, 1.35, RED, 0, 0.4, 0);
    box(car, 1.05, 0.85, 1.3, RED, 1.15, 1.25, 0);
    box(car, 0.9, 0.5, 1.36, 0xbfe3ee, 1.2, 1.42, 0);
    box(car, 3.44, 0.14, 1.39, WHITE, 0, 0.78, 0);
    for (const x of [-1.05, 1.1]) for (const z of [-0.62, 0.62]) {
      cyl(car, 0.38, 0.38, 0.26, 18, DARK, x, 0.25, z).rotation.x = Math.PI / 2;
      cyl(car, 0.17, 0.17, 0.3, 12, METAL, x, 0.23, z).rotation.x = Math.PI / 2;
    }
    const ladder = group(car, -0.45, 1.5, 0);
    ladder.rotation.z = -0.12;
    for (const z of [-0.26, 0.26]) box(ladder, 2.4, 0.09, 0.09, WHITE, 0, 0, z);
    for (let i = 0; i < 7; i++) box(ladder, 0.07, 0.07, 0.5, WHITE, -1.0 + i * 0.33, 0.01, 0);
    ball(car, 0.15, GLOW.fire, 1.15, 2.2, 0);
    for (const [x, z] of [[-2.1, 1.05], [-1.2, 1.35], [0.4, 1.35]]) { // 三角錐
      box(g, 0.52, 0.08, 0.52, ORANGE, x, 0, z);
      cone(g, 0.22, 0.66, 12, ORANGE, x, 0.06, z);
      cyl(g, 0.13, 0.16, 0.13, 12, WHITE, x, 0.28, z);
    }
    cyl(g, 0.05, 0.05, 1.5, 8, METAL, 2.45, 0, 0.7); // 避難集合點牌
    box(g, 0.95, 0.75, 0.08, 0x3f9f68, 2.45, 1.4, 0.7);
    ball(g, 0.1, WHITE, 2.45, 1.96, 0.75);
    box(g, 0.16, 0.3, 0.04, WHITE, 2.45, 1.52, 0.75);
    extinguisher(g, 1.6, 1.35, 0.75);
  },

  travel(g) { // 熱氣球、方向牌、行李箱
    const b = group(g, -0.55, 0, -0.75);
    ball(b, 1.2, WHITE, 0, 3.15, 0).scale.y = 1.12;
    for (let i = 0; i < 6; i++) { // 彩色條紋：略大一圈的扁球
      const s = ball(b, 1.215, [RED, YELLOW, TEAL][i % 3], 0, 3.15, 0);
      s.scale.set(0.2, 1.12, 1.005);
      s.rotation.y = (i * Math.PI) / 6;
    }
    cyl(b, 0.42, 0.3, 0.22, 16, ORANGE, 0, 1.72, 0);
    box(b, 0.8, 0.6, 0.8, WOOD, 0, 0.55, 0);
    box(b, 0.9, 0.12, 0.9, WOOD_DARK, 0, 1.1, 0);
    for (const x of [-0.36, 0.36]) for (const z of [-0.36, 0.36]) cyl(b, 0.025, 0.025, 0.65, 6, WOOD_DARK, x, 1.15, z);
    cyl(b, 0.5, 0.6, 0.5, 16, 0xe8d6b5, 0, 0.05, 0);
    cyl(g, 0.08, 0.1, 2.3, 10, WOOD_DARK, 1.75, 0, -0.4); // 方向牌
    [[1.85, RED, 0.3], [1.4, BLUE, -0.4], [0.95, GREEN, 0.15]].forEach(([y, c, r]) => { box(g, 1.25, 0.32, 0.1, c, 1.75, y, -0.4).rotation.y = r; });
    for (const [x, z, s, c] of [[0.9, 1.2, 1, ORANGE], [1.75, 1.35, 0.8, TEAL]]) { // 行李箱
      const l = group(g, x, 0, z, 0, s);
      box(l, 0.78, 0.6, 0.34, c, 0, 0.06, 0);
      box(l, 0.09, 0.62, 0.37, WHITE, -0.2, 0.05, 0);
      box(l, 0.09, 0.62, 0.37, WHITE, 0.2, 0.05, 0);
      torus(l, 0.13, 0.03, DARK, 0, 0.7, 0);
    }
    globe(g, -2.35, 0.72, 0.95, 0.45);
    cyl(g, 0.2, 0.3, 0.28, 14, WOOD_DARK, -2.35, 0, 0.95);
  },

  move(g) { // 圓形舞台、彩色燈柱、音箱、大鼓
    cyl(g, 2.15, 2.3, 0.4, 26, PURPLE, 0, 0, -0.45);
    cyl(g, 1.9, 1.9, 0.06, 26, 0xfce7c8, 0, 0.4, -0.45);
    const colors = [RED, ORANGE, YELLOW, GREEN, BLUE];
    colors.forEach((c, i) => { // 彩虹拱門
      const r = torus(g, 1.75 - i * 0.17, 0.085, c, 0, 0.42, -1.5);
      r.castShadow = i === 0;
    });
    for (const x of [-1.95, 1.95]) {
      box(g, 0.75, 1.3, 0.65, DARK, x, 0.1, 0.7);
      cyl(g, 0.25, 0.25, 0.06, 18, METAL, x, 0.38, 1.02).rotation.x = Math.PI / 2;
      cyl(g, 0.15, 0.15, 0.06, 16, METAL, x, 1.02, 1.02).rotation.x = Math.PI / 2;
    }
    drum(g, -0.55, 0.35, 0.85, RED);
    drum(g, 0.45, 0.6, 0.65, TEAL);
    ball(g, 0.2, YELLOW, 0.75, 1.65, -0.3); // 音符
    box(g, 0.06, 0.72, 0.06, YELLOW, 0.92, 1.65, -0.3);
    box(g, 0.34, 0.12, 0.06, YELLOW, 1.06, 2.28, -0.3);
  },
};

export const PROPS = {
  reading(g) {
    flatBook(g, 0.95, 0.26, 0.7, BLUE, 0, 0, 0, 0.2);
    flatBook(g, 0.85, 0.26, 0.62, RED, 0, 0.26, 0, -0.15);
    flatBook(g, 0.75, 0.26, 0.56, YELLOW, 0, 0.52, 0, 0.3);
  },
  ai(g) { robot(g, 0, 0, 0.46, TEAL); },
  digital(g) {
    box(g, 0.9, 0.12, 0.45, 0xdfe6ee);
    tablet(g, 0.95, 0.72, 0x6fc3d0, 0, 0.1, 0);
  },
  earth(g) {
    [[-0.35, BLUE], [0.35, GREEN]].forEach(([x, c]) => {
      box(g, 0.5, 0.66, 0.48, c, x, 0, 0);
      box(g, 0.56, 0.12, 0.54, WHITE, x, 0.66, 0);
    });
  },
  nature(g) {
    cyl(g, 0.42, 0.32, 0.4, 16, 0xd98a5a);
    ball(g, 0.36, LEAF, 0, 0.56, 0);
    for (const [x, z] of [[-0.15, 0.1], [0.14, 0.12], [0, -0.14]]) cone(g, 0.08, 0.5, 8, PURPLE, x, 0.7, z);
  },
  festival(g) { pumpkin(g, 0, 0, 0.9); },
  art(g) {
    pencil(g, -0.28, 0, 1.0, RED, 0.12);
    pencil(g, 0.02, 0.1, 0.8, YELLOW);
    pencil(g, 0.32, 0, 0.95, BLUE, -0.12);
  },
  safety(g) { extinguisher(g, 0, 0, 0.95); },
  travel(g) {
    cyl(g, 0.2, 0.32, 0.3, 14, WOOD_DARK);
    globe(g, 0, 0.76, 0, 0.48);
  },
  move(g) { drum(g, 0, 0, 0.9, RED); },
};

/** 還沒有專屬地標的科目：掛著作品的展示亭。 */
export function showcase(g) {
  cyl(g, 2.0, 2.1, 0.16, 6, 0xf0dfc4, 0, 0, -0.5);
  for (const x of [-1.4, 1.4]) for (const z of [-1.5, 0.5]) cyl(g, 0.09, 0.09, 2.0, 10, WHITE, x, 0.15, z);
  roof(g, 2.7, 0.9, 3.5, TEAL, 0, 2.1, -0.5);
  [[-0.75, ORANGE], [0.35, PURPLE]].forEach(([x, c]) => {
    box(g, 1.0, 1.2, 0.08, WOOD, x + 0.2, 0.45, -0.9);
    box(g, 0.82, 0.98, 0.06, PAGES, x + 0.2, 0.56, -0.86);
    box(g, 0.6, 0.45, 0.05, c, x + 0.2, 0.95, -0.83);
  });
  bench(g, 0, 1.4);
}

/** 新生草地：剛長出來的土地，幾棵樹、花圃和一根插旗。 */
export function meadow(g, rnd) {
  const colors = [PINK, YELLOW, WHITE, 0xc9b6e4, RED];
  tree(g, -1.5 + rnd() * 0.6, -1.4, 0.9 + rnd() * 0.3);
  tree(g, 1.2 + rnd() * 0.8, -1.2 + rnd() * 0.5, 0.8 + rnd() * 0.3, rnd() < 0.5 ? 'pine' : 'round');
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2, r = 0.4 + rnd() * 0.9;
    const x = Math.cos(a) * r, z = 0.7 + Math.sin(a) * r * 0.7;
    cyl(g, 0.03, 0.03, 0.35, 5, LEAF, x, 0, z);
    ball(g, 0.15, colors[i % 5], x, 0.42, z);
  }
  if (rnd() < 0.4) bench(g, 1.7, 1.2, -0.4);
}
