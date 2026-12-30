(function (global) {
  'use strict';

  const COLS = 72;
  const ROWS = 36;
  const SHADE_RAMP = '.,:-=+*#%@';
  const GLITCH_CHARS = '/\\|?#%@$!*~:=+_-░▒▓█';

  function sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  function add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  }

  function scale(v, s) {
    return [v[0] * s, v[1] * s, v[2] * s];
  }

  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function normalize(v) {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }

  function distSq(a, b) {
    const dx = a[0] - b[0];
    const dy = a[1] - b[1];
    const dz = a[2] - b[2];
    return dx * dx + dy * dy + dz * dz;
  }

  function quatNormalize(q) {
    const len = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    return [q[0] / len, q[1] / len, q[2] / len, q[3] / len];
  }

  function quatMul(a, b) {
    const [aw, ax, ay, az] = a;
    const [bw, bx, by, bz] = b;
    return [
      aw * bw - ax * bx - ay * by - az * bz,
      aw * bx + ax * bw + ay * bz - az * by,
      aw * by - ax * bz + ay * bw + az * bx,
      aw * bz + ax * by - ay * bx + az * bw
    ];
  }

  function quatFromAxisAngle(axis, angle) {
    const [ux, uy, uz] = normalize(axis);
    const half = angle * 0.5;
    const s = Math.sin(half);
    return [Math.cos(half), ux * s, uy * s, uz * s];
  }

  function rotateByQuat(v, q) {
    const [w, qx, qy, qz] = q;
    const [vx, vy, vz] = v;
    // t = 2 * cross(q.xyz, v)
    const tx = 2 * (qy * vz - qz * vy);
    const ty = 2 * (qz * vx - qx * vz);
    const tz = 2 * (qx * vy - qy * vx);
    // v' = v + w * t + cross(q.xyz, t)
    return [
      vx + w * tx + (qy * tz - qz * ty),
      vy + w * ty + (qz * tx - qx * tz),
      vz + w * tz + (qx * ty - qy * tx)
    ];
  }

  function orientTrianglesOutward(vertices, faces) {
    return faces.map(([i0, i1, i2]) => {
      const a = vertices[i0];
      const b = vertices[i1];
      const c = vertices[i2];
      const normal = cross(sub(b, a), sub(c, a));
      const centroid = scale(add(add(a, b), c), 1 / 3);
      if (dot(normal, centroid) < 0) {
        return [i0, i2, i1];
      }
      return [i0, i1, i2];
    });
  }

  function buildUniqueEdges(faces) {
    const seen = new Set();
    const edges = [];
    for (const [a, b, c] of faces) {
      const pairs = [
        [a, b],
        [b, c],
        [c, a]
      ];
      for (const [u, v] of pairs) {
        const key = u < v ? `${u}:${v}` : `${v}:${u}`;
        if (!seen.has(key)) {
          seen.add(key);
          edges.push([u, v]);
        }
      }
    }
    return edges;
  }

  function createCube() {
    const s = 0.88;
    const vertices = [
      [-s, -s, -s],
      [s, -s, -s],
      [s, s, -s],
      [-s, s, -s],
      [-s, -s, s],
      [s, -s, s],
      [s, s, s],
      [-s, s, s]
    ];
    const quads = [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [0, 3, 7, 4],
      [1, 2, 6, 5]
    ];
    const rawFaces = [];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7]
    ];
    for (const [a, b, c, d] of quads) {
      rawFaces.push([a, b, c], [a, c, d]);
    }
    return {
      name: 'CUBE',
      vertices,
      faces: orientTrianglesOutward(vertices, rawFaces),
      edges
    };
  }

  function createTetrahedron() {
    const r = 1.68;
    const raw = [
      [1, 1, 1],
      [1, -1, -1],
      [-1, 1, -1],
      [-1, -1, 1]
    ];
    const vertices = raw.map((v) => scale(normalize(v), r));
    const faces = orientTrianglesOutward(vertices, [
      [0, 1, 2],
      [0, 1, 3],
      [0, 2, 3],
      [1, 2, 3]
    ]);
    return {
      name: 'TETRAHEDRON',
      vertices,
      faces,
      edges: buildUniqueEdges(faces)
    };
  }

  function createOctahedron() {
    const r = 1.58;
    const vertices = [
      [r, 0, 0],
      [-r, 0, 0],
      [0, r, 0],
      [0, -r, 0],
      [0, 0, r],
      [0, 0, -r]
    ];
    const faces = orientTrianglesOutward(vertices, [
      [0, 2, 4],
      [0, 4, 3],
      [0, 3, 5],
      [0, 5, 2],
      [1, 4, 2],
      [1, 3, 4],
      [1, 5, 3],
      [1, 2, 5]
    ]);
    return {
      name: 'OCTAHEDRON',
      vertices,
      faces,
      edges: buildUniqueEdges(faces)
    };
  }

  function buildIcosahedronTopology() {
    const phi = (1 + Math.sqrt(5)) / 2;
    const raw = [
      [0, 1, phi], [0, -1, phi], [0, 1, -phi], [0, -1, -phi],
      [1, phi, 0], [-1, phi, 0], [1, -phi, 0], [-1, -phi, 0],
      [phi, 0, 1], [-phi, 0, 1], [phi, 0, -1], [-phi, 0, -1]
    ];
    const rawFaces = [];
    for (let i = 0; i < raw.length; i++) {
      for (let j = i + 1; j < raw.length; j++) {
        if (distSq(raw[i], raw[j]) > 4.5) continue;
        for (let k = j + 1; k < raw.length; k++) {
          if (distSq(raw[i], raw[k]) <= 4.5 && distSq(raw[j], raw[k]) <= 4.5) {
            rawFaces.push([i, j, k]);
          }
        }
      }
    }
    return { raw, rawFaces };
  }

  function createIcosahedron() {
    const r = 1.56;
    const { raw, rawFaces } = buildIcosahedronTopology();
    const vertices = raw.map((v) => scale(normalize(v), r));
    const faces = orientTrianglesOutward(vertices, rawFaces);
    return {
      name: 'ICOSAHEDRON',
      vertices,
      faces,
      edges: buildUniqueEdges(faces)
    };
  }

  function createDodecahedron() {
    const r = 1.56;
    const { raw, rawFaces } = buildIcosahedronTopology();

    // Dual vertices: normalized centroids of the 20 icosahedron faces
    const vertices = rawFaces.map(([i0, i1, i2]) => {
      const c = scale(add(add(raw[i0], raw[i1]), raw[i2]), 1 / 3);
      return scale(normalize(c), r);
    });

    const fanFaces = [];
    const edgeSet = new Set();
    const edges = [];

    for (let vIdx = 0; vIdx < raw.length; vIdx++) {
      const n = normalize(raw[vIdx]);
      const adjFaceIndices = [];
      for (let fIdx = 0; fIdx < rawFaces.length; fIdx++) {
        const f = rawFaces[fIdx];
        if (f[0] === vIdx || f[1] === vIdx || f[2] === vIdx) {
          adjFaceIndices.push(fIdx);
        }
      }

      const ref = Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
      const t1 = normalize(cross(n, ref));
      const t2 = cross(n, t1);

      adjFaceIndices.sort((fa, fb) => {
        const va = vertices[fa];
        const vb = vertices[fb];
        const angA = Math.atan2(dot(va, t2), dot(va, t1));
        const angB = Math.atan2(dot(vb, t2), dot(vb, t1));
        return angA - angB;
      });

      const p = adjFaceIndices;
      if (p.length === 5) {
        fanFaces.push([p[0], p[1], p[2]], [p[0], p[2], p[3]], [p[0], p[3], p[4]]);
        for (let k = 0; k < 5; k++) {
          const u = p[k];
          const v = p[(k + 1) % 5];
          const key = u < v ? `${u}:${v}` : `${v}:${u}`;
          if (!edgeSet.has(key)) {
            edgeSet.add(key);
            edges.push([u, v]);
          }
        }
      }
    }

    return {
      name: 'DODECAHEDRON',
      vertices,
      faces: orientTrianglesOutward(vertices, fanFaces),
      edges
    };
  }

  function createTorus() {
    const R = 1.08;
    const r = 0.44;
    const uSegs = 16;
    const vSegs = 10;
    const vertices = [];
    const faces = [];
    const edges = [];

    for (let i = 0; i < uSegs; i++) {
      const u = (i / uSegs) * Math.PI * 2;
      const cu = Math.cos(u);
      const su = Math.sin(u);
      for (let j = 0; j < vSegs; j++) {
        const v = (j / vSegs) * Math.PI * 2;
        const cv = Math.cos(v);
        const sv = Math.sin(v);
        const rad = R + r * cv;
        vertices.push([rad * cu, r * sv, rad * su]);
      }
    }

    const idx = (i, j) => ((i % uSegs) * vSegs) + (j % vSegs);

    function pushTubeOrientedTriangle(i0, i1, i2) {
      const a = vertices[i0];
      const b = vertices[i1];
      const c = vertices[i2];
      const normal = cross(sub(b, a), sub(c, a));
      const centroid = scale(add(add(a, b), c), 1 / 3);
      const lenXZ = Math.hypot(centroid[0], centroid[2]) || 1;
      const tubeCenter = [R * (centroid[0] / lenXZ), 0, R * (centroid[2] / lenXZ)];
      if (dot(normal, sub(centroid, tubeCenter)) < 0) {
        faces.push([i0, i2, i1]);
      } else {
        faces.push([i0, i1, i2]);
      }
    }

    for (let i = 0; i < uSegs; i++) {
      const iNext = (i + 1) % uSegs;
      for (let j = 0; j < vSegs; j++) {
        const jNext = (j + 1) % vSegs;
        const a = idx(i, j);
        const b = idx(iNext, j);
        const c = idx(iNext, jNext);
        const d = idx(i, jNext);
        pushTubeOrientedTriangle(a, b, c);
        pushTubeOrientedTriangle(a, c, d);
      }
    }

    // Sparse meridian & latitude accent edges
    for (let i = 0; i < uSegs; i += 4) {
      for (let j = 0; j < vSegs; j++) {
        edges.push([idx(i, j), idx(i, j + 1)]);
      }
    }
    for (const j of [0, 5]) {
      for (let i = 0; i < uSegs; i++) {
        edges.push([idx(i, j), idx(i + 1, j)]);
      }
    }

    return {
      name: 'TORUS',
      vertices,
      faces,
      edges
    };
  }

  function edgeGlyph(dx, dy) {
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);
    if (adx < 0.001 && ady < 0.001) return '+';
    const ratio = ady / (adx || 0.0001);
    if (ratio < 0.35) return '-';
    if (ratio > 2.2) return '|';
    return dx * dy >= 0 ? '\\' : '/';
  }

  function scrambleLabel(text, intensity) {
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch !== ' ' && Math.random() < intensity) {
        out += GLITCH_CHARS[(Math.random() * GLITCH_CHARS.length) | 0];
      } else {
        out += ch;
      }
    }
    return out;
  }

  class AsciiPolyhedronEngine {
    constructor(stageEl, options = {}) {
      this.stageEl = stageEl;
      this.onStateUpdate = options.onStateUpdate || (() => {});
      this.onIntroTick = options.onIntroTick || null;
      this.holdDuration = options.holdDuration || 10000;
      this.glitchDuration = options.glitchDuration || 750;

      this.shapes = [
        createCube(),
        createTetrahedron(),
        createOctahedron(),
        createIcosahedron(),
        createDodecahedron(),
        createTorus()
      ];
      this.shapeIndex = 0;
      this.nextShapeIndex = 1;

      this.charBuf = new Array(COLS * ROWS);
      this.zBuf = new Float32Array(COLS * ROWS);
      this.lightDir = normalize([0.45, 0.65, 0.85]);

      // Screen-space quaternion orientation
      this.q = quatNormalize(
        quatMul(
          quatFromAxisAngle([1, 0, 0], 0.45),
          quatMul(
            quatFromAxisAngle([0, 1, 0], 0.7),
            quatFromAxisAngle([0, 0, 1], 0.12)
          )
        )
      );

      this.dragVelPitch = 0;
      this.dragVelYaw = 0;
      this.isDragging = false;
      this.lastPointerX = 0;
      this.lastPointerY = 0;

      this.charAspect = 0.55;
      this.holdElapsed = 0;
      this.timerFrozen = false;
      this.isGlitching = false;
      this.glitchElapsed = 0;

      this.mouseClientX = (window.innerWidth || 1280) * 0.5;
      this.mouseClientY = (window.innerHeight || 800) * 0.5;
      this.eyeMode = false;
      this.eyeElapsed = 0;
      this.eyeDuration = 20000;
      this.eyeLookX = 0;
      this.eyeLookY = 0;
      this.pendingEyeEnter = false;
      this.pendingEyeExit = false;
      this.overdriveTimer = 0;

      this.introActive = false;
      this.introComplete = false;
      this.introDuration = 1400;
      this.introElapsed = 0;
      this.lastIntroRevealCount = 0;
      this.onIntroComplete = null;

      this.running = false;
      this.rafId = 0;
      this.lastTime = 0;
      this.lastStateEmit = 0;

      this.fitFontToStage();
      this.measureCharAspect();
      this.bindEvents();

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          this.fitFontToStage();
          this.measureCharAspect();
        });
      }
    }

    fitFontToStage() {
      const parent = this.stageEl.parentElement;
      if (!parent) return;
      let availWidth = parent.clientWidth;
      if (!availWidth) return;

      // Subtract visible side ornament widths + gaps if inside .stage-frame
      const siblings = parent.children;
      let sideOverhead = 0;
      for (let i = 0; i < siblings.length; i++) {
        const el = siblings[i];
        if (el !== this.stageEl && el.offsetWidth > 0) {
          sideOverhead += el.offsetWidth + 12;
        }
      }
      availWidth = Math.max(180, availWidth - sideOverhead);

      const rawSize = (availWidth * 0.96) / (COLS * 0.61);
      const halfPx = Math.floor(rawSize * 2) / 2;
      const size = Math.max(4.5, Math.min(13, halfPx));
      this.stageEl.style.fontSize = `${size}px`;
    }

    measureCharAspect() {
      const style = window.getComputedStyle(this.stageEl);
      const probe = document.createElement('span');
      probe.textContent = 'MMMMMMMMMM';
      probe.style.position = 'absolute';
      probe.style.visibility = 'hidden';
      probe.style.pointerEvents = 'none';
      probe.style.whiteSpace = 'pre';
      probe.style.fontFamily = style.fontFamily;
      probe.style.fontSize = style.fontSize;
      probe.style.lineHeight = style.lineHeight;
      document.body.appendChild(probe);
      const rect = probe.getBoundingClientRect();
      document.body.removeChild(probe);
      if (rect.width > 0 && rect.height > 0) {
        const aspect = (rect.width / 10) / rect.height;
        if (aspect > 0.3 && aspect < 0.9) {
          this.charAspect = aspect;
        }
      }
    }

    applyScreenDelta(dpitch, dyaw, droll) {
      let delta = [1, 0, 0, 0];
      if (dpitch !== 0) delta = quatMul(quatFromAxisAngle([1, 0, 0], dpitch), delta);
      if (dyaw !== 0) delta = quatMul(quatFromAxisAngle([0, 1, 0], dyaw), delta);
      if (droll !== 0) delta = quatMul(quatFromAxisAngle([0, 0, 1], droll), delta);
      this.q = quatNormalize(quatMul(delta, this.q));
    }

    bindEvents() {
      this._onResize = () => {
        this.fitFontToStage();
        this.measureCharAspect();
      };
      window.addEventListener('resize', this._onResize);

      this._onPointerDown = (e) => {
        this.isDragging = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.dragVelPitch = 0;
        this.dragVelYaw = 0;
        if (this.stageEl.setPointerCapture) {
          try {
            this.stageEl.setPointerCapture(e.pointerId);
          } catch (_) {
            // ignore capture failures
          }
        }
      };

      this._onPointerMove = (e) => {
        this.mouseClientX = e.clientX;
        this.mouseClientY = e.clientY;
        if (!this.isDragging) return;
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;

        // Horizontal drag (dx) -> yaw around screen +Y; vertical drag (dy) -> pitch around screen +X
        const yawDelta = dx * 0.011;
        const pitchDelta = dy * 0.011;
        this.applyScreenDelta(pitchDelta, yawDelta, 0);

        this.dragVelYaw = Math.max(-14, Math.min(14, dx * 0.22));
        this.dragVelPitch = Math.max(-14, Math.min(14, dy * 0.22));
      };

      this._onPointerUp = () => {
        if (
          this.isDragging &&
          !this.eyeMode &&
          !this.isGlitching &&
          Math.hypot(this.dragVelYaw, this.dragVelPitch) > 4.2
        ) {
          this.overdriveTimer = 1.6;
        }
        this.isDragging = false;
      };

      this.stageEl.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('pointercancel', this._onPointerUp);
    }

    startIntro(durationMs = 1400, onComplete = null) {
      this.introDuration = durationMs;
      this.introElapsed = 0;
      this.lastIntroRevealCount = 0;
      this.introActive = true;
      this.introComplete = false;
      this.holdElapsed = 0;
      this.isGlitching = false;
      this.onIntroComplete = onComplete;
      this.start();
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastTime = performance.now();
      const tick = (now) => {
        if (!this.running) return;
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        this.update(dt, now);
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    pause() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
    }

    resume() {
      if (!this.running) {
        this.start();
      }
    }

    toggleTimerFreeze() {
      this.timerFrozen = !this.timerFrozen;
      this.emitState(true);
      return this.timerFrozen;
    }

    triggerEyeMode(durationMs = 20000) {
      if (this.introActive && !this.introComplete) return;
      this.eyeDuration = durationMs;
      this.eyeElapsed = 0;
      this.overdriveTimer = 0;
      if (this.eyeMode) {
        return;
      }
      this.pendingEyeEnter = true;
      this.pendingEyeExit = false;
      this.isGlitching = true;
      this.glitchElapsed = 0;
      this.holdElapsed = 0;
      this.emitState(true);
    }

    triggerNext() {
      if (this.introActive && !this.introComplete) return;
      if (this.isGlitching) return;
      if (this.eyeMode) {
        this.pendingEyeExit = true;
        this.pendingEyeEnter = false;
        this.nextShapeIndex = (this.shapeIndex + 1) % this.shapes.length;
        this.isGlitching = true;
        this.glitchElapsed = 0;
        this.holdElapsed = 0;
        this.emitState(true);
        return;
      }
      this.nextShapeIndex = (this.shapeIndex + 1) % this.shapes.length;
      this.isGlitching = true;
      this.glitchElapsed = 0;
      this.holdElapsed = 0;
      this.emitState(true);
    }

    update(dt, now) {
      if (this.overdriveTimer > 0) {
        this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
      }

      if (!this.isDragging) {
        const dpitch = (0.36 + this.dragVelPitch) * dt;
        const dyaw = (0.72 + this.dragVelYaw) * dt;
        const droll = 0.14 * dt;
        this.applyScreenDelta(dpitch, dyaw, droll);

        const dampRate = this.overdriveTimer > 0 ? 1.5 : 4.5;
        const damp = Math.exp(-dampRate * dt);
        this.dragVelPitch *= damp;
        this.dragVelYaw *= damp;
      }

      if (this.introActive && !this.introComplete) {
        this.introElapsed += dt * 1000;
        if (this.introElapsed >= this.introDuration) {
          this.introElapsed = this.introDuration;
          this.introActive = false;
          this.introComplete = true;
          this.holdElapsed = 0;
          if (this.onIntroComplete) {
            const cb = this.onIntroComplete;
            this.onIntroComplete = null;
            cb();
          }
          this.emitState(true);
        }
        return;
      }

      if (!this.introComplete) return;

      if (this.isGlitching) {
        this.glitchElapsed += dt * 1000;
        const p = this.glitchElapsed / this.glitchDuration;
        if (p >= 0.5) {
          if (this.pendingEyeEnter) {
            this.eyeMode = true;
            this.pendingEyeEnter = false;
            this.eyeElapsed = 0;
            this.eyeLookX = 0;
            this.eyeLookY = 0;
          } else if (this.pendingEyeExit) {
            this.eyeMode = false;
            this.pendingEyeExit = false;
            this.shapeIndex = this.nextShapeIndex;
          } else if (this.shapeIndex !== this.nextShapeIndex) {
            this.shapeIndex = this.nextShapeIndex;
          }
        }
        if (this.glitchElapsed >= this.glitchDuration) {
          this.isGlitching = false;
          this.glitchElapsed = 0;
          this.holdElapsed = 0;
          if (!this.eyeMode) {
            this.shapeIndex = this.nextShapeIndex;
          }
          this.emitState(true);
        } else if (now - this.lastStateEmit > 70) {
          this.lastStateEmit = now;
          this.emitState(false);
        }
      } else if (this.eyeMode) {
        this.eyeElapsed += dt * 1000;
        const remaining = this.eyeDuration - this.eyeElapsed;
        let targetX = 0;
        let targetY = 0;
        if (remaining > 3000) {
          const rect = this.stageEl.getBoundingClientRect();
          const cx = rect.left + rect.width * 0.5;
          const cy = rect.top + rect.height * 0.5;
          const dx = this.mouseClientX - cx;
          const dy = this.mouseClientY - cy;
          const normX = Math.max(-1, Math.min(1, dx / Math.max(180, (window.innerWidth || 1280) * 0.35)));
          const normY = Math.max(-1, Math.min(1, dy / Math.max(140, (window.innerHeight || 800) * 0.35)));
          targetX = normX * 9.5;
          targetY = normY * 3.2;
        }
        const follow = 1 - Math.exp(-9 * dt);
        this.eyeLookX += (targetX - this.eyeLookX) * follow;
        this.eyeLookY += (targetY - this.eyeLookY) * follow;

        if (this.eyeElapsed >= this.eyeDuration) {
          this.pendingEyeExit = true;
          this.pendingEyeEnter = false;
          this.nextShapeIndex = this.shapeIndex;
          this.isGlitching = true;
          this.glitchElapsed = 0;
          this.emitState(true);
        }
      } else if (!this.timerFrozen) {
        this.holdElapsed += dt * 1000;
        if (this.holdElapsed >= this.holdDuration) {
          this.triggerNext();
        } else if (now - this.lastStateEmit > 180) {
          this.lastStateEmit = now;
          this.emitState(false);
        }
      }
    }

    emitState(force) {
      const shape = this.shapes[this.shapeIndex];
      const remainingMs = Math.max(0, this.holdDuration - this.holdElapsed);
      this.onStateUpdate({
        index: this.shapeIndex,
        total: this.shapes.length,
        name: shape.name,
        remainingMs,
        timerFrozen: this.timerFrozen,
        isGlitching: this.isGlitching,
        glitchText: this.isGlitching ? scrambleLabel(shape.name, 0.7) : shape.name,
        force
      });
    }

    renderShapeToBuffers(shape) {
      this.charBuf.fill(' ');
      this.zBuf.fill(-Infinity);

      const camZ = 4.6;
      const fov = 64;
      const halfW = COLS * 0.5;
      const halfH = ROWS * 0.5;

      const worldVerts = shape.vertices.map((v) => rotateByQuat(v, this.q));
      const projVerts = worldVerts.map(([x, y, z]) => {
        const invZ = 1 / (camZ - z);
        const sx = halfW + x * invZ * fov;
        const sy = halfH - y * invZ * fov * this.charAspect;
        return [sx, sy, z];
      });

      // Pass 1: Z-buffered shaded triangles
      for (const [i0, i1, i2] of shape.faces) {
        const w0 = worldVerts[i0];
        const w1 = worldVerts[i1];
        const w2 = worldVerts[i2];

        const normal = normalize(cross(sub(w1, w0), sub(w2, w0)));
        const centroid = scale(add(add(w0, w1), w2), 1 / 3);
        const viewVec = sub([0, 0, camZ], centroid);
        if (dot(normal, viewVec) <= 0) continue;

        const lum = 0.14 + 0.86 * Math.max(0, dot(normal, this.lightDir));
        const shadeIdx = Math.min(
          SHADE_RAMP.length - 1,
          Math.max(0, Math.floor(lum * (SHADE_RAMP.length - 1)))
        );
        const glyph = SHADE_RAMP[shadeIdx];

        const [x0, y0, z0] = projVerts[i0];
        const [x1, y1, z1] = projVerts[i1];
        const [x2, y2, z2] = projVerts[i2];

        const area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
        if (Math.abs(area) < 0.001) continue;
        const invArea = 1 / area;

        const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
        const maxX = Math.min(COLS - 1, Math.ceil(Math.max(x0, x1, x2)));
        const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
        const maxY = Math.min(ROWS - 1, Math.ceil(Math.max(y0, y1, y2)));

        for (let py = minY; py <= maxY; py++) {
          const cy = py + 0.5;
          for (let px = minX; px <= maxX; px++) {
            const cx = px + 0.5;
            const wA = ((x1 - cx) * (y2 - cy) - (y1 - cy) * (x2 - cx)) * invArea;
            const wB = ((x2 - cx) * (y0 - cy) - (y2 - cy) * (x0 - cx)) * invArea;
            const wC = 1 - wA - wB;
            if (wA >= -0.002 && wB >= -0.002 && wC >= -0.002) {
              const z = wA * z0 + wB * z1 + wC * z2;
              const idx = py * COLS + px;
              if (z > this.zBuf[idx]) {
                this.zBuf[idx] = z;
                this.charBuf[idx] = glyph;
              }
            }
          }
        }
      }

      // Pass 2: Crisp edge & vertex accents
      for (const [u, v] of shape.edges) {
        const [x0, y0, z0] = projVerts[u];
        const [x1, y1, z1] = projVerts[v];
        const dx = x1 - x0;
        const dy = y1 - y0;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.4));
        const glyph = edgeGlyph(dx, dy);

        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const px = Math.round(x0 + dx * t);
          const py = Math.round(y0 + dy * t);
          if (px < 0 || px >= COLS || py < 0 || py >= ROWS) continue;
          const z = z0 + (z1 - z0) * t;
          const idx = py * COLS + px;
          if (z + 0.04 >= this.zBuf[idx]) {
            this.zBuf[idx] = Math.max(this.zBuf[idx], z);
            this.charBuf[idx] = glyph;
          }
        }
      }

      for (let i = 0; i < projVerts.length; i++) {
        const [vx, vy, vz] = projVerts[i];
        const px = Math.round(vx);
        const py = Math.round(vy);
        if (px < 0 || px >= COLS || py < 0 || py >= ROWS) continue;
        const idx = py * COLS + px;
        if (vz + 0.07 >= this.zBuf[idx]) {
          this.charBuf[idx] = '+';
        }
      }
    }

    applyIntroMask(progress) {
      const nonSpace = [];
      for (let i = 0; i < this.charBuf.length; i++) {
        if (this.charBuf[i] !== ' ') {
          nonSpace.push(i);
        }
      }
      const revealCount = Math.floor(progress * nonSpace.length);
      if (revealCount > this.lastIntroRevealCount) {
        this.lastIntroRevealCount = revealCount;
        if (this.onIntroTick) {
          this.onIntroTick();
        }
      }
      for (let k = revealCount; k < nonSpace.length; k++) {
        this.charBuf[nonSpace[k]] = ' ';
      }
      if (revealCount < nonSpace.length && revealCount >= 0) {
        const cursorIdx = nonSpace[revealCount];
        this.charBuf[cursorIdx] = '█';
      }
    }

    applyGlitch(progress) {
      let intensity;
      if (progress < 0.45) {
        intensity = progress / 0.45;
      } else if (progress < 0.58) {
        intensity = 1;
      } else {
        intensity = Math.max(0, (1 - progress) / 0.42);
      }

      const src = this.charBuf.slice();

      // Horizontal band tearing
      let row = 0;
      while (row < ROWS) {
        const bandHeight = 1 + ((Math.random() * 4) | 0);
        const shiftChance = 0.28 + 0.52 * intensity;
        const shift = Math.random() < shiftChance
          ? Math.round((Math.random() * 2 - 1) * (2 + 9 * intensity))
          : 0;
        const blankSlice = progress >= 0.43 && progress <= 0.6 && Math.random() < 0.22;

        for (let r = row; r < Math.min(ROWS, row + bandHeight); r++) {
          const base = r * COLS;
          for (let c = 0; c < COLS; c++) {
            if (blankSlice) {
              this.charBuf[base + c] = ' ';
              continue;
            }
            const srcCol = c - shift;
            this.charBuf[base + c] =
              srcCol >= 0 && srcCol < COLS ? src[base + srcCol] : ' ';
          }
        }
        row += bandHeight;
      }

      // Corrupt shape cells & inject scanline bursts
      for (let r = 0; r < ROWS; r++) {
        const burstRow = Math.random() < 0.14 * intensity;
        const base = r * COLS;
        for (let c = 0; c < COLS; c++) {
          const idx = base + c;
          const ch = this.charBuf[idx];
          if (ch !== ' ') {
            if (Math.random() < 0.55 * intensity) {
              this.charBuf[idx] = GLITCH_CHARS[(Math.random() * GLITCH_CHARS.length) | 0];
            }
          } else if (burstRow && Math.random() < 0.18 * intensity) {
            this.charBuf[idx] = GLITCH_CHARS[(Math.random() * GLITCH_CHARS.length) | 0];
          }
        }
      }
    }

    renderEyeToBuffers() {
      this.charBuf.fill(' ');
      const cx = COLS * 0.5;
      const cy = ROWS * 0.5;
      const halfSpan = 26;
      const maxOpen = 10.5;
      const aspect = this.charAspect || 0.55;

      const remaining = this.eyeDuration - this.eyeElapsed;
      const isFinalStare = remaining <= 3000;
      const jitterX = isFinalStare ? (Math.random() - 0.5) * 1.15 : 0;
      const jitterY = isFinalStare ? (Math.random() - 0.5) * 0.55 : 0;
      const gazeX = this.eyeLookX + jitterX;
      const gazeY = this.eyeLookY + jitterY;

      for (let py = 0; py < ROWS; py++) {
        const dy = py + 0.5 - cy;
        for (let px = 0; px < COLS; px++) {
          const dx = px + 0.5 - cx;
          const ax = Math.abs(dx);
          if (ax > halfSpan + 1.5) continue;

          const nx = Math.min(1, ax / halfSpan);
          const openH = maxOpen * Math.pow(Math.max(0, 1 - nx * nx), 0.72);
          const ady = Math.abs(dy);
          const idx = py * COLS + px;

          if (ady > openH + 1.35) continue;

          // Eyelid outline
          if (ady > openH) {
            if (ax > halfSpan - 1.2) {
              this.charBuf[idx] = '+';
            } else if (nx < 0.35) {
              this.charBuf[idx] = dy < 0 ? '_' : '-';
            } else {
              this.charBuf[idx] = dx * dy >= 0 ? '\\' : '/';
            }
            continue;
          }

          // Inside eye opening: iris & pupil
          const rx = dx - gazeX;
          const ry = (dy - gazeY) / aspect;
          const dist = Math.hypot(rx, ry);

          if (dist < 3.35) {
            // Pitch-black pupil void with sharp catchlight
            const catchDist = Math.hypot(rx + 1.4, ry + 1.1);
            this.charBuf[idx] = catchDist < 1.15 ? '*' : ' ';
          } else if (dist < 7.2) {
            // Radial iris fibers
            const angle = Math.atan2(ry, rx);
            const spoke = Math.abs(Math.sin(angle * 8));
            this.charBuf[idx] = spoke > 0.68 ? '#' : (spoke > 0.35 ? '=' : '+');
          } else if (dist < 8.1) {
            // Crisp limbus ring
            this.charBuf[idx] = '%';
          } else {
            // Sclera with subtle top-lid shadow
            if (dy < -openH + 1.6) {
              this.charBuf[idx] = ':';
            } else if (((px + py) % 3) === 0) {
              this.charBuf[idx] = '.';
            } else if (ax > halfSpan - 4) {
              this.charBuf[idx] = ',';
            }
          }
        }
      }
    }

    applyOverdriveGlitch(strength) {
      const s = Math.max(0, Math.min(1, strength));
      const src = this.charBuf.slice();
      for (let r = 0; r < ROWS; r++) {
        const base = r * COLS;
        const shift = Math.random() < 0.28 * s ? Math.round((Math.random() * 2 - 1) * (1 + 5 * s)) : 0;
        for (let c = 0; c < COLS; c++) {
          const sc = c - shift;
          let ch = sc >= 0 && sc < COLS ? src[base + sc] : ' ';
          if (ch !== ' ' && Math.random() < 0.16 * s) {
            ch = GLITCH_CHARS[(Math.random() * GLITCH_CHARS.length) | 0];
          }
          this.charBuf[base + c] = ch;
        }
      }
    }

    render() {
      if (this.eyeMode) {
        this.renderEyeToBuffers();
      } else {
        const shape = this.shapes[this.shapeIndex];
        this.renderShapeToBuffers(shape);
      }

      if (this.introActive && !this.introComplete) {
        const p = Math.min(1, this.introElapsed / this.introDuration);
        this.applyIntroMask(p);
      } else if (this.isGlitching) {
        const p = Math.min(1, this.glitchElapsed / this.glitchDuration);
        this.applyGlitch(p);
      } else if (this.overdriveTimer > 0) {
        this.applyOverdriveGlitch(this.overdriveTimer / 1.6);
      }

      const lines = new Array(ROWS);
      for (let r = 0; r < ROWS; r++) {
        const start = r * COLS;
        lines[r] = this.charBuf.slice(start, start + COLS).join('');
      }
      this.stageEl.textContent = lines.join('\n');
    }
  }

  class AsciiParticleField {
    constructor(canvasEl) {
      this.canvas = canvasEl;
      this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
      this.glyphs = ['.', ':', '·', '+', '*', '/', '\\', '-', '~', 'x'];
      this.particles = [];
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.pointerX = -9999;
      this.pointerY = -9999;
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.fadeInElapsed = 0;
      this.passwordWords = ['avoid', 'cubic', 'i_see_you', 'noclip', 'rain', 'mewstatic', 'Mona_Lisa', 'HumanoidRoot', 'SwordMachine', 'Dream_Diary', 'Garden_Entrance'];
      this.lastPasswordIdx = -1;
      this.nextPasswordDelay = this.randomPasswordDelay();
      this.passwordTimer = 0;
      this.passwordFlyer = null;
      this.rainRemaining = 0;
      this.rainDrops = [];
      this.snowflakes = [];
      this.snowTime = 0;
      this.newYearMode = false;
      this.fireworkCooldown = 1.2;
      this.fireworkRockets = [];
      this.fireworkSparks = [];
      this.running = false;
      this.lastTime = 0;
      this.rafId = 0;

      if (this.ctx) {
        this.resize();
        this.bindEvents();
      }
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth || 1280;
      this.height = window.innerHeight || 800;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      const targetCount = this.width < 640 ? 28 : 55;
      while (this.particles.length < targetCount) {
        this.particles.push(this.makeParticle(true));
      }
      if (this.particles.length > targetCount) {
        this.particles.length = targetCount;
      }

      const snowCount = this.width < 640 ? 45 : 85;
      while (this.snowflakes.length < snowCount) {
        this.snowflakes.push(this.makeSnowflake(true));
      }
      if (this.snowflakes.length > snowCount) {
        this.snowflakes.length = snowCount;
      }
    }

    makeSnowflake(randomY = false) {
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : -10 - Math.random() * 24,
        vy: 28 + Math.random() * 44,
        vx: (Math.random() - 0.5) * 14,
        swayAmp: 6 + Math.random() * 14,
        swaySpeed: 0.7 + Math.random() * 1.4,
        swayPhase: Math.random() * Math.PI * 2,
        size: 10 + Math.random() * 7,
        baseAlpha: 0.24 + Math.random() * 0.42
      };
    }

    makeParticle(randomY) {
      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : this.height + 16,
        vx: (Math.random() - 0.5) * 8,
        vy: -(6 + Math.random() * 12),
        glyph: this.glyphs[(Math.random() * this.glyphs.length) | 0],
        size: 10 + ((Math.random() * 5) | 0),
        baseAlpha: 0.05 + Math.random() * 0.12,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.7 + Math.random() * 1.4
      };
    }

    randomPasswordDelay() {
      return 10 + Math.random() * 10;
    }

    spawnPasswordFlyer() {
      let idx = (Math.random() * this.passwordWords.length) | 0;
      if (this.passwordWords.length > 1 && idx === this.lastPasswordIdx) {
        idx = (idx + 1) % this.passwordWords.length;
      }
      this.lastPasswordIdx = idx;
      this.passwordFlyer = {
        text: this.passwordWords[idx],
        x: this.width * (0.15 + Math.random() * 0.7),
        y: this.height + 24,
        vx: (Math.random() - 0.5) * 60,
        vy: -(135 + Math.random() * 35),
        size: 13,
        alpha: 0.14
      };
    }

    triggerRain(durationMs = 5000) {
      this.rainRemaining = Math.max(0.5, durationMs / 1000);
      const count = this.width < 640 ? 75 : 140;
      const rainChars = '01|:.\\/+#*';
      const tokens = ['0x00', '404', 'ERR'];
      this.rainDrops = [];
      for (let i = 0; i < count; i++) {
        const len = 7 + ((Math.random() * 11) | 0);
        const chars = [];
        const hasToken = Math.random() < 0.14;
        const tok = tokens[(Math.random() * tokens.length) | 0];
        for (let k = 0; k < len; k++) {
          chars.push(
            hasToken && k === 0
              ? tok
              : rainChars[(Math.random() * rainChars.length) | 0]
          );
        }
        this.rainDrops.push({
          x: Math.random() * this.width,
          y: (Math.random() * 1.1 - 0.85) * this.height,
          vy: 240 + Math.random() * 260,
          len,
          chars,
          size: 11 + ((Math.random() * 3) | 0)
        });
      }
      if (this.reducedMotion) {
        this.draw(0);
      }
    }

    bindEvents() {
      this._onResize = () => {
        this.resize();
        if (this.reducedMotion) this.draw(0);
      };
      this._onPointerMove = (e) => {
        this.pointerX = e.clientX;
        this.pointerY = e.clientY;
      };
      this._onPointerLeave = () => {
        this.pointerX = -9999;
        this.pointerY = -9999;
      };
      window.addEventListener('resize', this._onResize);
      window.addEventListener('pointermove', this._onPointerMove, { passive: true });
      window.addEventListener('pointerleave', this._onPointerLeave);
    }

    start() {
      if (!this.ctx || this.running) return;
      if (this.reducedMotion) {
        this.fadeInElapsed = 1.2;
        this.draw(0);
        return;
      }
      this.running = true;
      this.lastTime = performance.now();
      const loop = (now) => {
        if (!this.running) return;
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        this.update(dt);
        this.draw(now / 1000);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    update(dt) {
      this.fadeInElapsed = Math.min(1.2, this.fadeInElapsed + dt);
      this.passwordTimer += dt;
      if (this.passwordTimer >= this.nextPasswordDelay) {
        this.passwordTimer = 0;
        this.nextPasswordDelay = this.randomPasswordDelay();
        this.spawnPasswordFlyer();
      }
      if (this.passwordFlyer) {
        this.passwordFlyer.x += this.passwordFlyer.vx * dt;
        this.passwordFlyer.y += this.passwordFlyer.vy * dt;
        if (
          this.passwordFlyer.y < -40 ||
          this.passwordFlyer.x < -80 ||
          this.passwordFlyer.x > this.width + 80
        ) {
          this.passwordFlyer = null;
        }
      }
      if (this.rainRemaining > 0) {
        this.rainRemaining = Math.max(0, this.rainRemaining - dt);
        const rainChars = '01|:.\\/+#*';
        for (let i = 0; i < this.rainDrops.length; i++) {
          const d = this.rainDrops[i];
          d.y += d.vy * dt;
          if (Math.random() < 0.18) {
            const k = 1 + ((Math.random() * Math.max(1, d.len - 1)) | 0);
            if (k < d.chars.length) {
              d.chars[k] = rainChars[(Math.random() * rainChars.length) | 0];
            }
          }
          if (d.y - d.len * 14 > this.height + 20) {
            d.y = -Math.random() * 120;
            d.x = Math.random() * this.width;
          }
        }
        if (this.rainRemaining === 0) {
          this.rainDrops = [];
        }
      }
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Gentle pointer repulsion
        const dx = p.x - this.pointerX;
        const dy = p.y - this.pointerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 110) {
          const push = ((110 - dist) / 110) * 26 * dt;
          p.x += (dx / dist) * push;
          p.y += (dy / dist) * push;
        }

        if (p.y < -20) {
          p.y = this.height + 16;
          p.x = Math.random() * this.width;
        }
        if (p.x < -20) p.x = this.width + 16;
        else if (p.x > this.width + 20) p.x = -16;
      }

      this.snowTime += dt;
      for (let i = 0; i < this.snowflakes.length; i += 1) {
        const s = this.snowflakes[i];
        s.y += s.vy * dt;
        s.x += (s.vx + Math.sin(this.snowTime * s.swaySpeed + s.swayPhase) * s.swayAmp) * dt;
        if (s.y > this.height + 16) {
          s.y = -12;
          s.x = Math.random() * this.width;
        }
        if (s.x < -16) s.x = this.width + 12;
        else if (s.x > this.width + 16) s.x = -12;
      }

      if (this.newYearMode && !this.reducedMotion) {
        this.fireworkCooldown -= dt;
        if (this.fireworkCooldown <= 0) {
          this.launchFirework();
          this.fireworkCooldown = (this.width < 640 ? 3.8 : 2.6) + Math.random() * 2.8;
        }
      }

      for (let i = this.fireworkRockets.length - 1; i >= 0; i -= 1) {
        const r = this.fireworkRockets[i];
        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 110 * dt;
        if (r.y <= r.targetY || r.vy >= -35) {
          this.explodeFirework(r.x, r.y);
          this.fireworkRockets.splice(i, 1);
        }
      }

      for (let i = this.fireworkSparks.length - 1; i >= 0; i -= 1) {
        const sp = this.fireworkSparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.26, dt);
        sp.vy = sp.vy * Math.pow(0.3, dt) + 34 * dt;
        sp.life -= dt;
        if (sp.life <= 0) {
          this.fireworkSparks.splice(i, 1);
        }
      }
    }

    setNewYearMode(enabled) {
      const next = Boolean(enabled);
      if (this.newYearMode === next) return;
      this.newYearMode = next;
      if (next) {
        this.fireworkCooldown = 0.7;
      } else {
        this.fireworkRockets = [];
      }
    }

    launchFirework(xNorm = null, targetYNorm = null) {
      if (!this.width || !this.height || this.reducedMotion) return;
      const x = xNorm !== null
        ? this.width * xNorm
        : this.width * (0.14 + Math.random() * 0.72);
      const targetY = targetYNorm !== null
        ? this.height * targetYNorm
        : this.height * (0.14 + Math.random() * 0.34);
      const startY = this.height + 12;
      const travel = Math.max(120, startY - targetY);
      const speed = Math.sqrt(2 * 110 * travel) + 35 + Math.random() * 45;
      this.fireworkRockets.push({
        x,
        y: startY,
        vx: (Math.random() - 0.5) * 26,
        vy: -speed,
        targetY,
        size: 11 + Math.random() * 3
      });
    }

    explodeFirework(x, y) {
      const glyphs = ['*', '+', '.', ':', '·'];
      const count = this.width < 640 ? 14 : 20;
      const baseSpeed = this.width < 640 ? 75 : 105;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = baseSpeed * (0.45 + Math.random() * 0.65);
        const maxLife = 1.15 + Math.random() * 0.75;
        this.fireworkSparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: maxLife,
          maxLife,
          glyph: glyphs[i % glyphs.length],
          size: 10 + Math.random() * 5,
          baseAlpha: 0.38 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    triggerNewYearBurst() {
      if (this.reducedMotion) return;
      this.launchFirework(0.26, 0.26);
      this.launchFirework(0.74, 0.22);
      setTimeout(() => {
        if (this.newYearMode) {
          this.launchFirework(0.5, 0.18);
        }
      }, 360);
    }

    draw(timeSec) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      const fade = Math.min(1, this.fadeInElapsed / 1.2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const twinkle = this.reducedMotion
          ? 1
          : 0.65 + 0.35 * Math.sin(timeSec * p.twinkleSpeed + p.phase);
        const alpha = p.baseAlpha * twinkle * fade;
        ctx.font = `${p.size}px 'JetBrains Mono', Consolas, monospace`;
        ctx.fillStyle = `rgba(232, 232, 232, ${alpha.toFixed(3)})`;
        ctx.fillText(p.glyph, p.x, p.y);
      }

      for (let i = 0; i < this.snowflakes.length; i += 1) {
        const s = this.snowflakes[i];
        const shimmer = 0.8 + Math.sin(timeSec * 2.1 + s.swayPhase) * 0.2;
        const alpha = s.baseAlpha * shimmer * fade;
        ctx.font = `${s.size}px 'JetBrains Mono', Consolas, monospace`;
        ctx.fillStyle = `rgba(242, 242, 242, ${alpha.toFixed(3)})`;
        ctx.fillText('*', s.x, s.y);
      }

      for (let i = 0; i < this.fireworkRockets.length; i += 1) {
        const r = this.fireworkRockets[i];
        ctx.font = `${r.size}px 'JetBrains Mono', Consolas, monospace`;
        ctx.fillStyle = `rgba(232, 232, 232, ${(0.18 * fade).toFixed(3)})`;
        ctx.fillText('.', r.x - r.vx * 0.06, r.y + 16);
        ctx.fillStyle = `rgba(232, 232, 232, ${(0.32 * fade).toFixed(3)})`;
        ctx.fillText(':', r.x - r.vx * 0.03, r.y + 8);
        ctx.fillStyle = `rgba(245, 245, 245, ${(0.52 * fade).toFixed(3)})`;
        ctx.fillText('*', r.x, r.y);
      }

      for (let i = 0; i < this.fireworkSparks.length; i += 1) {
        const sp = this.fireworkSparks[i];
        const ratio = Math.max(0, sp.life / sp.maxLife);
        const twinkle = 0.78 + 0.22 * Math.sin(timeSec * 9 + sp.phase);
        const alpha = sp.baseAlpha * Math.pow(ratio, 1.25) * twinkle * fade;
        if (alpha <= 0.01) continue;
        ctx.font = `${sp.size}px 'JetBrains Mono', Consolas, monospace`;
        ctx.fillStyle = `rgba(242, 242, 242, ${alpha.toFixed(3)})`;
        ctx.fillText(sp.glyph, sp.x, sp.y);
      }

      if (this.passwordFlyer) {
        const f = this.passwordFlyer;
        const alpha = f.alpha * fade;
        ctx.font = `${f.size}px 'JetBrains Mono', Consolas, monospace`;
        // Faint motion trail
        ctx.fillStyle = `rgba(232, 232, 232, ${(alpha * 0.25).toFixed(3)})`;
        ctx.fillText(f.text, f.x - f.vx * 0.045, f.y - f.vy * 0.045);
        // Main fast-flying password glyph
        ctx.fillStyle = `rgba(232, 232, 232, ${alpha.toFixed(3)})`;
        ctx.fillText(f.text, f.x, f.y);
      }

      if (this.rainRemaining > 0 && this.rainDrops.length) {
        const rainFade = Math.min(1, this.rainRemaining / 0.8);
        for (let i = 0; i < this.rainDrops.length; i++) {
          const d = this.rainDrops[i];
          ctx.font = `${d.size}px 'JetBrains Mono', Consolas, monospace`;
          for (let k = 0; k < d.len; k++) {
            const cy = d.y - k * (d.size + 2);
            if (cy < -20 || cy > this.height + 20) continue;
            const headAlpha = k === 0 ? 0.34 : Math.max(0.04, 0.24 * (1 - k / d.len));
            ctx.fillStyle = `rgba(232, 232, 232, ${(headAlpha * rainFade * fade).toFixed(3)})`;
            ctx.fillText(d.chars[k], d.x, cy);
          }
        }
      }
    }
  }

  class AsciiPhysicsCube {
    constructor(el, options = {}) {
      this.el = el;
      this.onBounce = options.onBounce || null;
      this.onHitCheck = options.onHitCheck || null;
      this.cols = 22;
      this.rows = 11;
      this.shape = createCube();
      this.charBuf = new Array(this.cols * this.rows);
      this.zBuf = new Float32Array(this.cols * this.rows);
      this.lightDir = normalize([0.45, 0.65, 0.85]);

      this.active = false;
      this.dragging = false;
      this.rafId = 0;
      this.lastTime = 0;

      this.x = 120;
      this.y = 40;
      this.vx = 0;
      this.vy = 0;
      this.dragVx = 0;
      this.dragVy = 0;
      this.spinX = 0.8;
      this.spinY = 1.2;
      this.q = quatNormalize(
        quatMul(
          quatFromAxisAngle([1, 0, 0], 0.45),
          quatFromAxisAngle([0, 1, 0], 0.65)
        )
      );

      this.grabOffsetX = 0;
      this.grabOffsetY = 0;
      this.samples = [];

      if (this.el) {
        this.bindEvents();
      }
    }

    isActive() {
      return this.active;
    }

    toggle() {
      if (this.active) {
        this.despawn();
        return false;
      }
      this.spawn();
      return true;
    }

    spawn() {
      if (!this.el || this.active) return;
      this.active = true;
      this.dragging = false;
      this.samples = [];
      this.el.hidden = false;
      this.renderMesh();

      const w = this.el.offsetWidth || 148;
      const winW = window.innerWidth || 1280;
      this.x = Math.max(12, Math.min(winW - w - 12, (winW - w) * 0.52));
      this.y = 24;
      this.vx = (Math.random() - 0.5) * 320;
      this.vy = 60;
      this.dragVx = 0;
      this.dragVy = 0;
      this.spinX = (Math.random() - 0.5) * 3;
      this.spinY = (Math.random() - 0.5) * 3;
      this.applyTransform();

      this.lastTime = performance.now();
      const loop = (now) => {
        if (!this.active) return;
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        this.step(dt);
        this.renderMesh();
        this.applyTransform();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    despawn() {
      if (!this.el || !this.active) return;
      this.active = false;
      this.dragging = false;
      this.dragVx = 0;
      this.dragVy = 0;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.el.hidden = true;
      this.el.textContent = '';
    }

    getHitBox() {
      const w = this.el ? this.el.offsetWidth || 148 : 148;
      const h = this.el ? this.el.offsetHeight || 132 : 132;
      return {
        left: this.x + 16,
        right: this.x + w - 16,
        top: this.y + 12,
        bottom: this.y + h - 12,
        cx: this.x + w * 0.5,
        cy: this.y + h * 0.5,
        w: w - 32,
        h: h - 24
      };
    }

    bindEvents() {
      this._onPointerDown = (e) => {
        if (!this.active) return;
        e.preventDefault();
        this.dragging = true;
        this.vx = 0;
        this.vy = 0;
        this.dragVx = 0;
        this.dragVy = 0;
        this.grabOffsetX = e.clientX - this.x;
        this.grabOffsetY = e.clientY - this.y;
        this.samples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
        if (this.el.setPointerCapture) {
          try {
            this.el.setPointerCapture(e.pointerId);
          } catch (_) {
            // ignore
          }
        }
      };

      this._onPointerMove = (e) => {
        if (!this.active || !this.dragging) return;
        const nextX = e.clientX - this.grabOffsetX;
        const nextY = e.clientY - this.grabOffsetY;
        const dx = nextX - this.x;
        const dy = nextY - this.y;
        this.x = nextX;
        this.y = nextY;
        this.dragVx = this.dragVx * 0.5 + dx * 45;
        this.dragVy = this.dragVy * 0.5 + dy * 45;

        // Spin gently while dragging
        const dPitch = quatFromAxisAngle([1, 0, 0], dy * 0.025);
        const dYaw = quatFromAxisAngle([0, 1, 0], dx * 0.025);
        this.q = quatNormalize(quatMul(quatMul(dPitch, dYaw), this.q));

        const now = performance.now();
        this.samples.push({ x: e.clientX, y: e.clientY, t: now });
        while (this.samples.length > 2 && now - this.samples[0].t > 85) {
          this.samples.shift();
        }
        this.applyTransform();
        this.checkHit(Math.hypot(dx, dy) * 30);
      };

      this._onPointerUp = () => {
        if (!this.dragging) return;
        this.dragging = false;
        this.dragVx = 0;
        this.dragVy = 0;
        if (this.samples.length >= 2) {
          const first = this.samples[0];
          const last = this.samples[this.samples.length - 1];
          const dtSec = Math.max(0.012, (last.t - first.t) / 1000);
          const clampVel = (v) => Math.max(-2200, Math.min(2200, v));
          this.vx = clampVel((last.x - first.x) / dtSec);
          this.vy = clampVel((last.y - first.y) / dtSec);
          this.spinY = Math.max(-8, Math.min(8, this.vx * 0.008));
          this.spinX = Math.max(-8, Math.min(8, this.vy * 0.008));
        }
        this.samples = [];
      };

      this.el.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('pointercancel', this._onPointerUp);
    }

    step(dt) {
      if (this.dragging) {
        this.dragVx *= Math.exp(-10 * dt);
        this.dragVy *= Math.exp(-10 * dt);
        return;
      }

      const gravity = 1450;
      const restitution = 0.72;
      const w = this.el.offsetWidth || 148;
      const h = this.el.offsetHeight || 132;
      const maxX = Math.max(0, (window.innerWidth || 1280) - w);
      const maxY = Math.max(0, (window.innerHeight || 800) - h);

      this.vy += gravity * dt;
      this.vx *= Math.exp(-0.22 * dt);
      this.vy *= Math.exp(-0.12 * dt);

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      let impact = 0;

      if (this.x < 0) {
        this.x = 0;
        impact = Math.max(impact, Math.abs(this.vx));
        this.vx = Math.abs(this.vx) * restitution;
        this.spinY = -this.spinY * 0.85;
      } else if (this.x > maxX) {
        this.x = maxX;
        impact = Math.max(impact, Math.abs(this.vx));
        this.vx = -Math.abs(this.vx) * restitution;
        this.spinY = -this.spinY * 0.85;
      }

      if (this.y < 0) {
        this.y = 0;
        impact = Math.max(impact, Math.abs(this.vy));
        this.vy = Math.abs(this.vy) * restitution;
        this.spinX = -this.spinX * 0.85;
      } else if (this.y > maxY) {
        this.y = maxY;
        impact = Math.max(impact, Math.abs(this.vy));
        this.vy = -Math.abs(this.vy) * restitution;
        if (Math.abs(this.vy) < 42) {
          this.vy = 0;
        }
        // Floor friction & rolling spin
        this.vx *= 0.88;
        if (Math.abs(this.vx) < 8) this.vx = 0;
        this.spinY = this.vx * 0.012;
        this.spinX *= 0.75;
      }

      if (impact > 160 && this.onBounce) {
        this.onBounce(impact);
      }

      if (this.checkHit(Math.hypot(this.vx, this.vy))) {
        this.vy = -Math.max(240, Math.abs(this.vy) * 0.65);
        this.vx = -Math.max(120, Math.abs(this.vx) * 0.6);
      }

      const dPitch = quatFromAxisAngle([1, 0, 0], this.spinX * dt);
      const dYaw = quatFromAxisAngle([0, 1, 0], this.spinY * dt);
      this.q = quatNormalize(quatMul(quatMul(dPitch, dYaw), this.q));
      this.spinX *= Math.exp(-0.6 * dt);
      this.spinY *= Math.exp(-0.4 * dt);
    }

    checkHit(speed) {
      if (!this.onHitCheck || !this.active) return false;
      const w = this.el.offsetWidth || 148;
      const h = this.el.offsetHeight || 132;
      const insetX = 16;
      const insetY = 12;
      const box = {
        left: this.x + insetX,
        right: this.x + w - insetX,
        top: this.y + insetY,
        bottom: this.y + h - insetY
      };
      return Boolean(this.onHitCheck(box, speed));
    }

    applyTransform() {
      this.el.style.transform = `translate3d(${Math.round(this.x)}px, ${Math.round(this.y)}px, 0)`;
    }

    renderMesh() {
      const cols = this.cols;
      const rows = this.rows;
      this.charBuf.fill(' ');
      this.zBuf.fill(-Infinity);

      const camZ = 4.6;
      const fov = 21;
      const charAspect = 0.56;
      const halfW = cols * 0.5;
      const halfH = rows * 0.5;

      const worldVerts = this.shape.vertices.map((v) => rotateByQuat(v, this.q));
      const projVerts = worldVerts.map(([x, y, z]) => {
        const invZ = 1 / (camZ - z);
        return [
          halfW + x * invZ * fov,
          halfH - y * invZ * fov * charAspect,
          z
        ];
      });

      for (const [i0, i1, i2] of this.shape.faces) {
        const w0 = worldVerts[i0];
        const w1 = worldVerts[i1];
        const w2 = worldVerts[i2];
        const normal = normalize(cross(sub(w1, w0), sub(w2, w0)));
        const centroid = scale(add(add(w0, w1), w2), 1 / 3);
        const viewVec = sub([0, 0, camZ], centroid);
        if (dot(normal, viewVec) <= 0) continue;

        const lum = 0.16 + 0.84 * Math.max(0, dot(normal, this.lightDir));
        const shadeIdx = Math.min(
          SHADE_RAMP.length - 1,
          Math.max(0, Math.floor(lum * (SHADE_RAMP.length - 1)))
        );
        const glyph = SHADE_RAMP[shadeIdx];

        const [x0, y0, z0] = projVerts[i0];
        const [x1, y1, z1] = projVerts[i1];
        const [x2, y2, z2] = projVerts[i2];
        const area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
        if (Math.abs(area) < 0.001) continue;
        const invArea = 1 / area;

        const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
        const maxX = Math.min(cols - 1, Math.ceil(Math.max(x0, x1, x2)));
        const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
        const maxY = Math.min(rows - 1, Math.ceil(Math.max(y0, y1, y2)));

        for (let py = minY; py <= maxY; py++) {
          const cy = py + 0.5;
          for (let px = minX; px <= maxX; px++) {
            const cx = px + 0.5;
            const wA = ((x1 - cx) * (y2 - cy) - (y1 - cy) * (x2 - cx)) * invArea;
            const wB = ((x2 - cx) * (y0 - cy) - (y2 - cy) * (x0 - cx)) * invArea;
            const wC = 1 - wA - wB;
            if (wA >= -0.002 && wB >= -0.002 && wC >= -0.002) {
              const z = wA * z0 + wB * z1 + wC * z2;
              const idx = py * cols + px;
              if (z > this.zBuf[idx]) {
                this.zBuf[idx] = z;
                this.charBuf[idx] = glyph;
              }
            }
          }
        }
      }

      for (const [u, v] of this.shape.edges) {
        const [x0, y0, z0] = projVerts[u];
        const [x1, y1, z1] = projVerts[v];
        const dx = x1 - x0;
        const dy = y1 - y0;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.4));
        const glyph = edgeGlyph(dx, dy);

        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const px = Math.round(x0 + dx * t);
          const py = Math.round(y0 + dy * t);
          if (px < 0 || px >= cols || py < 0 || py >= rows) continue;
          const z = z0 + (z1 - z0) * t;
          const idx = py * cols + px;
          if (z + 0.04 >= this.zBuf[idx]) {
            this.zBuf[idx] = Math.max(this.zBuf[idx], z);
            this.charBuf[idx] = glyph;
          }
        }
      }

      for (let i = 0; i < projVerts.length; i++) {
        const [vx, vy, vz] = projVerts[i];
        const px = Math.round(vx);
        const py = Math.round(vy);
        if (px < 0 || px >= cols || py < 0 || py >= rows) continue;
        const idx = py * cols + px;
        if (vz + 0.07 >= this.zBuf[idx]) {
          this.charBuf[idx] = '+';
        }
      }

      const lines = new Array(rows);
      for (let r = 0; r < rows; r++) {
        const start = r * cols;
        lines[r] = this.charBuf.slice(start, start + cols).join('');
      }
      this.el.textContent = lines.join('\n');
    }
  }

  class AsciiStickman {
    constructor(el, options = {}) {
      this.el = el;
      this.onBounce = typeof options.onBounce === 'function' ? options.onBounce : null;
      this.onGrabInteract = typeof options.onGrabInteract === 'function' ? options.onGrabInteract : null;
      this.onGrabEnd = typeof options.onGrabEnd === 'function' ? options.onGrabEnd : null;
      this.onStep = typeof options.onStep === 'function' ? options.onStep : null;
      this.onDropSword = typeof options.onDropSword === 'function' ? options.onDropSword : null;
      this.onLineDisappearTick =
        typeof options.onLineDisappearTick === 'function' ? options.onLineDisappearTick : null;

      this.poses = {
        IDLE_STAND: '  o  \n /|\\ \n / \\ ',
        IDLE_CURIOUS: ' ?o  \n /|\\ \n / \\ ',
        IDLE_SURPRISED_R: '  o? \n /|\\ \n / \\ ',
        IDLE_SIT: ' _o_ \n  |  \n _X_ ',
        GRABBED: '\\_o_/\n  |  \n / \\ ',
        JUMP_PREP: '  o  \n /|\\ \n < > ',
        JUMP: ' \\o/ \n  |  \n / \\ ',
        THROWN_R: '   o \n /// \n //  ',
        THROWN_L: ' o   \n \\\\\\ \n  \\\\ ',
        FALL: '--o--\n  /  \n 77  ',
        KICK_R: '  o__\n /|  \n />  ',
        KICK_L: '__o  \n  |\\ \n  <\\ ',
        WALK_R: [
          '  o  \n /|\\ \n / > ',
          '  o  \n /|  \n  |\\ ',
          '  o  \n /|\\ \n / \\ ',
          '  o  \n  |\\ \n /|  '
        ],
        WALK_L: [
          '  o  \n /|\\ \n < \\ ',
          '  o  \n  |\\ \n /|  ',
          '  o  \n /|\\ \n / \\ ',
          '  o  \n /|  \n  |\\ '
        ]
      };

      this.active = false;
      this.dragging = false;
      this.grounded = false;
      this.holdingSword = false;
      this.dying = false;
      this.dieStep = 0;
      this.dieTimer = 0;
      this.cursorX = -9999;
      this.cursorY = -9999;
      this.swordTargetX = 0;
      this.x = 0;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;
      this.dragVx = 0;
      this.facing = 1;
      this.aiState = 'idle';
      this.aiTimer = 1.0;
      this.walkSpeed = 72;
      this.hopCooldown = 1.5;
      this.pendingJump = null;
      this.animTime = 0;
      this.interactCheckTimer = 0.08;
      this.interactPoseTimer = 0;
      this.interactFrame = 0;
      this.lastPose = '';

      this.grabOffsetX = 0;
      this.grabOffsetY = 0;
      this.samples = [];
      this.rafId = 0;
      this.lastTime = 0;

      if (this.el) {
        this.bindEvents();
      }
    }

    toggle() {
      if (this.active) {
        this.despawn();
        return false;
      }
      this.spawn();
      return true;
    }

    spawn() {
      if (!this.el || this.active) return;
      this.active = true;
      this.dragging = false;
      this.grounded = false;
      this.holdingSword = false;
      this.dying = false;
      this.dieStep = 0;
      this.dieTimer = 0;
      this.samples = [];
      this.aiState = 'idle';
      this.aiTimer = 0.9;
      this.pendingJump = null;
      this.animTime = 0;
      this.interactCheckTimer = 0.08;
      this.interactPoseTimer = 0;
      this.lastPose = '';
      this.el.style.clipPath = '';
      this.el.classList.remove('is-grabbed');
      this.el.textContent = this.poses.FALL;
      this.lastPose = this.poses.FALL;
      this.el.hidden = false;

      const w = this.el.offsetWidth || 64;
      const winW = window.innerWidth || 1280;
      this.x = Math.max(16, Math.min(winW - w - 16, (winW - w) * 0.45));
      this.y = 28;
      this.vx = (Math.random() - 0.5) * 140;
      this.vy = 40;
      this.facing = this.vx >= 0 ? 1 : -1;
      this.applyTransform();

      this.lastTime = performance.now();
      const loop = (now) => {
        if (!this.active) return;
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        this.step(dt);
        this.updateSprite(dt);
        this.applyTransform();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    despawn() {
      if (!this.el || !this.active) return;
      if (this.holdingSword) {
        this.dropSword(true);
      }
      this.active = false;
      this.dragging = false;
      this.dying = false;
      this.dieStep = 0;
      this.pendingJump = null;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.el.style.clipPath = '';
      this.el.classList.remove('is-grabbed');
      this.el.hidden = true;
      this.el.textContent = '';
      this.lastPose = '';
      if (this.onGrabEnd) {
        this.onGrabEnd();
      }
    }

    getBox() {
      const w = this.el ? this.el.offsetWidth || 64 : 64;
      const h = this.el ? this.el.offsetHeight || 62 : 62;
      return {
        left: this.x,
        right: this.x + w,
        top: this.y,
        bottom: this.y + h,
        cx: this.x + w * 0.5,
        cy: this.y + h * 0.5,
        w,
        h
      };
    }

    noticeSword(swordX) {
      if (!this.active || this.dragging || this.dying || this.holdingSword) return;
      if (this.aiState !== 'sword_surprise' && this.aiState !== 'sword_chase') {
        this.aiState = 'sword_surprise';
        this.aiTimer = 0.65;
        this.vx = 0;
        this.pendingJump = null;
        this.swordTargetX = swordX;
        this.facing = swordX >= this.x + 32 ? 1 : -1;
      } else {
        this.swordTargetX = swordX;
      }
    }

    cancelSwordChase() {
      if (this.aiState === 'sword_surprise' || this.aiState === 'sword_chase') {
        this.aiState = 'idle';
        this.aiTimer = 0.7;
      }
    }

    pickUpSword() {
      this.holdingSword = true;
      this.aiState = 'flee_cursor';
      this.pendingJump = null;
      this.dragging = false;
      this.el.classList.remove('is-grabbed');
    }

    triggerInteractPose(dir, duration = 0.14) {
      this.interactPoseTimer = Math.max(this.interactPoseTimer, duration);
      if (dir) {
        this.facing = dir;
      }
    }

    dropSword(notify = false) {
      if (!this.holdingSword) return;
      this.holdingSword = false;
      if (this.aiState === 'flee_cursor') {
        this.aiState = 'idle';
        this.aiTimer = 0.8;
      }
      if (notify && this.onDropSword) {
        this.onDropSword();
      }
    }

    startLineDisappear() {
      if (!this.active || this.dying) return false;
      this.dying = true;
      this.dragging = false;
      this.vx = 0;
      this.vy = 0;
      this.pendingJump = null;
      this.dieStep = 0;
      this.dieTimer = 0.06;
      this.el.classList.remove('is-grabbed');
      if (this.holdingSword) {
        this.dropSword(true);
      }
      return true;
    }

    knockBack(vx, vy) {
      this.vx = vx;
      this.vy = vy;
      this.grounded = false;
      this.pendingJump = null;
      if (!this.holdingSword) {
        this.aiState = 'recover';
        this.aiTimer = 0.42;
      }
      this.facing = vx >= 0 ? 1 : -1;
    }

    bindEvents() {
      this._onPointerDown = (e) => {
        if (!this.active || this.dying) return;
        e.preventDefault();
        if (this.holdingSword) {
          this.dropSword(true);
        }
        this.dragging = true;
        this.grounded = false;
        this.pendingJump = null;
        this.vx = 0;
        this.vy = 0;
        this.dragVx = 0;
        this.interactCheckTimer = 0.08;
        this.interactPoseTimer = 0;
        this.el.classList.add('is-grabbed');
        this.grabOffsetX = e.clientX - this.x;
        this.grabOffsetY = e.clientY - this.y;
        this.samples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
        if (this.el.setPointerCapture) {
          try {
            this.el.setPointerCapture(e.pointerId);
          } catch (_) {
            // ignore
          }
        }
      };

      this._onPointerMove = (e) => {
        this.cursorX = e.clientX;
        this.cursorY = e.clientY;
        if (!this.active || !this.dragging) return;
        const prevX = this.x;
        this.x = e.clientX - this.grabOffsetX;
        this.y = e.clientY - this.grabOffsetY;
        const dx = this.x - prevX;
        this.dragVx = this.dragVx * 0.55 + dx * 28;

        const now = performance.now();
        this.samples.push({ x: e.clientX, y: e.clientY, t: now });
        while (this.samples.length > 2 && now - this.samples[0].t > 85) {
          this.samples.shift();
        }
        this.applyTransform();
      };

      this._onPointerUp = () => {
        if (!this.dragging) return;
        this.dragging = false;
        this.el.classList.remove('is-grabbed');
        if (this.samples.length >= 2) {
          const first = this.samples[0];
          const last = this.samples[this.samples.length - 1];
          const dtSec = Math.max(0.012, (last.t - first.t) / 1000);
          const clampVel = (v) => Math.max(-1450, Math.min(1450, v));
          this.vx = clampVel((last.x - first.x) / dtSec);
          this.vy = clampVel((last.y - first.y) / dtSec);
          if (Math.abs(this.vx) > 20) {
            this.facing = this.vx >= 0 ? 1 : -1;
          }
        }
        this.samples = [];
        this.grounded = false;
        if (this.onGrabEnd) {
          this.onGrabEnd();
        }
      };

      this.el.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('pointercancel', this._onPointerUp);
    }

    startJumpPrep(maxX) {
      if (this.x < 36) this.facing = 1;
      else if (this.x > maxX - 36) this.facing = -1;
      else if (this.aiState !== 'walk') this.facing = Math.random() < 0.5 ? 1 : -1;
      this.aiState = 'jump_prep';
      this.aiTimer = 0.24;
      this.vx = 0;
      this.pendingJump = {
        vx: this.facing * (45 + Math.random() * 55),
        vy: -(230 + Math.random() * 120)
      };
    }

    pickNextAction(maxX) {
      const r = Math.random();
      if (r < 0.50) {
        this.aiState = 'walk';
        if (this.x < 36) this.facing = 1;
        else if (this.x > maxX - 36) this.facing = -1;
        else this.facing = Math.random() < 0.5 ? 1 : -1;
        this.walkSpeed = 58 + Math.random() * 40;
        this.aiTimer = 1.4 + Math.random() * 2.0;
      } else if (r < 0.75) {
        this.aiState = 'idle';
        this.aiTimer = 0.9 + Math.random() * 1.3;
      } else if (r < 0.87) {
        this.aiState = 'sit';
        this.aiTimer = 1.5 + Math.random() * 1.5;
      } else {
        this.startJumpPrep(maxX);
      }
    }

    step(dt) {
      if (this.dying) {
        this.dieTimer -= dt;
        if (this.dieTimer <= 0) {
          this.dieTimer = 0.065;
          this.dieStep += 1;
          this.el.style.clipPath = `inset(${(this.dieStep / 6) * 100}% 0 0 0)`;
          if (this.onLineDisappearTick) {
            this.onLineDisappearTick();
          }
          if (this.dieStep >= 6) {
            this.despawn();
          }
        }
        return;
      }

      const w = this.el.offsetWidth || 64;
      const h = this.el.offsetHeight || 62;
      const maxX = Math.max(0, (window.innerWidth || 1280) - w);
      const maxY = Math.max(0, (window.innerHeight || 800) - h);

      if (this.dragging) {
        this.dragVx *= Math.exp(-8 * dt);
        this.interactPoseTimer = Math.max(0, this.interactPoseTimer - dt);
        this.interactCheckTimer -= dt;
        if (this.interactCheckTimer <= 0 && this.onGrabInteract) {
          const box = {
            left: this.x,
            right: this.x + w,
            top: this.y,
            bottom: this.y + h,
            cx: this.x + w * 0.5,
            cy: this.y + h * 0.5,
            w,
            h
          };
          const res = this.onGrabInteract(box);
          if (res) {
            this.interactPoseTimer = res.type === 'click' ? 0.24 : 0.11;
            this.interactFrame += 1;
            if (res.dir) this.facing = res.dir;
            this.interactCheckTimer = res.cooldown || 0.22;
          } else {
            this.interactCheckTimer = 0.09;
          }
        }
        if (this.onStep) this.onStep(dt);
        return;
      }

      const gravity = 1350;
      const wallRestitution = 0.25;
      const floorRestitution = 0.16;
      const ceilRestitution = 0.20;
      this.interactPoseTimer = Math.max(0, this.interactPoseTimer - dt);

      if (!this.grounded) {
        this.vy += gravity * dt;
        this.vx *= Math.exp(-0.28 * dt);
        this.vy *= Math.exp(-0.10 * dt);
      } else {
        this.aiTimer -= dt;
        this.hopCooldown = Math.max(0, this.hopCooldown - dt);

        if (this.holdingSword) {
          const cx = this.x + w * 0.5;
          const cy = this.y + h * 0.5;
          const dx = cx - this.cursorX;
          const dist = Math.hypot(dx, cy - this.cursorY);
          if (dist < 360) {
            const dir = dx >= 0 ? 1 : -1;
            if ((this.x < 28 && dir < 0) || (this.x > maxX - 28 && dir > 0)) {
              this.facing = -dir;
              this.vx = -dir * 220;
              this.vy = -270;
              this.grounded = false;
            } else {
              this.facing = dir;
              const targetVx = dir * 235;
              this.vx += (targetVx - this.vx) * Math.min(1, 14 * dt);
            }
          } else {
            if (this.x <= 8) this.facing = 1;
            else if (this.x >= maxX - 8) this.facing = -1;
            const targetVx = this.facing * 95;
            this.vx += (targetVx - this.vx) * Math.min(1, 8 * dt);
          }
        } else if (this.aiState === 'sword_surprise') {
          this.vx = 0;
          this.facing = this.swordTargetX >= this.x + w * 0.5 ? 1 : -1;
          if (this.aiTimer <= 0) {
            this.aiState = 'sword_chase';
          }
        } else if (this.aiState === 'sword_chase') {
          const cx = this.x + w * 0.5;
          this.facing = this.swordTargetX >= cx ? 1 : -1;
          const targetVx = this.facing * 180;
          this.vx += (targetVx - this.vx) * Math.min(1, 12 * dt);
        } else if (this.aiState === 'jump_prep') {
          this.vx = 0;
          if (this.aiTimer <= 0) {
            const jmp = this.pendingJump || {
              vx: this.facing * (45 + Math.random() * 55),
              vy: -(230 + Math.random() * 120)
            };
            this.pendingJump = null;
            this.vx = jmp.vx;
            this.vy = jmp.vy;
            this.grounded = false;
            this.aiState = 'walk';
            this.walkSpeed = 62 + Math.random() * 34;
            this.aiTimer = 1.2 + Math.random() * 1.4;
          }
        } else if (this.aiState === 'recover') {
          this.vx *= Math.exp(-8.5 * dt);
          if (Math.abs(this.vx) < 12) this.vx = 0;
          if (this.aiTimer <= 0) {
            this.pickNextAction(maxX);
          }
        } else if (this.aiState === 'walk') {
          const targetVx = this.facing * this.walkSpeed;
          this.vx += (targetVx - this.vx) * Math.min(1, 10 * dt);
          if (this.hopCooldown <= 0 && Math.random() < 0.18 * dt) {
            this.hopCooldown = 1.8 + Math.random() * 2.2;
            this.startJumpPrep(maxX);
          } else if (this.aiTimer <= 0) {
            this.pickNextAction(maxX);
          }
        } else {
          this.vx *= Math.exp(-8.5 * dt);
          if (Math.abs(this.vx) < 12) this.vx = 0;
          if (this.aiTimer <= 0) {
            this.pickNextAction(maxX);
          }
        }
      }

      this.x += this.vx * dt;
      this.y += this.vy * dt;

      let impact = 0;

      if (this.x < 0) {
        this.x = 0;
        impact = Math.max(impact, Math.abs(this.vx));
        if (this.grounded && this.aiState === 'walk') {
          this.facing = 1;
          this.vx = this.walkSpeed;
        } else {
          this.vx = Math.abs(this.vx) * wallRestitution;
          this.facing = 1;
        }
      } else if (this.x > maxX) {
        this.x = maxX;
        impact = Math.max(impact, Math.abs(this.vx));
        if (this.grounded && this.aiState === 'walk') {
          this.facing = -1;
          this.vx = -this.walkSpeed;
        } else {
          this.vx = -Math.abs(this.vx) * wallRestitution;
          this.facing = -1;
        }
      }

      if (this.y < 0) {
        this.y = 0;
        impact = Math.max(impact, Math.abs(this.vy));
        this.vy = Math.abs(this.vy) * ceilRestitution;
        this.grounded = false;
      } else if (this.y >= maxY) {
        const hitSpeed = Math.abs(this.vy);
        this.y = maxY;
        if (!this.grounded) {
          impact = Math.max(impact, hitSpeed);
          if (hitSpeed > 180) {
            this.vy = -hitSpeed * floorRestitution;
            this.aiState = 'recover';
            this.aiTimer = 0.35;
          } else {
            this.vy = 0;
            this.grounded = true;
            if (this.aiState !== 'walk') {
              this.pickNextAction(maxX);
            }
          }
          if (this.vy === 0) {
            this.grounded = true;
          }
        } else {
          this.vy = 0;
        }
      } else if (this.grounded && this.y < maxY - 2) {
        this.grounded = false;
      }

      if (impact > 280 && this.onBounce) {
        this.onBounce(impact * 0.45);
      }
      if (this.onStep) {
        this.onStep(dt);
      }
    }

    getPose() {
      if (this.dragging) {
        if (this.interactPoseTimer > 0) {
          return this.facing >= 0 ? this.poses.KICK_R : this.poses.KICK_L;
        }
        return this.poses.GRABBED;
      }

      if (this.holdingSword) {
        return this.poses.JUMP;
      }

      if (!this.grounded) {
        if (Math.abs(this.vx) > 220 && Math.abs(this.vx) >= Math.abs(this.vy) * 0.75) {
          return this.vx >= 0 ? this.poses.THROWN_R : this.poses.THROWN_L;
        }
        if (this.vy < 40) return this.poses.JUMP;
        return this.poses.FALL;
      }

      if (this.aiState === 'sword_surprise') {
        return this.facing >= 0 ? this.poses.IDLE_SURPRISED_R : this.poses.IDLE_CURIOUS;
      }
      if (this.interactPoseTimer > 0) {
        return this.facing >= 0 ? this.poses.KICK_R : this.poses.KICK_L;
      }
      if (this.aiState === 'sword_chase') {
        const frames = this.facing >= 0 ? this.poses.WALK_R : this.poses.WALK_L;
        const idx = Math.floor(this.animTime * 11) % frames.length;
        return frames[idx];
      }
      if (this.aiState === 'jump_prep') {
        return this.poses.JUMP_PREP;
      }
      if (this.aiState === 'recover') {
        return this.poses.IDLE_CURIOUS;
      }
      if (this.aiState === 'sit') {
        return this.poses.IDLE_SIT;
      }
      if (this.aiState === 'walk') {
        const frames = this.facing >= 0 ? this.poses.WALK_R : this.poses.WALK_L;
        const idx = Math.floor(this.animTime * 6.5) % frames.length;
        return frames[idx];
      }

      return Math.floor(this.animTime / 1.8) % 4 === 3
        ? this.poses.IDLE_CURIOUS
        : this.poses.IDLE_STAND;
    }

    updateSprite(dt) {
      this.animTime += dt;
      const pose = this.getPose();
      if (pose !== this.lastPose) {
        this.lastPose = pose;
        this.el.textContent = pose;
      }
    }

    applyTransform() {
      const bobY =
        this.holdingSword && this.grounded && Math.abs(this.vx) > 30
          ? (Math.floor(this.animTime * 12) % 2 === 0 ? -2 : 0)
          : 0;
      this.el.style.transform = `translate3d(${Math.round(this.x)}px, ${Math.round(this.y + bobY)}px, 0)`;
    }
  }

  class AsciiSword {
    constructor(el, options = {}) {
      this.el = el;
      this.onStick = typeof options.onStick === 'function' ? options.onStick : null;
      this.onBounce = typeof options.onBounce === 'function' ? options.onBounce : null;
      this.onStep = typeof options.onStep === 'function' ? options.onStep : null;
      this.onSnatchFromStickman =
        typeof options.onSnatchFromStickman === 'function' ? options.onSnatchFromStickman : null;
      this.getStickTargets =
        typeof options.getStickTargets === 'function' ? options.getStickTargets : null;

      this.glyph = '•—|{=====>';
      this.active = false;
      this.dragging = false;
      this.grabMode = null;
      this.stuck = false;
      this.stuckTarget = null;
      this.stuckEl = null;
      this.stuckOffsetX = 0;
      this.stuckOffsetY = 0;
      this.heldByStickman = false;

      this.cx = 0;
      this.cy = 0;
      this.vx = 0;
      this.vy = 0;
      this.angle = 0;
      this.omega = 0;
      this.w = 126;
      this.h = 34;
      this.halfW = 63;

      this.mouseX = 0;
      this.mouseY = 0;
      this.prevMouseX = 0;
      this.prevMouseY = 0;
      this.mouseVx = 0;
      this.mouseVy = 0;
      this.prevMouseVx = 0;
      this.prevMouseVy = 0;
      this.grabOffsetX = 0;
      this.grabOffsetY = 0;
      this.prevTipX = 0;
      this.prevTipY = 0;
      this.tipSpeed = 0;
      this.wobbleAmp = 0;
      this.wobbleTime = 0;
      this.rafId = 0;
      this.lastTime = 0;

      if (this.el) {
        this.bindEvents();
      }
    }

    toggle() {
      if (this.active) {
        this.despawn();
        return false;
      }
      this.spawn();
      return true;
    }

    spawn() {
      if (!this.el || this.active) return;
      this.active = true;
      this.dragging = false;
      this.grabMode = null;
      this.stuck = false;
      this.stuckTarget = null;
      this.stuckEl = null;
      this.heldByStickman = false;
      this.wobbleAmp = 0;
      this.wobbleTime = 0;
      this.el.classList.remove('is-grabbed');
      this.el.textContent = this.glyph;
      this.el.hidden = false;

      this.w = this.el.offsetWidth || 126;
      this.h = this.el.offsetHeight || 34;
      this.halfW = this.w * 0.5;

      const winW = window.innerWidth || 1280;
      this.cx = Math.max(this.halfW + 16, Math.min(winW - this.halfW - 16, winW * 0.5));
      this.cy = 48;
      this.vx = (Math.random() - 0.5) * 180;
      this.vy = 60;
      this.angle = (Math.random() - 0.5) * 0.4;
      this.omega = (Math.random() - 0.5) * 4;
      const tip = this.getTip();
      this.prevTipX = tip.x;
      this.prevTipY = tip.y;
      this.tipSpeed = 0;
      this.applyTransform();

      this.lastTime = performance.now();
      const loop = (now) => {
        if (!this.active) return;
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        this.step(dt);
        this.applyTransform();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    despawn() {
      if (!this.el || !this.active) return;
      this.active = false;
      this.dragging = false;
      this.grabMode = null;
      this.stuck = false;
      this.stuckTarget = null;
      this.stuckEl = null;
      this.heldByStickman = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.el.classList.remove('is-grabbed');
      this.el.hidden = true;
      this.el.textContent = '';
    }

    getTip() {
      return {
        x: this.cx + Math.cos(this.angle) * (this.halfW * 0.9),
        y: this.cy + Math.sin(this.angle) * (this.halfW * 0.9)
      };
    }

    getGuard() {
      return {
        x: this.cx - Math.cos(this.angle) * (this.halfW * 0.25),
        y: this.cy - Math.sin(this.angle) * (this.halfW * 0.25)
      };
    }

    isNearFloor() {
      return (
        this.active &&
        !this.dragging &&
        !this.heldByStickman &&
        !this.stuckEl &&
        this.cy >= (window.innerHeight || 800) - 110 &&
        Math.abs(this.vy) < 95
      );
    }

    attachToStickman() {
      this.heldByStickman = true;
      this.dragging = false;
      this.grabMode = null;
      this.stuck = false;
      this.stuckTarget = null;
      this.stuckEl = null;
      this.vx = 0;
      this.vy = 0;
      this.omega = 0;
      this.wobbleAmp = 0;
      if (this.el) this.el.classList.remove('is-grabbed');
    }

    detachFromStickman(vx = 0, vy = -120) {
      this.heldByStickman = false;
      this.vx = vx;
      this.vy = vy;
      this.omega = (Math.random() - 0.5) * 4;
    }

    setStickmanPose(cx, cy, angle) {
      this.cx = cx;
      this.cy = cy;
      this.angle = angle;
      this.applyTransform();
    }

    bindEvents() {
      this._onPointerDown = (e) => {
        if (!this.active) return;
        e.preventDefault();
        if (this.heldByStickman) {
          this.detachFromStickman(0, 0);
          if (this.onSnatchFromStickman) {
            this.onSnatchFromStickman();
          }
        }
        this.stuck = false;
        this.stuckTarget = null;
        this.stuckEl = null;
        this.wobbleAmp = 0;
        this.dragging = true;
        this.el.classList.add('is-grabbed');

        const localAlong =
          (e.clientX - this.cx) * Math.cos(this.angle) +
          (e.clientY - this.cy) * Math.sin(this.angle);
        if (localAlong <= -this.halfW * 0.12) {
          this.grabMode = 'handle';
        } else {
          this.grabMode = 'blade';
          this.omega = 0;
          this.grabOffsetX = Math.max(-this.halfW * 0.7, Math.min(this.halfW * 0.7, e.clientX - this.cx));
          this.grabOffsetY = Math.max(-18, Math.min(18, e.clientY - this.cy));
        }

        this.mouseX = e.clientX;
        this.mouseY = e.clientY;
        this.prevMouseX = e.clientX;
        this.prevMouseY = e.clientY;
        this.mouseVx = 0;
        this.mouseVy = 0;
        this.prevMouseVx = 0;
        this.prevMouseVy = 0;
        this.vx = 0;
        this.vy = 0;

        if (this.el.setPointerCapture) {
          try {
            this.el.setPointerCapture(e.pointerId);
          } catch (_) {
            // ignore
          }
        }
      };

      this._onPointerMove = (e) => {
        if (!this.active || !this.dragging) return;
        this.mouseX = e.clientX;
        this.mouseY = e.clientY;
      };

      this._onPointerUp = () => {
        if (!this.dragging) return;
        const clampVel = (v) => Math.max(-1800, Math.min(1800, v));
        if (this.grabMode === 'handle') {
          const pivotDist = this.halfW * 0.66;
          this.vx = clampVel(this.mouseVx - Math.sin(this.angle) * this.omega * pivotDist * 0.55);
          this.vy = clampVel(this.mouseVy + Math.cos(this.angle) * this.omega * pivotDist * 0.55);
        } else {
          this.vx = clampVel(this.mouseVx);
          this.vy = clampVel(this.mouseVy);
          this.omega = 0;
        }
        this.dragging = false;
        this.grabMode = null;
        this.el.classList.remove('is-grabbed');
      };

      this.el.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('pointercancel', this._onPointerUp);
    }

    stickInto(targetType, el, speed, cxOverride, cyOverride) {
      if (typeof cxOverride === 'number') this.cx = cxOverride;
      if (typeof cyOverride === 'number') this.cy = cyOverride;
      const impactVx = this.vx;
      const impactVy = this.vy;
      this.stuck = true;
      this.stuckTarget = targetType;
      this.stuckEl = el || null;
      if (el) {
        const rect = el.getBoundingClientRect();
        this.stuckOffsetX = this.cx - rect.left;
        this.stuckOffsetY = this.cy - rect.top;
      }
      this.vx = 0;
      this.vy = 0;
      this.omega = 0;
      this.wobbleAmp = 0.16;
      this.wobbleTime = 0;
      if (this.onStick) {
        this.onStick(speed, el || null, impactVx, impactVy);
      }
    }

    step(dt) {
      const safeDt = Math.max(dt, 0.008);
      if (this.el) {
        const ow = this.el.offsetWidth;
        const oh = this.el.offsetHeight;
        if (ow > 0) {
          this.w = ow;
          this.halfW = ow * 0.5;
        }
        if (oh > 0) this.h = oh;
      }

      if (this.heldByStickman) {
        const tipNow = this.getTip();
        this.tipSpeed = Math.hypot(tipNow.x - this.prevTipX, tipNow.y - this.prevTipY) / safeDt;
        this.prevTipX = tipNow.x;
        this.prevTipY = tipNow.y;
        if (this.onStep) this.onStep(dt);
        return;
      }

      if (this.stuck) {
        this.wobbleTime += dt;
        this.wobbleAmp *= Math.exp(-9 * dt);
        if (this.stuckTarget === 'element') {
          if (!this.stuckEl || this.stuckEl.offsetParent === null) {
            this.stuck = false;
            this.stuckTarget = null;
            this.stuckEl = null;
          } else {
            const rect = this.stuckEl.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) {
              this.stuck = false;
              this.stuckTarget = null;
              this.stuckEl = null;
            } else {
              this.cx = rect.left + this.stuckOffsetX;
              this.cy = rect.top + this.stuckOffsetY;
            }
          }
        }
        this.tipSpeed = 0;
        const tipNow = this.getTip();
        this.prevTipX = tipNow.x;
        this.prevTipY = tipNow.y;
        if (this.onStep) this.onStep(dt);
        return;
      }

      if (this.dragging) {
        const instVx = (this.mouseX - this.prevMouseX) / safeDt;
        const instVy = (this.mouseY - this.prevMouseY) / safeDt;
        this.prevMouseX = this.mouseX;
        this.prevMouseY = this.mouseY;

        this.prevMouseVx = this.mouseVx;
        this.prevMouseVy = this.mouseVy;
        const smooth = 1 - Math.exp(-22 * dt);
        this.mouseVx += (instVx - this.mouseVx) * smooth;
        this.mouseVy += (instVy - this.mouseVy) * smooth;
        const ax = Math.max(-9000, Math.min(9000, (this.mouseVx - this.prevMouseVx) / safeDt));
        const ay = Math.max(-9000, Math.min(9000, (this.mouseVy - this.prevMouseVy) / safeDt));

        if (this.grabMode === 'handle') {
          const pivotDist = this.halfW * 0.66;
          const L = 58;
          const alpha = (Math.cos(this.angle) * (1200 - ay) + Math.sin(this.angle) * ax) / L;
          this.omega = Math.max(-28, Math.min(28, (this.omega + alpha * dt) * Math.exp(-2.0 * dt)));
          this.angle += this.omega * dt;
          this.cx = this.mouseX + Math.cos(this.angle) * pivotDist;
          this.cy = this.mouseY + Math.sin(this.angle) * pivotDist;
        } else {
          this.omega = 0;
          const diff = Math.atan2(Math.sin(-this.angle), Math.cos(-this.angle));
          this.angle += diff * Math.min(1, 16 * dt);
          if (Math.abs(diff) < 0.01) this.angle = 0;
          this.cx = this.mouseX - this.grabOffsetX;
          this.cy = this.mouseY - this.grabOffsetY;
        }

        const tipNow = this.getTip();
        this.tipSpeed = Math.hypot(tipNow.x - this.prevTipX, tipNow.y - this.prevTipY) / safeDt;
        this.prevTipX = tipNow.x;
        this.prevTipY = tipNow.y;
        if (this.onStep) this.onStep(dt);
        return;
      }

      // Free flight
      this.vy += 1300 * dt;
      this.vx *= Math.exp(-0.2 * dt);
      this.omega *= Math.exp(-0.35 * dt);
      this.cx += this.vx * dt;
      this.cy += this.vy * dt;
      this.angle += this.omega * dt;

      const speed = Math.hypot(this.vx, this.vy);
      const bx = Math.cos(this.angle);
      const by = Math.sin(this.angle);
      const tip = this.getTip();

      // Check sticking into UI buttons
      if (speed > 260 && this.getStickTargets) {
        const vDotB = (this.vx * bx + this.vy * by) / speed;
        if (vDotB > 0.25) {
          const targets = this.getStickTargets();
          for (const t of targets) {
            const r = t.rect;
            if (tip.x >= r.left && tip.x <= r.right && tip.y >= r.top && tip.y <= r.bottom) {
              this.stickInto('element', t.el, speed);
              const tipAfter = this.getTip();
              this.prevTipX = tipAfter.x;
              this.prevTipY = tipAfter.y;
              this.tipSpeed = 0;
              if (this.onStep) this.onStep(dt);
              return;
            }
          }
        }
      }

      const winW = window.innerWidth || 1280;
      const winH = window.innerHeight || 800;
      const bladeLen = this.halfW * 0.9;
      const dx = bx * bladeLen;
      const dy = by * bladeLen;
      const tipX = this.cx + dx;
      const tipY = this.cy + dy;
      const pomX = this.cx - dx;
      const pomY = this.cy - dy;

      // Check sticking into walls or floor
      if (speed > 260) {
        if (tipX <= 4 && -bx > 0.35) {
          this.stickInto('wall', null, speed, -6 + 4 - dx, this.cy);
        } else if (tipX >= winW - 4 && bx > 0.35) {
          this.stickInto('wall', null, speed, winW + 6 - 4 - dx, this.cy);
        } else if (tipY <= 4 && -by > 0.35) {
          this.stickInto('wall', null, speed, this.cx, -6 + 4 - dy);
        } else if (tipY >= winH - 4 && by > 0.35) {
          this.stickInto('floor', null, speed, this.cx, winH + 4 - dy);
        }
      }

      if (!this.stuck) {
        let impact = 0;
        const restitution = 0.30;
        const minX = Math.min(tipX, pomX);
        const maxX = Math.max(tipX, pomX);
        const minY = Math.min(tipY, pomY) - 8;
        const maxY = Math.max(tipY, pomY) + 8;

        if (minX < 0) {
          this.cx += -minX;
          impact = Math.max(impact, Math.abs(this.vx));
          this.vx = Math.abs(this.vx) * restitution;
          this.omega *= -0.5;
        } else if (maxX > winW) {
          this.cx -= maxX - winW;
          impact = Math.max(impact, Math.abs(this.vx));
          this.vx = -Math.abs(this.vx) * restitution;
          this.omega *= -0.5;
        }

        if (minY < 0) {
          this.cy += -minY;
          impact = Math.max(impact, Math.abs(this.vy));
          this.vy = Math.abs(this.vy) * restitution;
          this.omega *= 0.6;
        } else if (maxY > winH) {
          this.cy -= maxY - winH;
          impact = Math.max(impact, Math.abs(this.vy));
          if (Math.abs(this.vy) < 48) {
            this.vy = 0;
            this.vx *= Math.exp(-8 * dt);
            if (Math.abs(this.vx) < 10) this.vx = 0;
            const targetFlat = Math.cos(this.angle) >= 0 ? 0 : Math.PI;
            const diff = Math.atan2(Math.sin(targetFlat - this.angle), Math.cos(targetFlat - this.angle));
            this.angle += diff * Math.min(1, 14 * dt);
            this.omega *= Math.exp(-12 * dt);
          } else {
            this.vy = -Math.abs(this.vy) * restitution;
            this.vx *= 0.8;
            this.omega *= 0.65;
          }
        }

        if (impact > 180 && this.onBounce) {
          this.onBounce(impact);
        }
      }

      const tipNow = this.getTip();
      this.tipSpeed = Math.hypot(tipNow.x - this.prevTipX, tipNow.y - this.prevTipY) / safeDt;
      this.prevTipX = tipNow.x;
      this.prevTipY = tipNow.y;
      if (this.onStep) this.onStep(dt);
    }

    applyTransform() {
      const wobble =
        this.stuck && this.wobbleAmp > 0.002
          ? Math.sin(this.wobbleTime * 38) * this.wobbleAmp
          : 0;
      const renderAngle = this.angle + wobble;
      const left = Math.round(this.cx - this.halfW);
      const top = Math.round(this.cy - this.h * 0.5);
      this.el.style.transform = `translate3d(${left}px, ${top}px, 0) rotate(${renderAngle.toFixed(4)}rad)`;
    }
  }

  class AsciiDreamDiary {
    constructor(el, inputEl, closeBtnEl, options = {}) {
      this.el = el;
      this.inputEl = inputEl;
      this.closeBtnEl = closeBtnEl;
      this.onStep = typeof options.onStep === 'function' ? options.onStep : null;
      this.onType = typeof options.onType === 'function' ? options.onType : null;
      this.onClose = typeof options.onClose === 'function' ? options.onClose : null;

      this.active = false;
      this.dragging = false;
      this.x = 0;
      this.y = 0;
      this.vx = 0;
      this.vy = 0;
      this.grabOffsetX = 0;
      this.grabOffsetY = 0;
      this.samples = [];
      this.rafId = 0;
      this.lastTime = 0;

      this.maxLines = 8;
      this.lastValidValue = '';
      this._full = false;

      if (this.el && this.inputEl) {
        this.bindEvents();
      }
    }

    toggle() {
      if (this.active) {
        this.despawn();
        return false;
      }
      this.spawn();
      return true;
    }

    spawn() {
      if (!this.el || this.active) return;
      this.active = true;
      this.dragging = false;
      this.samples = [];
      this.el.classList.remove('is-grabbed');
      this.el.hidden = false;

      const w = this.el.offsetWidth || 260;
      const h = this.el.offsetHeight || 224;
      const winW = window.innerWidth || 1280;
      const winH = window.innerHeight || 800;
      this.x = Math.max(12, Math.min(winW - w - 12, winW * 0.52 - w * 0.5));
      this.y = Math.max(12, Math.min(winH - h - 12, winH * 0.26));
      this.vx = (Math.random() - 0.5) * 40;
      this.vy = (Math.random() - 0.5) * 30;
      this.applyTransform();
      this.refreshFullCache();

      this.lastTime = performance.now();
      const loop = (now) => {
        if (!this.active) return;
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        this.step(dt);
        this.applyTransform();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    despawn() {
      if (!this.el || !this.active) return;
      this.active = false;
      this.dragging = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.el.classList.remove('is-grabbed');
      this.el.hidden = true;
    }

    isFull() {
      return this._full;
    }

    fitsCurrentBox() {
      if (!this.inputEl) return false;
      const lines = this.inputEl.value.split('\n');
      if (lines.length > this.maxLines) return false;
      return this.inputEl.scrollHeight <= this.inputEl.clientHeight + 1;
    }

    refreshFullCache() {
      if (!this.inputEl || !this.active) {
        this._full = false;
        return;
      }
      const prev = this.inputEl.value;
      const active = document.activeElement === this.inputEl;
      const selStart = active ? this.inputEl.selectionStart : 0;
      const selEnd = active ? this.inputEl.selectionEnd : 0;
      this.inputEl.value = this.lastValidValue + '6';
      this._full = !this.fitsCurrentBox();
      this.inputEl.value = prev;
      if (active) {
        try {
          this.inputEl.setSelectionRange(selStart, selEnd);
        } catch (_) {
          // ignore
        }
      }
    }

    appendChar(ch) {
      if (!this.inputEl || !this.active) return false;
      const next = this.lastValidValue + ch;
      this.inputEl.value = next;
      if (!this.fitsCurrentBox()) {
        this.inputEl.value = this.lastValidValue;
        this._full = true;
        return false;
      }
      this.lastValidValue = next;
      if (document.activeElement === this.inputEl) {
        const end = next.length;
        try {
          this.inputEl.setSelectionRange(end, end);
        } catch (_) {
          // ignore
        }
      }
      this.refreshFullCache();
      return true;
    }

    applyImpulse(dvx, dvy) {
      if (!this.active || this.dragging) return;
      const clampVel = (v) => Math.max(-1200, Math.min(1200, v));
      this.vx = clampVel(this.vx + dvx);
      this.vy = clampVel(this.vy + dvy);
    }

    getBox() {
      const w = this.el ? this.el.offsetWidth || 260 : 260;
      const h = this.el ? this.el.offsetHeight || 224 : 224;
      return {
        left: this.x,
        right: this.x + w,
        top: this.y,
        bottom: this.y + h,
        cx: this.x + w * 0.5,
        cy: this.y + h * 0.5,
        w,
        h
      };
    }

    bindEvents() {
      this._onInput = () => {
        if (!this.fitsCurrentBox()) {
          const pos = Math.min(this.lastValidValue.length, this.inputEl.selectionStart || 0);
          this.inputEl.value = this.lastValidValue;
          try {
            this.inputEl.setSelectionRange(pos, pos);
          } catch (_) {
            // ignore
          }
          this.refreshFullCache();
          return;
        }
        this.lastValidValue = this.inputEl.value;
        this.refreshFullCache();
        if (this.onType) {
          this.onType();
        }
      };

      this._onKeyDown = (e) => {
        if (e.key === 'Enter') {
          const val = this.inputEl.value;
          const start = this.inputEl.selectionStart || 0;
          const end = this.inputEl.selectionEnd || 0;
          const candidate = val.slice(0, start) + '\n' + val.slice(end);
          if (candidate.split('\n').length > this.maxLines) {
            e.preventDefault();
          }
        }
      };

      this.inputEl.addEventListener('input', this._onInput);
      this.inputEl.addEventListener('keydown', this._onKeyDown);

      if (this.closeBtnEl) {
        this.closeBtnEl.addEventListener('click', (e) => {
          e.stopPropagation();
          this.despawn();
          if (this.onClose) {
            this.onClose();
          }
        });
      }

      this._onPointerDown = (e) => {
        if (!this.active) return;
        if (e.target === this.inputEl || (this.closeBtnEl && this.closeBtnEl.contains(e.target))) {
          return;
        }
        e.preventDefault();
        this.dragging = true;
        this.vx = 0;
        this.vy = 0;
        this.grabOffsetX = e.clientX - this.x;
        this.grabOffsetY = e.clientY - this.y;
        this.samples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
        this.el.classList.add('is-grabbed');
        if (this.el.setPointerCapture) {
          try {
            this.el.setPointerCapture(e.pointerId);
          } catch (_) {
            // ignore
          }
        }
      };

      this._onPointerMove = (e) => {
        if (!this.active || !this.dragging) return;
        this.x = e.clientX - this.grabOffsetX;
        this.y = e.clientY - this.grabOffsetY;
        const now = performance.now();
        this.samples.push({ x: e.clientX, y: e.clientY, t: now });
        while (this.samples.length > 2 && now - this.samples[0].t > 85) {
          this.samples.shift();
        }
        this.applyTransform();
      };

      this._onPointerUp = () => {
        if (!this.dragging) return;
        this.dragging = false;
        this.el.classList.remove('is-grabbed');
        if (this.samples.length >= 2) {
          const first = this.samples[0];
          const last = this.samples[this.samples.length - 1];
          const dtSec = Math.max(0.012, (last.t - first.t) / 1000);
          const clampVel = (v) => Math.max(-1600, Math.min(1600, v));
          this.vx = clampVel((last.x - first.x) / dtSec);
          this.vy = clampVel((last.y - first.y) / dtSec);
        }
        this.samples = [];
      };

      this.el.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('pointercancel', this._onPointerUp);
    }

    step(dt) {
      const w = this.el ? this.el.offsetWidth || 260 : 260;
      const h = this.el ? this.el.offsetHeight || 224 : 224;
      const minX = 8;
      const minY = 8;
      const maxX = Math.max(minX, (window.innerWidth || 1280) - w - 8);
      const maxY = Math.max(minY, (window.innerHeight || 800) - h - 8);

      if (!this.dragging) {
        const damp = Math.exp(-2.4 * dt);
        this.vx *= damp;
        this.vy *= damp;
        if (Math.hypot(this.vx, this.vy) < 6) {
          this.vx = 0;
          this.vy = 0;
        }
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        const restitution = 0.55;
        if (this.x < minX) {
          this.x = minX;
          this.vx = Math.abs(this.vx) * restitution;
        } else if (this.x > maxX) {
          this.x = maxX;
          this.vx = -Math.abs(this.vx) * restitution;
        }
        if (this.y < minY) {
          this.y = minY;
          this.vy = Math.abs(this.vy) * restitution;
        } else if (this.y > maxY) {
          this.y = maxY;
          this.vy = -Math.abs(this.vy) * restitution;
        }
      }

      if (this.onStep) {
        this.onStep(dt);
      }
    }

    applyTransform() {
      this.el.style.transform = `translate3d(${Math.round(this.x)}px, ${Math.round(this.y)}px, 0)`;
    }
  }

  global.AsciiPolyhedronEngine = AsciiPolyhedronEngine;
  global.AsciiParticleField = AsciiParticleField;
  global.AsciiPhysicsCube = AsciiPhysicsCube;
  global.AsciiStickman = AsciiStickman;
  global.AsciiSword = AsciiSword;
  global.AsciiDreamDiary = AsciiDreamDiary;
})(window);
