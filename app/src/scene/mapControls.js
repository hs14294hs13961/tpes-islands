// 群島的鏡頭操作，像在桌上推一張地圖：
//   移動　　滑鼠左鍵拖曳、觸控板兩指滑動、一根手指拖曳、方向鍵或 WASD
//   轉角度　滑鼠右鍵（或按住 Shift）拖曳、觸控板 Shift＋兩指滑動、兩根手指拖曳、Q／E、Shift＋方向鍵
//   縮放　　滾輪、觸控板兩指開合、兩根手指開合、＋／－
//
// 原本用 Three.js 的 OrbitControls，手感怪在三個地方，所以改成自己寫：
// 1. 拖曳距離是估算的，左右滑過頭、上下又跟不上；這裡直接算「手抓著的那一點地面」，抓哪裡就跟到哪裡。
// 2. 放手後的滑行看畫面更新率和滑鼠回報次數，每台電腦不一樣；這裡一律照時間算。
// 3. 游標停在島名牌上就拖不動、滾不了；這裡把名牌那一層也算進來。
import * as THREE from 'three';

const DRAG_START = 6;      // 移動超過幾個像素才算拖曳（不到就是點擊）
const GLIDE = 12;          // 放手後滑行的煞車力道，越大停越快
const FOLLOW = 16;         // 轉角度與縮放的跟手程度，越大越即時
const TURN = 0.0052;       // 拖曳一個像素轉多少（弧度）
const TILT = 0.0038;
const FAR_GRAB = 2.6;      // 抓到很遠的地方（接近海平面）時，改用固定比例移動，才不會一下飛走

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = THREE.MathUtils.clamp;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const shortWay = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * dom：畫布；overlay：蓋在上面的名牌層；onStart：使用者開始操作（用來取消找路、收合提示等）。
 */
export function createMapControls(camera, dom, { overlay, onStart = () => {} } = {}) {
  const target = new THREE.Vector3();
  const view = { radius: 100, phi: 0.8, theta: 0 }; // 現在的鏡頭
  const goal = { radius: 100, phi: 0.8, theta: 0 }; // 要追上的鏡頭（轉角度與縮放會平順追上）
  const api = {
    target, minDistance: 22, maxDistance: 380, minPolar: 0.02, maxPolar: 1.25,
    bounds: { minX: -110, maxX: 110, minZ: -100, maxZ: 100 },
    enabled: true,
    dragged: false, // 這次按下去之後有沒有拖動（有就不算點擊）
  };

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPoint = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const glide = new THREE.Vector3();
  let fly = null;
  let zoomAt = null; // 縮放時固定不動的那一點地面

  function place() {
    camera.position.copy(target).add(offset.setFromSphericalCoords(view.radius, view.phi, view.theta));
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  /** 畫面上的點對到哪一塊地面；看到海平面以上或太遠就回 null。 */
  function groundAt(x, y) {
    ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    plane.constant = -target.y;
    const p = ray.ray.intersectPlane(plane, hitPoint);
    return p && p.distanceTo(camera.position) < view.radius * FAR_GRAB ? p.clone() : null;
  }

  /** 以畫面為準的左右、前後移動（世界單位）。 */
  function shift(right, forward, out = target) {
    const s = Math.sin(view.theta), c = Math.cos(view.theta);
    out.x += right * c - forward * s;
    out.z += -right * s - forward * c;
  }

  function keepInside() {
    const b = api.bounds;
    target.x = clamp(target.x, b.minX, b.maxX);
    target.z = clamp(target.z, b.minZ, b.maxZ);
  }

  const unitsPerPixel = () => (2 * view.radius * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / innerHeight;

  function begin() {
    fly = null;
    glide.set(0, 0, 0);
    onStart();
  }

  function turnBy(dx, dy) {
    goal.theta -= dx * TURN;
    goal.phi = clamp(goal.phi - dy * TILT, api.minPolar, api.maxPolar);
  }

  function zoomBy(factor, x = innerWidth / 2, y = innerHeight / 2) {
    goal.radius = clamp(goal.radius * factor, api.minDistance, api.maxDistance);
    zoomAt = groundAt(x, y);
  }

  function panPixels(dx, dy) {
    const u = unitsPerPixel();
    shift(dx * u, (-dy * u) / Math.max(0.35, Math.cos(view.phi)));
    keepInside();
  }

  // ── 滑鼠與手指 ───────────────────────────────────────

  const pointers = new Map();
  let drag = null;     // { mode, grab, x, y, moved }
  let pinch = null;    // 兩指：{ dist, x, y }
  let blockClick = false;
  let trail = [];      // 最近幾次的位置，用來算放手時的速度

  const inScene = (e) => e.target === dom || (overlay && overlay.contains(e.target));

  function startDrag(e, mode) {
    drag = { mode, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, grab: mode === 'pan' ? groundAt(e.clientX, e.clientY) : null, moved: false, id: e.pointerId };
    trail = [];
  }

  function onDown(e) {
    if (!api.enabled || !inScene(e)) return;
    begin();
    blockClick = false;
    api.dragged = false;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      drag = null;
      blockClick = api.dragged = true;
      return;
    }
    if (pointers.size > 2) return;
    const turn = e.pointerType === 'mouse' && (e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey);
    startDrag(e, turn ? 'turn' : 'pan');
  }

  function onMove(e) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const now = { dist: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      turnBy(now.x - pinch.x, now.y - pinch.y);
      if (now.dist > 10 && pinch.dist > 10) zoomBy(pinch.dist / now.dist, now.x, now.y);
      pinch = now;
      return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < DRAG_START) return;
      drag.moved = true;
      blockClick = api.dragged = true;
      try { dom.setPointerCapture(e.pointerId); } catch { /* 指標已經放開 */ } // 拖出視窗外也不會斷
      dom.style.cursor = drag.mode === 'pan' ? 'grabbing' : 'move';
    }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (drag.mode === 'turn') { turnBy(dx, dy); return; }
    const from = { x: target.x, z: target.z };
    const now = drag.grab && groundAt(e.clientX, e.clientY);
    if (now) {
      target.x += drag.grab.x - now.x;
      target.z += drag.grab.z - now.z;
      keepInside();
    } else panPixels(-dx, -dy);
    place(); // 馬上更新，下一次移動才會從新的位置算起
    trail.push({ t: e.timeStamp, x: target.x - from.x, z: target.z - from.z });
    if (trail.length > 12) trail.shift();
  }

  function onUp(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (pinch) {
      if (pointers.size < 2) pinch = null;
      // 剩一根手指：接著用它拖曳，重新抓住現在的位置，畫面才不會跳
      const [left] = pointers.entries();
      if (left) {
        startDrag({ clientX: left[1].x, clientY: left[1].y, pointerId: left[0] }, 'pan');
        drag.moved = true;
      }
      return;
    }
    if (drag?.mode === 'pan' && drag.moved && !still) {
      const recent = trail.filter((s) => e.timeStamp - s.t < 80);
      if (recent.length > 1) { // 放手前還在動才滑行；停住再放手就停在原地
        const span = Math.max(16, e.timeStamp - recent[0].t) / 1000;
        glide.set(0, 0, 0);
        recent.slice(1).forEach((s) => { glide.x += s.x / span; glide.z += s.z / span; });
        glide.clampLength(0, view.radius * 0.7); // 甩再快也只多滑一小段（約畫面高度的一成）
      }
    }
    drag = null;
    dom.style.cursor = '';
  }

  // 拖曳結束時不要誤觸名牌
  function onClick(e) {
    if (!blockClick || !inScene(e)) return;
    blockClick = false;
    e.stopPropagation();
    e.preventDefault();
  }

  // ── 滾輪與觸控板 ─────────────────────────────────────

  /** 觸控板和滑鼠滾輪送來的是同一種事件，靠數值的特徵分辨。 */
  function fromTrackpad(e) {
    if (e.deltaMode !== 0) return false;
    if (e.deltaX !== 0 && !e.shiftKey) return true; // 滑鼠滾輪不會左右捲（按住 Shift 才會）
    const legacy = e.wheelDeltaY || e.wheelDeltaX;
    return legacy ? legacy === -3 * (e.deltaY || e.deltaX) : Math.abs(e.deltaY) < 50;
  }
  let wheel = { t: -1e9, pad: false }; // 同一次滑動中途不改判斷

  function onWheel(e) {
    if (!api.enabled || !inScene(e)) return;
    e.preventDefault();
    if (e.timeStamp - wheel.t > 250) {
      begin();
      wheel.pad = fromTrackpad(e);
    }
    wheel.t = e.timeStamp;
    const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1;
    const dx = e.deltaX * unit, dy = e.deltaY * unit;
    if (e.ctrlKey) zoomBy(Math.exp(clamp(dy, -60, 60) * 0.011), e.clientX, e.clientY); // 觸控板兩指開合
    else if (wheel.pad && e.shiftKey) turnBy(-dx, -dy);
    else if (wheel.pad) panPixels(dx, dy);
    else { // 滑鼠滾輪：有些電腦一格只送很小的數字，至少當成 40，才不會滾半天沒反應
      const d = dy || dx;
      zoomBy(Math.exp(Math.sign(d) * clamp(Math.abs(d), 40, 160) * 0.0016), e.clientX, e.clientY);
    }
  }

  // Safari 的觸控板開合與旋轉走另一組事件
  let gesture = null;
  function onGesture(e) {
    if (!api.enabled || !inScene(e) || pointers.size) return;
    e.preventDefault();
    if (e.type === 'gesturestart') { begin(); gesture = { scale: e.scale, rotation: e.rotation }; return; }
    if (!gesture) return;
    zoomBy(gesture.scale / e.scale, e.clientX, e.clientY);
    goal.theta += THREE.MathUtils.degToRad(e.rotation - gesture.rotation);
    gesture = { scale: e.scale, rotation: e.rotation };
  }

  // ── 鍵盤與畫面按鈕 ───────────────────────────────────

  const KEYS = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', KeyQ: 'turnL', KeyE: 'turnR',
    Equal: 'in', NumpadAdd: 'in', Minus: 'out', NumpadSubtract: 'out',
  };
  const held = new Map(); // 按住的動作 → 有沒有同時按 Shift
  const speed = new THREE.Vector2();
  const typing = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

  function hold(action, on, shiftKey = false) {
    if (on) {
      if (!held.has(action)) begin();
      held.set(action, shiftKey);
    } else held.delete(action);
  }
  function onKey(e) {
    const action = KEYS[e.code];
    if (!action) return;
    if (e.type === 'keyup') { hold(action, false); return; }
    if (!api.enabled || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    hold(action, true, e.shiftKey);
  }

  function applyHeld(dt) {
    let x = 0, y = 0;
    for (const [action, shiftKey] of held) {
      const step = dt * 1.5;
      if (action === 'turnL' || (shiftKey && action === 'left')) goal.theta -= step;
      else if (action === 'turnR' || (shiftKey && action === 'right')) goal.theta += step;
      else if (action === 'tiltUp' || (shiftKey && action === 'up')) goal.phi = clamp(goal.phi - step * 0.6, api.minPolar, api.maxPolar);
      else if (action === 'tiltDown' || (shiftKey && action === 'down')) goal.phi = clamp(goal.phi + step * 0.6, api.minPolar, api.maxPolar);
      else if (action === 'in' || action === 'out') zoomBy(Math.exp((action === 'in' ? -1 : 1) * dt * 1.5));
      else { x += (action === 'right') - (action === 'left'); y += (action === 'up') - (action === 'down'); }
    }
    const n = Math.hypot(x, y) || 1;
    const k = still ? 1 : 1 - Math.exp(-12 * dt); // 起步與停下都有一點緩衝
    speed.x += ((x / n) * 0.75 - speed.x) * k;
    speed.y += ((y / n) * 0.75 - speed.y) * k;
    if (speed.lengthSq() < 1e-6) return;
    shift(speed.x * view.radius * dt, speed.y * view.radius * dt);
    keepInside();
  }

  // ── 每個畫面 ─────────────────────────────────────────

  api.update = (dt) => {
    if (!api.enabled) held.clear();
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / (still ? 0.01 : 1.3));
      const k = ease(fly.t);
      target.lerpVectors(fly.from.target, fly.to.target, k);
      for (const key of ['radius', 'phi', 'theta']) goal[key] = view[key] = THREE.MathUtils.lerp(fly.from[key], fly.to[key], k);
      if (fly.t >= 1) fly = null;
      place();
      return;
    }
    applyHeld(dt);
    if (glide.lengthSq() > 1e-4) {
      target.addScaledVector(glide, dt);
      glide.multiplyScalar(Math.exp(-GLIDE * dt));
      keepInside();
    }
    const k = still ? 1 : 1 - Math.exp(-FOLLOW * dt);
    view.theta += (goal.theta - view.theta) * k;
    view.phi += (goal.phi - view.phi) * k;
    const next = view.radius + (goal.radius - view.radius) * k;
    if (zoomAt && Math.abs(next - view.radius) > 1e-4) {
      // 以游標指著的地面為中心縮放，那一點在畫面上不會移動
      const s = next / view.radius;
      target.x = zoomAt.x + (target.x - zoomAt.x) * s;
      target.z = zoomAt.z + (target.z - zoomAt.z) * s;
      keepInside();
    }
    view.radius = next;
    place();
  };

  /** 飛到某處。theta 省略＝維持現在的方向；會挑比較近的那一邊轉過去。 */
  api.flyTo = (to, radius, phi, theta = null) => {
    glide.set(0, 0, 0);
    zoomAt = null;
    const end = theta === null ? view.theta : view.theta + shortWay(theta - view.theta);
    fly = {
      t: 0,
      from: { target: target.clone(), ...view },
      to: { target: to.clone(), radius: clamp(radius, api.minDistance, api.maxDistance), phi: clamp(phi, api.minPolar, api.maxPolar), theta: end },
    };
  };
  /** 直接跳到某處（開場用）。 */
  api.jumpTo = (to, radius, phi, theta = 0) => {
    fly = null;
    target.copy(to);
    Object.assign(view, { radius, phi, theta });
    Object.assign(goal, view);
    place();
  };
  api.hold = hold;
  api.view = view;

  addEventListener('pointerdown', onDown);
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  addEventListener('click', onClick, true);
  addEventListener('contextmenu', (e) => { if (inScene(e)) e.preventDefault(); });
  addEventListener('wheel', onWheel, { passive: false });
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) addEventListener(t, onGesture, { passive: false });
  addEventListener('keydown', onKey);
  addEventListener('keyup', onKey);
  addEventListener('blur', () => { held.clear(); pointers.clear(); drag = null; pinch = null; dom.style.cursor = ''; });
  dom.style.touchAction = 'none';
  if (overlay) overlay.style.touchAction = 'none';
  return api;
}
