// 島會長大：依累積成果件數升級，每 10 件升一級、沒有上限；級數越高，長出來的土地越多（建築不放大）。
// 島變大以後，島和島的位置也由這裡自動往外推開，不會撞在一起。
// 這個檔案只做計算、不畫圖，方便單獨測試。

export const PER_LEVEL = 10; // 每幾件升一級
const TILES_PER_LEVEL = 3;   // 每升一級，至少多長出幾格土地
const FIRST_TILES = 5;       // 第 1 級的島最少幾格
const MIN_THEMES = 2;        // 每座島至少留給內容主題的格數（有主題成果才算）
const GAP = 3;               // 兩座島最近的格子至少相隔幾格（3＝中間空 2 格海）

/** 累積件數 → 級數。0～9 件是第 1 級、10～19 件第 2 級……每 10 件加一級。 */
export const levelOf = (count) => Math.floor(count / PER_LEVEL) + 1;

/**
 * 每一級的島有幾格。先看同級島裡最需要格子的那一座（教室＋成果館＋各科目），再保證級數高的一定比較大。
 * 這樣件數多的島不會因為科目少，反而比件數少的島小。
 * plans：[{ level, fixed 固定要有的格數, themes 內容主題數 }]
 */
export function tilesByLevel(plans) {
  const sizes = [0];
  const top = Math.max(1, ...plans.map((p) => p.level));
  for (let level = 1; level <= top; level++) {
    const need = plans.filter((p) => p.level === level).map((p) => p.fixed + Math.min(MIN_THEMES, p.themes));
    sizes.push(Math.max(level === 1 ? FIRST_TILES : sizes[level - 1] + TILES_PER_LEVEL, ...need));
  }
  return sizes;
}

// ── 六角格 ───────────────────────────────────────────

const RT3 = Math.sqrt(3);
const flat = ([q, r]) => [RT3 * (q + r / 2), 1.5 * r]; // 平面座標（六角格外接圓半徑＝1）

/** 兩格相隔幾步。 */
export const hexDist = ([aq, ar], [bq, br]) => {
  const dq = aq - bq, dr = ar - br;
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
};

/** 一座島前 n 格的位置：first 是原本就排好的格子，之後由中心往外一格一格長。turn：從哪個方向開始長。 */
export function islandCells(n, first, turn = 0) {
  const cells = first.slice(0, n);
  if (n <= first.length) return cells;
  const taken = new Set(cells.map(String));
  const reach = Math.ceil(Math.sqrt(n)) + 2;
  const rest = [];
  for (let q = -reach; q <= reach; q++) {
    for (let r = -reach; r <= reach; r++) {
      if (taken.has(String([q, r])) || hexDist([q, r], [0, 0]) > reach) continue;
      const [x, z] = flat([q, r]);
      const angle = (Math.atan2(z, x) - turn + Math.PI * 4) % (Math.PI * 2);
      rest.push({ at: [q, r], d: Math.round(Math.hypot(x, z) * 100), angle });
    }
  }
  rest.sort((a, b) => a.d - b.d || a.angle - b.angle);
  return [...cells, ...rest.slice(0, n - cells.length).map((c) => c.at)];
}

/**
 * 島長大後往外推，推到不和別座島相撞為止：盡量維持原本的方向，也盡量靠近本島。
 * islands：[{ center, cells }]，排在前面的先卡位；回傳每座島的新中心。
 */
export function placeIslands(islands) {
  const placed = [];
  return islands.map(({ center, cells }) => {
    const [x, z] = flat(center);
    const len = Math.hypot(x, z);
    const dir = Math.atan2(z, x);
    const free = (c) => !cells.some(([q, r]) => placed.some((b) => hexDist([q + c[0], r + c[1]], b) < GAP));
    let best = len ? null : [0, 0];
    for (let reach = Math.ceil(len) + 8; !best; reach += 10) {
      // 附近每個位置都算分數：離本島越遠、偏離原本方向越多，分數越差
      const spots = [];
      for (let q = -reach; q <= reach; q++) {
        for (let r = -reach; r <= reach; r++) {
          const [cx, cz] = flat([q, r]);
          const d = Math.hypot(cx, cz);
          if (d < len - 0.01 || d > reach) continue;
          const turn = Math.atan2(cz, cx) - dir;
          const off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
          if (off < 0.5) spots.push({ c: [q, r], cost: d * (1 + off * 2.5) });
        }
      }
      spots.sort((a, b) => a.cost - b.cost);
      best = spots.find((p) => free(p.c))?.c;
    }
    placed.push(...cells.map(([q, r]) => [q + best[0], r + best[1]]));
    return best;
  });
}
