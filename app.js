(function () {
  'use strict';

  const SITE_CONFIG = {
    handle: '// 0x00',
    hyperlinks: [
      { label: 'telegram', display: 't.me/Atoms_qwq_music', url: 'https://t.me/Atoms_qwq_music' },
      { label: 'discord', display: 'users/935847869368393768', url: 'https://discord.com/users/935847869368393768' },
      { label: 'soundcloud', display: 'soundcloud.com/atom52panzer', url: 'https://soundcloud.com/atom52panzer' },
      { label: 'github', display: 'github.com/AtomaSYASYA', url: 'https://github.com/AtomaSYASYA' }
    ],
    bio: 'nothing here yet'
  };

  const NAV_ITEMS = {
    hyperlinks: { index: '[01]', label: 'Hyperlinks', idleTail: '--->', activeTail: '[x]' },
    bio: { index: '[02]', label: 'Bio', idleTail: '--->', activeTail: '[x]' },
    console: { index: '[03]', label: 'Console', idleTail: '--->', activeTail: '[x]' }
  };

  const ORNAMENTS = {
    corners: ['+----[', ']----+', '+----<', '>----+'],
    railTop: '···· // + // ····',
    railBottomFrames: [
      '..::||::..::||::..',
      '.::||::..::||::...',
      '::||::..::||::....',
      ':||::..::||::....:',
      '||::..::||::....::',
      '|::..::||::....::|',
      '::..::||::....::||',
      ':..::||::....::||:',
      '..::||::....::||::',
      '.::||::....::||::.'
    ],
    brandGlyphFrames: ['[|]', '[/]', '[-]', '[\\]'],
    brandRuleTop: '+----------------------------------+',
    brandRuleBottom: ':: -- :: -- :: -- :: -- :: -- :: --',
    leftOrnament: [
      '/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\',
      '+---+  [::]  +---+  [::]  +---+  [:]'
    ].join('\n'),
    centerSpine: [
      '+', '|', ':', '|', '·', '|', '+', '|', '·', '|', '*',
      '|', '·', '|', '+', '|', '·', '|', ':', '|', '+'
    ].join('\n'),
    stageDecoTop: '+----- [ :: ] ----- + ----- [ :: ] -----+',
    stageDecoBottom: '----- ··· + ··· -----',
    stageSide: [
      '+', '|', '·', '-', '·', '|', '*', '|', '·', '-', '·', '|', '+'
    ].join('\n'),
    drawerRule: '+----------------------------------+'
  };

  const GLITCH_BAR_CHARS = '!#@%░▒▓/\\|?#';
  const SECRET_PASSWORD = 'avoid';
  const MUSIC_TRACKS = [
    { id: 'CandleLight', src: 'assets/CandleLight.mp3' },
    { id: 'Florescent_city', src: 'assets/Florescent_city.mp3' },
    { id: 'Deep_swim', src: 'assets/Deep_swim.mp3' },
    { id: 'NML', src: 'assets/NML.mp3' },
    { id: 'Waaaaterfront', src: 'assets/Waaaaterfront.mp3' },
    { id: 'BBuster', src: 'assets/BBuster.mp3' }
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.buffers = {
        type: null,
        click: null,
        nosignal: null,
        meow: null,
        cmd: null,
        bounce: null,
        squish: null,
        passUnlock: null,
        gardenDenied: null
      };
      this.pools = {
        type: [],
        click: [],
        meow: [],
        cmd: [],
        bounce: [],
        squish: [],
        passUnlock: [],
        gardenDenied: []
      };
      this.poolCursor = {
        type: 0,
        click: 0,
        meow: 0,
        cmd: 0,
        bounce: 0,
        squish: 0,
        passUnlock: 0,
        gardenDenied: 0
      };
      this.lastTypeTime = 0;
      this.lastBounceTime = 0;
      this.unlocked = false;
      this.muted = false;

      this.nosignalReadyPromise = null;
      this.nosignalSource = null;
      this.nosignalGain = null;
      this.nosignalFallback = null;

      this.musicTracks = MUSIC_TRACKS;
      this.musicIndex = 0;
      this.musicVolume = 70;
      this.musicMuted = false;
      this.musicStarted = false;
      this.musicSuspended = false;
      this.musicEl = null;
      this.musicSource = null;
      this.musicGain = null;
      this.musicCompressor = null;

      this.initPools();
      this.initWebAudio();
      this.bindUnlock();
    }

    initPools() {
      const makePool = (src, count, volume) => {
        const list = [];
        for (let i = 0; i < count; i++) {
          const audio = new Audio(src);
          audio.preload = 'auto';
          audio.volume = volume;
          list.push(audio);
        }
        return list;
      };
      this.pools.type = makePool('assets/type.mp3', 8, 0.38);
      this.pools.click = makePool('assets/click.mp3', 4, 0.72);
      this.pools.meow = makePool('assets/meow.mp3', 3, 0.78);
      this.pools.cmd = makePool('assets/cmd.mp3', 4, 0.72);
      this.pools.bounce = makePool('assets/bounce.mp3', 4, 0.68);
      this.pools.squish = makePool('assets/squish.mp3', 3, 0.85);
      this.pools.passUnlock = makePool('assets/pass_unlock.mp3', 3, 0.78);
      this.pools.gardenDenied = makePool('assets/garden_denied.mp3', 3, 0.78);

      const ns = new Audio('assets/nosignal.mp3');
      ns.preload = 'auto';
      ns.loop = true;
      ns.volume = 0.65;
      this.nosignalFallback = ns;

      const ge = new Audio('assets/garden_early.mp3');
      ge.preload = 'auto';
      ge.loop = true;
      ge.volume = 0.65;
      this.gardenFallback = ge;
    }

    initWebAudio() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        } else {
          this.unlocked = true;
        }
        this.loadBuffer('type', 'assets/type.mp3');
        this.loadBuffer('click', 'assets/click.mp3');
        this.loadBuffer('meow', 'assets/meow.mp3');
        this.loadBuffer('cmd', 'assets/cmd.mp3');
        this.loadBuffer('bounce', 'assets/bounce.mp3');
        this.loadBuffer('squish', 'assets/squish.mp3');
        this.loadBuffer('passUnlock', 'assets/pass_unlock.mp3');
        this.loadBuffer('gardenDenied', 'assets/garden_denied.mp3');
        this.nosignalReadyPromise = this.loadSeamlessLoop('nosignal', 'assets/nosignal.mp3');
        this.gardenReadyPromise = this.loadSeamlessLoop('garden', 'assets/garden_early.mp3');
      } catch (_) {
        this.ctx = null;
      }
    }

    async loadBuffer(name, url) {
      if (!this.ctx) return null;
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await this.ctx.decodeAudioData(arr);
        this.buffers[name] = decoded;
        return decoded;
      } catch (_) {
        return null;
      }
    }

    buildSeamlessLoopBuffer(rawBuffer) {
      const sr = rawBuffer.sampleRate;
      const numChannels = rawBuffer.numberOfChannels;
      const total = rawBuffer.length;
      const threshold = 0.003;

      let first = 0;
      outerStart: for (let i = 0; i < total; i++) {
        for (let ch = 0; ch < numChannels; ch++) {
          if (Math.abs(rawBuffer.getChannelData(ch)[i]) > threshold) {
            first = i;
            break outerStart;
          }
        }
      }

      let last = total - 1;
      outerEnd: for (let i = total - 1; i >= first; i--) {
        for (let ch = 0; ch < numChannels; ch++) {
          if (Math.abs(rawBuffer.getChannelData(ch)[i]) > threshold) {
            last = i;
            break outerEnd;
          }
        }
      }

      let start = first;
      let trimmedLen = last - first + 1;
      if (trimmedLen < Math.floor(sr * 0.25)) {
        start = 0;
        trimmedLen = total;
      }

      const fadeLen = Math.min(Math.floor(sr * 0.012), Math.floor(trimmedLen / 16));
      const outLen = trimmedLen - fadeLen;
      if (outLen <= fadeLen || fadeLen < 2) {
        return rawBuffer;
      }

      const loopBuf = this.ctx.createBuffer(numChannels, outLen, sr);
      for (let ch = 0; ch < numChannels; ch++) {
        const src = rawBuffer.getChannelData(ch);
        const dst = loopBuf.getChannelData(ch);
        for (let i = 0; i < fadeLen; i++) {
          const t = i / fadeLen;
          const wHead = Math.sin(t * Math.PI * 0.5);
          const wTail = Math.cos(t * Math.PI * 0.5);
          dst[i] = src[start + i] * wHead + src[start + outLen + i] * wTail;
        }
        for (let i = fadeLen; i < outLen; i++) {
          dst[i] = src[start + i];
        }
      }
      return loopBuf;
    }

    async loadSeamlessLoop(name, url) {
      const raw = await this.loadBuffer(name, url);
      if (!raw || !this.ctx) return null;
      const seamless = this.buildSeamlessLoopBuffer(raw);
      this.buffers[name] = seamless;
      return seamless;
    }

    bindUnlock() {
      const unlock = () => this.unlockNow();
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }

    unlockNow() {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => {
          this.unlocked = true;
          this.applyMusicGain(0.02);
          if (this.musicStarted && !this.musicSuspended && this.musicEl && this.musicEl.paused) {
            const p = this.musicEl.play();
            if (p && typeof p.catch === 'function') p.catch(() => {});
          }
        }).catch(() => {});
      } else {
        this.unlocked = true;
      }
    }

    playFromBuffer(name, volume, pitchJitter) {
      if (!this.ctx || !this.buffers[name]) return false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
        if (this.ctx.state === 'suspended') return false;
      }
      try {
        const source = this.ctx.createBufferSource();
        source.buffer = this.buffers[name];
        if (pitchJitter > 0) {
          source.playbackRate.value = 1 - pitchJitter * 0.5 + Math.random() * pitchJitter;
        }
        const gain = this.ctx.createGain();
        gain.gain.value = volume;
        source.connect(gain);
        gain.connect(this.ctx.destination);
        source.start(0);
        return true;
      } catch (_) {
        return false;
      }
    }

    playFromPool(name, pitchJitter, volumeOverride = null) {
      const list = this.pools[name];
      if (!list || !list.length) return;
      const idx = this.poolCursor[name];
      this.poolCursor[name] = (idx + 1) % list.length;
      const audio = list[idx];
      try {
        audio.currentTime = 0;
        if (volumeOverride !== null) {
          audio.volume = volumeOverride;
        }
        if (pitchJitter > 0) {
          audio.playbackRate = 1 - pitchJitter * 0.5 + Math.random() * pitchJitter;
        }
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {
        // ignore autoplay restrictions
      }
    }

    playType(minIntervalMs = 36) {
      if (this.muted) return;
      const now = performance.now();
      if (now - this.lastTypeTime < minIntervalMs) return;
      this.lastTypeTime = now;
      if (!this.playFromBuffer('type', 0.38, 0.08)) {
        this.playFromPool('type', 0.08);
      }
    }

    playClick() {
      if (!this.playFromBuffer('click', 0.72, 0)) {
        this.playFromPool('click', 0);
      }
    }

    playCommand() {
      if (!this.playFromBuffer('cmd', 0.72, 0)) {
        this.playFromPool('cmd', 0);
      }
    }

    playBounce(impact = 400) {
      const now = performance.now();
      if (now - this.lastBounceTime < 50) return;
      this.lastBounceTime = now;
      const vol = Math.max(0.28, Math.min(0.82, impact / 950));
      if (!this.playFromBuffer('bounce', vol, 0.08)) {
        this.playFromPool('bounce', 0.08, vol);
      }
    }

    playMeow() {
      if (!this.playFromBuffer('meow', 0.78, 0)) {
        this.playFromPool('meow', 0);
      }
    }

    playSquish() {
      if (!this.playFromBuffer('squish', 0.85, 0)) {
        this.playFromPool('squish', 0);
      }
    }

    playPassUnlock() {
      if (!this.playFromBuffer('passUnlock', 0.78, 0)) {
        this.playFromPool('passUnlock', 0);
      }
    }

    playGardenDenied() {
      if (!this.playFromBuffer('gardenDenied', 0.78, 0)) {
        this.playFromPool('gardenDenied', 0);
      }
    }

    async startNoSignalLoop(trackKey = 'nosignal') {
      this.stopNoSignalLoop(true);
      const isGarden = trackKey === 'garden';
      const readyPromise = isGarden ? this.gardenReadyPromise : this.nosignalReadyPromise;
      const fallbackEl = isGarden ? this.gardenFallback : this.nosignalFallback;
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          try {
            await this.ctx.resume();
          } catch (_) {
            // ignore
          }
        }
        if (!this.buffers[trackKey] && readyPromise) {
          await readyPromise;
        }
        if (this.buffers[trackKey]) {
          try {
            const source = this.ctx.createBufferSource();
            source.buffer = this.buffers[trackKey];
            source.loop = true;

            const gain = this.ctx.createGain();
            const now = this.ctx.currentTime;
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.65, now + 0.06);

            source.connect(gain);
            gain.connect(this.ctx.destination);
            source.start(0);

            this.nosignalSource = source;
            this.nosignalGain = gain;
            return;
          } catch (_) {
            // Fall through to HTMLAudioElement fallback
          }
        }
      }

      if (fallbackEl) {
        try {
          fallbackEl.currentTime = 0;
          const p = fallbackEl.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (_) {
          // ignore
        }
      }
    }

    stopNoSignalLoop(immediate = false) {
      if (this.nosignalSource) {
        const src = this.nosignalSource;
        const gain = this.nosignalGain;
        this.nosignalSource = null;
        this.nosignalGain = null;
        try {
          if (!immediate && this.ctx && gain) {
            const now = this.ctx.currentTime;
            gain.gain.cancelScheduledValues(now);
            gain.gain.setValueAtTime(gain.gain.value, now);
            gain.gain.linearRampToValueAtTime(0.0001, now + 0.04);
            src.stop(now + 0.045);
          } else {
            src.stop();
          }
        } catch (_) {
          // ignore already stopped
        }
      }

      for (const el of [this.nosignalFallback, this.gardenFallback]) {
        if (!el) continue;
        try {
          el.pause();
          el.currentTime = 0;
        } catch (_) {
          // ignore
        }
      }
    }

    computeMusicGain() {
      if (this.musicMuted || this.musicSuspended || this.musicVolume <= 0) {
        return 0;
      }
      // 70% = 1.0x (original file loudness); 71..100% boosts louder up to ~1.43x
      return this.musicVolume / 70;
    }

    ensureMusicElement() {
      if (!this.musicEl) {
        const audio = new Audio();
        audio.loop = true;
        audio.preload = 'auto';
        this.musicEl = audio;
      }
      return this.musicEl;
    }

    ensureMusicGraph() {
      const audio = this.ensureMusicElement();
      // In Chromium, createMediaElementSource on file:// outputs silent zeroes without throwing
      if (window.location.protocol === 'file:' || !this.ctx || this.musicSource) return;
      try {
        const source = this.ctx.createMediaElementSource(audio);
        const gain = this.ctx.createGain();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -1;
        compressor.knee.value = 6;
        compressor.ratio.value = 12;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.15;

        gain.gain.value = this.computeMusicGain();
        source.connect(gain);
        gain.connect(compressor);
        compressor.connect(this.ctx.destination);

        this.musicSource = source;
        this.musicGain = gain;
        this.musicCompressor = compressor;
      } catch (_) {
        this.musicSource = null;
        this.musicGain = null;
        this.musicCompressor = null;
      }
    }

    applyMusicGain(rampSec = 0.04) {
      const target = this.computeMusicGain();
      if (this.musicGain && this.ctx) {
        if (this.ctx.state !== 'running') {
          this.musicGain.gain.value = target;
        } else {
          const now = this.ctx.currentTime;
          this.musicGain.gain.cancelScheduledValues(now);
          this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
          this.musicGain.gain.linearRampToValueAtTime(target, now + rampSec);
        }
        if (this.musicEl) {
          this.musicEl.volume = 1;
        }
      } else if (this.musicEl) {
        this.musicEl.volume = Math.max(0, Math.min(1, target));
      }
    }

    startMusic() {
      this.unlockNow();
      const audio = this.ensureMusicElement();
      const track = this.musicTracks[this.musicIndex];
      if (!audio.src || !audio.src.endsWith(track.src)) {
        audio.src = track.src;
        audio.load();
      }
      audio.loop = true;
      this.ensureMusicGraph();
      this.applyMusicGain(0.05);
      this.musicStarted = true;
      if (!this.musicSuspended) {
        try {
          const p = audio.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (_) {
          // ignore
        }
      }
    }

    getMusicStatus() {
      return {
        tracks: this.musicTracks,
        index: this.musicIndex,
        track: this.musicTracks[this.musicIndex],
        volume: this.musicVolume,
        muted: this.musicMuted
      };
    }

    resolveMusicTrackIndex(query) {
      const q = String(query || '').trim().toLowerCase();
      if (!q) return -1;
      if (/^[1-9]\d*$/.test(q)) {
        const num = parseInt(q, 10) - 1;
        return num >= 0 && num < this.musicTracks.length ? num : -1;
      }
      const norm = (s) => s.toLowerCase().replace(/[\s_-]+/g, '');
      const qNorm = norm(q);
      for (let i = 0; i < this.musicTracks.length; i++) {
        if (norm(this.musicTracks[i].id) === qNorm) return i;
      }
      const matches = [];
      for (let i = 0; i < this.musicTracks.length; i++) {
        if (norm(this.musicTracks[i].id).startsWith(qNorm)) {
          matches.push(i);
        }
      }
      return matches.length === 1 ? matches[0] : -1;
    }

    setMusicTrack(query) {
      const idx = this.resolveMusicTrackIndex(query);
      if (idx < 0) return { ok: false };
      this.unlockNow();
      this.musicIndex = idx;
      const track = this.musicTracks[idx];
      const audio = this.ensureMusicElement();
      audio.src = track.src;
      audio.loop = true;
      audio.currentTime = 0;
      audio.load();
      this.ensureMusicGraph();
      this.musicMuted = false;
      this.musicStarted = true;
      this.applyMusicGain(0.04);
      if (!this.musicSuspended) {
        try {
          const p = audio.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (_) {
          // ignore
        }
      }
      return {
        ok: true,
        track,
        volume: this.musicVolume,
        muted: this.musicMuted
      };
    }

    setMusicVolume(rawInput) {
      const cleaned = String(rawInput || '').trim().replace(/%$/, '');
      if (!cleaned) return { ok: false };
      let nextVol;
      if (/^[+-]\d+$/.test(cleaned)) {
        nextVol = this.musicVolume + parseInt(cleaned, 10);
      } else if (/^\d+$/.test(cleaned)) {
        nextVol = parseInt(cleaned, 10);
      } else {
        return { ok: false };
      }
      nextVol = Math.max(0, Math.min(100, nextVol));
      this.musicVolume = nextVol;
      if (nextVol > 0 && this.musicMuted) {
        this.musicMuted = false;
      }
      this.applyMusicGain(0.04);
      return {
        ok: true,
        volume: this.musicVolume,
        muted: this.musicMuted
      };
    }

    setMusicMuted(flag) {
      this.musicMuted = Boolean(flag);
      this.applyMusicGain(0.04);
      return {
        muted: this.musicMuted,
        volume: this.musicVolume
      };
    }

    toggleMusicMute() {
      return this.setMusicMuted(!this.musicMuted);
    }

    suspendMusicForNoSignal() {
      this.musicSuspended = true;
      this.applyMusicGain(0.03);
      if (this.musicEl) {
        try {
          this.musicEl.pause();
        } catch (_) {
          // ignore
        }
      }
    }

    resumeMusicAfterNoSignal() {
      this.musicSuspended = false;
      if (this.musicStarted && this.musicEl) {
        try {
          const p = this.musicEl.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (_) {
          // ignore
        }
      }
      this.applyMusicGain(0.25);
    }
  }

  class NoSignalRenderer {
    constructor(canvasEl) {
      this.canvas = canvasEl;
      this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
      this.w = 420;
      this.h = 236;
      this.off = document.createElement('canvas');
      this.off.width = this.w;
      this.off.height = this.h;
      this.offCtx = this.off.getContext('2d');
      this.imgData = this.offCtx.createImageData(this.w, this.h);
      this.running = false;
      this.rafId = 0;
      this.lastDraw = 0;
      this.bandY = 0;

      if (this.ctx) {
        this.resize();
        window.addEventListener('resize', () => this.resize());
      }
    }

    resize() {
      if (!this.canvas || !this.ctx) return;
      this.canvas.width = window.innerWidth || 1280;
      this.canvas.height = window.innerHeight || 800;
      this.ctx.imageSmoothingEnabled = false;
    }

    start() {
      if (!this.ctx || this.running) return;
      this.resize();
      this.running = true;
      this.lastDraw = 0;
      const tick = (now) => {
        if (!this.running) return;
        if (now - this.lastDraw >= 36) {
          this.lastDraw = now;
          this.drawFrame();
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stop() {
      this.running = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      if (this.ctx) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }

    drawFrame() {
      const w = this.w;
      const h = this.h;
      const data = this.imgData.data;

      this.bandY = (this.bandY + 2.8) % h;
      const lightRow = Math.random() < 0.22 ? ((Math.random() * h) | 0) : -1;
      const darkRow = Math.random() < 0.35 ? ((Math.random() * h) | 0) : -1;

      for (let y = 0; y < h; y++) {
        const inBand = Math.abs(y - this.bandY) < 6;
        const isLightLine = lightRow >= 0 && Math.abs(y - lightRow) <= 1;
        const isDarkLine = darkRow >= 0 && Math.abs(y - darkRow) <= 1;
        const rowOffset = y * w * 4;

        for (let x = 0; x < w; x++) {
          const idx = rowOffset + x * 4;
          const r = Math.random();

          if (isDarkLine && r < 0.72) {
            // Dark dropout line cutting across text
            data[idx] = 0;
            data[idx + 1] = 0;
            data[idx + 2] = 0;
            data[idx + 3] = 155;
          } else if (isLightLine && r < 0.45) {
            data[idx] = 225;
            data[idx + 1] = 225;
            data[idx + 2] = 225;
            data[idx + 3] = 44;
          } else if (r < 0.14) {
            // Light fine analog grain
            const v = 180 + ((Math.random() * 75) | 0);
            data[idx] = v;
            data[idx + 1] = v;
            data[idx + 2] = v;
            data[idx + 3] = inBand ? 46 : (16 + ((Math.random() * 28) | 0));
          } else if (r < 0.32) {
            // Dark speckles overlapping white text
            data[idx] = 0;
            data[idx + 1] = 0;
            data[idx + 2] = 0;
            data[idx + 3] = 22 + ((Math.random() * 52) | 0);
          } else {
            data[idx] = 0;
            data[idx + 1] = 0;
            data[idx + 2] = 0;
            data[idx + 3] = 0;
          }
        }
      }

      this.offCtx.putImageData(this.imgData, 0, 0);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.imageSmoothingEnabled = false;
      this.ctx.drawImage(this.off, 0, 0, this.canvas.width, this.canvas.height);
    }
  }

  const soundEngine = new SoundEngine();

  const enterScreenEl = document.getElementById('enter-screen');
  const enterBtnEl = document.getElementById('enter-btn');
  const brandEl = document.getElementById('brand');
  const brandGlyphEl = document.getElementById('brand-glyph');
  const brandRuleTopEl = document.getElementById('brand-rule-top');
  const brandRuleBottomEl = document.getElementById('brand-rule-bottom');
  const navButtons = Array.from(document.querySelectorAll('.nav-btn'));
  const drawerEl = document.getElementById('drawer');
  const leftOrnamentEl = document.getElementById('left-ornament');
  const centerSpineEl = document.getElementById('center-spine');
  const stageFrameEl = document.getElementById('stage-frame');
  const stageEl = document.getElementById('ascii-stage');
  const stageMetaEl = document.getElementById('stage-meta');
  const stageProgressEl = document.getElementById('stage-progress');
  const paintWrapEl = document.getElementById('paint-wrap');
  const paintCanvasEl = document.getElementById('paint-canvas');
  const paintScanlineEl = document.getElementById('paint-scanline');
  const paintToolbarEl = document.getElementById('paint-toolbar');
  const paintPaletteEl = document.getElementById('paint-palette');
  const paintUndoBtnEl = document.getElementById('paint-undo-btn');
  const paintRedoBtnEl = document.getElementById('paint-redo-btn');
  const paintSizeBtnEl = document.getElementById('paint-size-btn');
  const paintClearBtnEl = document.getElementById('paint-clear-btn');
  const gardenWrapEl = document.getElementById('garden-wrap');
  const gardenDoorEl = document.getElementById('garden-door');
  const gardenDisplayEl = document.getElementById('garden-display');
  const gardenKeys = Array.from(document.querySelectorAll('.garden-key'));
  const stageDecoTopEl = document.getElementById('stage-deco-top');
  const stageDecoBottomEl = document.getElementById('stage-deco-bottom');
  const stageSideLEl = document.getElementById('stage-side-l');
  const stageSideREl = document.getElementById('stage-side-r');
  const railTopEl = document.getElementById('rail-top');
  const railBottomEl = document.getElementById('rail-bottom');
  const corners = Array.from(document.querySelectorAll('.corner'));

  const noSignalScreenEl = document.getElementById('nosignal-screen');
  const noSignalTitleEl = document.getElementById('nosignal-title');
  const noSignalSubEl = document.getElementById('nosignal-sub');
  const noSignalCanvasEl = document.getElementById('nosignal-canvas');
  const noSignalRenderer = new NoSignalRenderer(noSignalCanvasEl);

  let activeSection = null;
  let drawerController = null;
  let entered = false;
  let introFinished = false;
  let metaReady = false;
  let ambientStarted = false;

  let consoleHistory = [];
  let historyIndex = -1;
  let awaitingPassword = false;

  let noSignalActive = false;
  let canExitNoSignal = false;
  let exitingNoSignal = false;
  let noSignalTimers = [];

  let latestEngineState = {
    index: 0,
    total: 6,
    name: 'CUBE',
    remainingMs: 10000,
    timerFrozen: false,
    isGlitching: false,
    glitchText: 'CUBE'
  };

  function sleep(ms, signal) {
    return new Promise((resolve) => {
      if (signal && signal.aborted) {
        resolve(false);
        return;
      }
      const timer = setTimeout(() => {
        if (signal) signal.removeEventListener('abort', onAbort);
        resolve(true);
      }, ms);
      function onAbort() {
        clearTimeout(timer);
        resolve(false);
      }
      if (signal) {
        signal.addEventListener('abort', onAbort, { once: true });
      }
    });
  }

  async function typeText(el, text, options = {}) {
    const { charDelay = 24, cursor = true, signal = null, sound = false } = options;
    el.textContent = '';
    if (cursor) el.classList.add('typing-cursor');

    for (let i = 0; i < text.length; i++) {
      if (signal && signal.aborted) {
        el.classList.remove('typing-cursor');
        return false;
      }
      const ch = text[i];
      el.textContent += ch;
      if (sound && ch.trim() !== '') {
        soundEngine.playType();
      }
      const ok = await sleep(charDelay, signal);
      if (!ok) {
        el.classList.remove('typing-cursor');
        return false;
      }
    }

    if (cursor) el.classList.remove('typing-cursor');
    return true;
  }

  function formatMetaText(state) {
    const idxStr = String(state.index + 1).padStart(2, '0');
    const totStr = String(state.total).padStart(2, '0');
    if (state.isGlitching) {
      return `[${idxStr}/${totStr}] ${state.glitchText}`;
    }
    const sec = Math.max(0, Math.ceil(state.remainingMs / 1000));
    const secStr = String(sec).padStart(2, '0');
    if (state.timerFrozen) {
      return `[${idxStr}/${totStr}] ${state.name}  [|| ${secStr}s]`;
    }
    return `[${idxStr}/${totStr}] ${state.name}  [${secStr}s]`;
  }

  function formatProgressBar(state) {
    const slots = 12;
    if (state.isGlitching) {
      let inner = '';
      for (let i = 0; i < slots; i++) {
        inner += GLITCH_BAR_CHARS[(Math.random() * GLITCH_BAR_CHARS.length) | 0];
      }
      return `[${inner}]`;
    }
    const ratio = Math.max(0, Math.min(1, state.remainingMs / 10000));
    const filled = Math.round(ratio * slots);
    const fillChar = state.timerFrozen ? '=' : '#';
    return `[${fillChar.repeat(filled)}${'.'.repeat(slots - filled)}]`;
  }

  function renderStageMeta(state) {
    latestEngineState = state;
    if (!metaReady) return;
    const isGlitch = Boolean(state.isGlitching);
    const isFrozen = Boolean(state.timerFrozen && !isGlitch);
    stageMetaEl.classList.toggle('is-glitching', isGlitch);
    stageProgressEl.classList.toggle('is-glitching', isGlitch);
    stageMetaEl.classList.toggle('is-frozen', isFrozen);
    stageProgressEl.classList.toggle('is-frozen', isFrozen);
    stageMetaEl.textContent = formatMetaText(state);
    stageProgressEl.textContent = formatProgressBar(state);
  }

  const engine = new window.AsciiPolyhedronEngine(stageEl, {
    holdDuration: 10000,
    glitchDuration: 750,
    onStateUpdate: renderStageMeta,
    onIntroTick: () => soundEngine.playType(55)
  });
  latestEngineState.total = engine.shapes.length;

  const particleField = window.AsciiParticleField
    ? new window.AsciiParticleField(document.getElementById('bg-particles'))
    : null;

  const physicsCube = window.AsciiPhysicsCube
    ? new window.AsciiPhysicsCube(document.getElementById('physics-cube'), {
        onBounce: (speed) => soundEngine.playBounce(speed),
        onHitCheck: (cubeBox, speed) => {
          if (!catVisible || !catEl || catEl.hidden || speed <= 60) return false;
          const cr = catEl.getBoundingClientRect();
          const overlaps =
            cubeBox.right >= cr.left &&
            cubeBox.left <= cr.right &&
            cubeBox.bottom >= cr.top &&
            cubeBox.top <= cr.bottom;
          if (!overlaps) return false;
          return squishCat();
        }
      })
    : null;

  function boxesOverlap(a, b, pad = 0) {
    return (
      a.right + pad >= b.left &&
      a.left - pad <= b.right &&
      a.bottom + pad >= b.top &&
      a.top - pad <= b.bottom
    );
  }

  const STICKMAN_CHARS = 'asdfghjklqwertyuiopzxcvbnm0123456789!?.@#$%&*_-/';
  const stickmanButtonCooldowns = new WeakMap();
  let stickmanLastClickTime = 0;
  let stickmanScribbleCount = 0;

  const stickman = window.AsciiStickman
    ? new window.AsciiStickman(document.getElementById('ascii-stickman'), {
        onBounce: (speed) => soundEngine.playBounce(speed),
        onGrabInteract: (box) => {
          if (
            paintActive &&
            paintController &&
            paintCanvasEl &&
            paintWrapEl &&
            !paintWrapEl.hidden &&
            !paintWrapEl.classList.contains('is-animating')
          ) {
            const cr = paintCanvasEl.getBoundingClientRect();
            if (cr.width > 0 && cr.height > 0 && boxesOverlap(box, cr, 10)) {
              const px = Math.max(cr.left + 2, Math.min(cr.right - 2, box.cx));
              const py = Math.max(cr.top + 2, Math.min(cr.bottom - 2, box.cy));
              paintController.scribbleNearClient(px, py);
              stickmanScribbleCount += 1;
              if (stickmanScribbleCount % 3 === 0) {
                soundEngine.playType(70);
              }
              if (stickmanScribbleCount % 10 === 0) {
                paintController.commitStickmanStroke();
              }
              return { type: 'paint', dir: px >= box.cx ? 1 : -1, cooldown: 0.075 };
            }
          }

          const inputEl = document.getElementById('console-input');
          if (inputEl && inputEl.offsetParent !== null) {
            const formEl = inputEl.closest('.console-form');
            const ir = (formEl || inputEl).getBoundingClientRect();
            if (ir.width > 0 && ir.height > 0 && boxesOverlap(box, ir, 26)) {
              const count = Math.random() < 0.35 ? 2 : 1;
              let added = '';
              for (let i = 0; i < count; i++) {
                added += STICKMAN_CHARS[(Math.random() * STICKMAN_CHARS.length) | 0];
              }
              const nextVal = inputEl.value + added;
              inputEl.value = nextVal.length > 48 ? nextVal.slice(-48) : nextVal;
              soundEngine.playType(25);
              const rectCx = ir.left + ir.width * 0.5;
              return { type: 'type', dir: rectCx >= box.cx ? 1 : -1, cooldown: 0.13 + Math.random() * 0.09 };
            }
          }

          const now = performance.now();
          if (now - stickmanLastClickTime >= 520) {
            const candidates = document.querySelectorAll(
              '.nav-btn, #stage-meta, #stage-progress, #ascii-cat, .paint-swatch, .paint-btn, .garden-key'
            );
            let bestTarget = null;
            let bestDist = Infinity;
            let bestCx = box.cx;

            for (const el of candidates) {
              if (el.disabled || el.offsetParent === null) continue;
              const lastHit = stickmanButtonCooldowns.get(el) || 0;
              if (now - lastHit < 1100) continue;
              const rect = el.getBoundingClientRect();
              if (rect.width <= 0 || rect.height <= 0) continue;
              if (!boxesOverlap(box, rect, 24)) continue;
              const rcx = rect.left + rect.width * 0.5;
              const rcy = rect.top + rect.height * 0.5;
              const dist = Math.hypot(rcx - box.cx, rcy - box.cy);
              if (dist < bestDist) {
                bestDist = dist;
                bestTarget = el;
                bestCx = rcx;
              }
            }

            if (bestTarget) {
              stickmanLastClickTime = now;
              stickmanButtonCooldowns.set(bestTarget, now);
              bestTarget.click();
              return { type: 'click', dir: bestCx >= box.cx ? 1 : -1, cooldown: 0.55 + Math.random() * 0.3 };
            }
          }

          return null;
        },
        onGrabEnd: () => {
          if (paintController) {
            paintController.commitStickmanStroke();
          }
        },
        onDropSword: () => {
          if (sword && sword.heldByStickman) {
            sword.detachFromStickman(stickman.vx * 0.4, -140);
          }
        },
        onLineDisappearTick: () => {
          soundEngine.playType(45);
        },
        onStep: () => {
          resolveCubeStickmanCollision();
        }
      })
    : null;

  let cubeStickmanHitCooldownUntil = 0;

  function resolveCubeStickmanCollision() {
    if (!physicsCube || !physicsCube.active || !stickman || !stickman.active || stickman.dying) {
      return;
    }
    const cubeBox = physicsCube.getHitBox();
    const stickBox = stickman.getBox();
    if (!boxesOverlap(cubeBox, stickBox, 0)) return;

    const now = performance.now();
    const cubeVx = physicsCube.dragging ? physicsCube.dragVx : physicsCube.vx;
    const cubeVy = physicsCube.dragging ? physicsCube.dragVy : physicsCube.vy;
    const cubeSpeed = Math.hypot(cubeVx, cubeVy);
    const stickSpeed = Math.hypot(stickman.vx, stickman.vy);

    const overlapLeft = stickBox.right - cubeBox.left;
    const overlapRight = cubeBox.right - stickBox.left;
    const overlapTop = stickBox.bottom - cubeBox.top;
    const overlapBottom = cubeBox.bottom - stickBox.top;
    const minX = overlapLeft < overlapRight ? -overlapLeft : overlapRight;
    const minY = overlapTop < overlapBottom ? -overlapTop : overlapBottom;

    if (Math.abs(minX) <= Math.abs(minY)) {
      stickman.x += minX;
    } else {
      stickman.y += minY;
      if (minY < 0 && stickman.vy >= 0) {
        stickman.vy = -120;
        stickman.grounded = false;
      } else if (minY > 0 && stickman.vy < 0) {
        stickman.vy = Math.abs(stickman.vy) * 0.3;
      }
    }

    const dx = stickBox.cx - cubeBox.cx;
    if (cubeSpeed > 140) {
      if (now >= cubeStickmanHitCooldownUntil) {
        cubeStickmanHitCooldownUntil = now + 220;
        const knockVx = Math.max(-1100, Math.min(1100, cubeVx * 0.85 + Math.sign(dx || 1) * 280));
        const knockVy = Math.min(-240, cubeVy * 0.5 - 180);
        stickman.knockBack(knockVx, knockVy);
        if (!physicsCube.dragging) {
          physicsCube.vx *= -0.45;
          physicsCube.vy = Math.min(physicsCube.vy, -120);
        }
        soundEngine.playBounce(cubeSpeed * 0.65);
      }
    } else if (stickSpeed > 220) {
      if (now >= cubeStickmanHitCooldownUntil) {
        cubeStickmanHitCooldownUntil = now + 220;
        physicsCube.vx += stickman.vx * 0.65;
        physicsCube.vy += stickman.vy * 0.45 - 80;
        physicsCube.spinY = physicsCube.vx * 0.012;
        stickman.vx *= -0.45;
        stickman.vy = -130;
        stickman.grounded = false;
        soundEngine.playBounce(stickSpeed * 0.55);
      }
    } else {
      const pushDir = stickman.facing || Math.sign(dx || 1) || 1;
      physicsCube.vx += pushDir * 90;
      physicsCube.spinY = physicsCube.vx * 0.015;
      if (Math.abs(minX) <= Math.abs(minY)) {
        stickman.facing = minX < 0 ? -1 : 1;
        stickman.vx = stickman.facing * 50;
      }
    }
    stickman.applyTransform();
  }

  function segmentIntersectsBox(x0, y0, x1, y1, box, pad = 0) {
    const left = box.left - pad;
    const right = box.right + pad;
    const top = box.top - pad;
    const bottom = box.bottom + pad;
    const dx = x1 - x0;
    const dy = y1 - y0;
    let t0 = 0;
    let t1 = 1;
    const checks = [
      [-dx, x0 - left],
      [dx, right - x0],
      [-dy, y0 - top],
      [dy, bottom - y0]
    ];
    for (const [p, q] of checks) {
      if (Math.abs(p) < 1e-6) {
        if (q < 0) return false;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return false;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return false;
          if (r < t1) t1 = r;
        }
      }
    }
    return t0 <= t1;
  }

  const sword = window.AsciiSword
    ? new window.AsciiSword(document.getElementById('ascii-sword'), {
        onStick: (speed, stuckEl, ivx, ivy) => {
          soundEngine.playBounce(Math.min(900, speed * 0.8));
          if (stuckEl && stuckEl.id === 'dream-diary' && dreamDiary && dreamDiary.active) {
            dreamDiary.applyImpulse((ivx || 0) * 0.25, (ivy || 0) * 0.25);
          }
        },
        onBounce: (speed) => soundEngine.playBounce(speed * 0.5),
        onSnatchFromStickman: () => {
          if (stickman) {
            stickman.dropSword(false);
          }
        },
        getStickTargets: () => {
          const targets = [];
          const els = document.querySelectorAll(
            '.nav-btn, #stage-meta, #stage-progress, .paint-btn, .paint-swatch, #dream-diary'
          );
          for (const el of els) {
            if (el.hidden || el.offsetParent === null) continue;
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              targets.push({ el, rect });
            }
          }
          return targets;
        },
        onStep: () => {
          if (!sword || !sword.active) return;
          if (sword.heldByStickman) {
            if (!stickman || !stickman.active || stickman.dying || !stickman.holdingSword) {
              sword.detachFromStickman(0, -80);
              return;
            }
            const sb = stickman.getBox();
            const tilt = Math.max(-0.12, Math.min(0.12, stickman.vx * 0.0004));
            sword.setStickmanPose(sb.cx, sb.top - 6, tilt);
            return;
          }

          if (!stickman || !stickman.active || stickman.dying) return;
          const sb = stickman.getBox();
          const guard = sword.getGuard();
          const tip = sword.getTip();

          if (sword.dragging && sword.grabMode === 'handle' && sword.tipSpeed > 150) {
            if (segmentIntersectsBox(guard.x, guard.y, tip.x, tip.y, sb, 6)) {
              soundEngine.playBounce(520);
              stickman.startLineDisappear();
              return;
            }
          }

          if (sword.dragging && sword.grabMode === 'blade' && !stickman.holdingSword) {
            const dist = Math.hypot(sword.cx - sb.cx, sword.cy - sb.cy);
            if (segmentIntersectsBox(guard.x, guard.y, tip.x, tip.y, sb, 18) || dist < 56) {
              sword.attachToStickman();
              stickman.pickUpSword();
              soundEngine.playClick();
              return;
            }
          }

          if (sword.isNearFloor() && !stickman.holdingSword && !stickman.dragging) {
            stickman.noticeSword(sword.cx);
            if (
              stickman.aiState === 'sword_chase' &&
              stickman.grounded &&
              Math.abs(sb.cx - sword.cx) < 40
            ) {
              sword.attachToStickman();
              stickman.pickUpSword();
              soundEngine.playClick();
            }
          } else {
            stickman.cancelSwordChase();
          }
        }
      })
    : null;

  const DIARY_STICKMAN_SEQ = '6174 ';
  let diaryStickmanIdx = 0;
  let diaryStickmanTypeTimer = 0;
  let cubeDiaryHitCooldownUntil = 0;

  const dreamDiary = window.AsciiDreamDiary
    ? new window.AsciiDreamDiary(
        document.getElementById('dream-diary'),
        document.getElementById('dream-diary-input'),
        document.getElementById('dream-diary-close'),
        {
          onType: () => soundEngine.playType(25),
          onClose: () => soundEngine.playClick(),
          onStep: (dt) => {
            resolveCubeDiaryCollision();
            updateStickmanDiaryTyping(dt);
          }
        }
      )
    : null;

  function resolveCubeDiaryCollision() {
    if (!physicsCube || !physicsCube.active || !dreamDiary || !dreamDiary.active) return;
    const cubeBox = physicsCube.getHitBox();
    const diaryBox = dreamDiary.getBox();
    if (!boxesOverlap(cubeBox, diaryBox, 0)) return;

    const now = performance.now();
    const cubeVx = physicsCube.dragging ? physicsCube.dragVx : physicsCube.vx;
    const cubeVy = physicsCube.dragging ? physicsCube.dragVy : physicsCube.vy;
    const speed = Math.hypot(cubeVx, cubeVy);

    const overlapLeft = cubeBox.right - diaryBox.left;
    const overlapRight = diaryBox.right - cubeBox.left;
    const overlapTop = cubeBox.bottom - diaryBox.top;
    const overlapBottom = diaryBox.bottom - cubeBox.top;
    const minX = overlapLeft < overlapRight ? -overlapLeft : overlapRight;
    const minY = overlapTop < overlapBottom ? -overlapTop : overlapBottom;

    if (physicsCube.dragging) {
      if (Math.abs(minX) <= Math.abs(minY)) {
        dreamDiary.x -= minX;
      } else {
        dreamDiary.y -= minY;
      }
      dreamDiary.applyTransform();
    } else {
      if (Math.abs(minX) <= Math.abs(minY)) {
        physicsCube.x += minX;
        physicsCube.vx = -physicsCube.vx * 0.68;
      } else {
        physicsCube.y += minY;
        physicsCube.vy = -physicsCube.vy * 0.68;
      }
      physicsCube.spinY = physicsCube.vx * 0.012;
      physicsCube.applyTransform();
    }

    if (now >= cubeDiaryHitCooldownUntil) {
      cubeDiaryHitCooldownUntil = now + 180;
      const impX = cubeVx * 0.32 + (Math.abs(minX) <= Math.abs(minY) ? -Math.sign(minX) * 70 : 0);
      const impY = cubeVy * 0.32 + (Math.abs(minY) < Math.abs(minX) ? -Math.sign(minY) * 70 : 0);
      dreamDiary.applyImpulse(impX, impY);
      if (speed > 70) {
        soundEngine.playBounce(speed * 0.65);
      }
    }
  }

  function updateStickmanDiaryTyping(dt) {
    if (!dreamDiary || !dreamDiary.active || !stickman || !stickman.active || stickman.dying) {
      return;
    }
    if (dreamDiary.isFull()) return;
    const stickBox = stickman.getBox();
    const diaryBox = dreamDiary.getBox();
    if (!boxesOverlap(stickBox, diaryBox, 10)) return;

    diaryStickmanTypeTimer -= dt;
    if (diaryStickmanTypeTimer <= 0) {
      const ch = DIARY_STICKMAN_SEQ[diaryStickmanIdx];
      if (dreamDiary.appendChar(ch)) {
        diaryStickmanIdx = (diaryStickmanIdx + 1) % DIARY_STICKMAN_SEQ.length;
        soundEngine.playType(25);
        stickman.triggerInteractPose(diaryBox.cx >= stickBox.cx ? 1 : -1, 0.14);
      }
      diaryStickmanTypeTimer = 0.085;
    }
  }

  const CAT_IDLE = [
    '  ／l、',
    '（ﾟ､ ｡ ７',
    '  l、 ~ヽ',
    '  じし_,)ノ'
  ].join('\n');

  const CAT_PET = [
    '  ／l、 ♡',
    '（ˋ  - ７',
    '  l、 ~ヽ',
    '  じし_,)ノ'
  ].join('\n');

  const catEl = document.getElementById('ascii-cat');
  let catVisible = false;
  let catPetTimer = 0;
  let catHideTimer = 0;
  let catSquishTimer = 0;
  let catSquishCooldownUntil = 0;
  let catTypeController = null;

  function squishCat() {
    if (!catVisible || !catEl) return false;
    const now = performance.now();
    if (now < catSquishCooldownUntil) return false;
    catSquishCooldownUntil = now + 900;
    clearTimeout(catSquishTimer);
    soundEngine.playSquish();
    catEl.classList.remove('is-petted');
    catEl.classList.add('is-squished');
    catSquishTimer = setTimeout(() => {
      if (catEl) {
        catEl.classList.remove('is-squished');
      }
    }, 1100);
    return true;
  }

  async function toggleCat() {
    if (!catEl) return false;
    if (catTypeController) {
      catTypeController.abort();
      catTypeController = null;
    }
    clearTimeout(catPetTimer);
    clearTimeout(catHideTimer);
    clearTimeout(catSquishTimer);

    if (catVisible) {
      catVisible = false;
      catEl.classList.remove('is-visible', 'is-petted', 'is-squished');
      catHideTimer = setTimeout(() => {
        if (!catVisible) {
          catEl.hidden = true;
          catEl.textContent = '';
        }
      }, 280);
      return false;
    }

    catVisible = true;
    catEl.classList.remove('is-petted');
    catEl.textContent = '';
    catEl.hidden = false;
    requestAnimationFrame(() => {
      if (catVisible) catEl.classList.add('is-visible');
    });

    catTypeController = new AbortController();
    await typeText(catEl, CAT_IDLE, {
      charDelay: 18,
      cursor: false,
      signal: catTypeController.signal,
      sound: true
    });
    return true;
  }

  if (catEl) {
    catEl.addEventListener('click', () => {
      if (!catVisible) return;
      if (catTypeController) {
        catTypeController.abort();
        catTypeController = null;
      }
      clearTimeout(catPetTimer);
      soundEngine.playMeow();
      catEl.textContent = CAT_PET;
      catEl.classList.add('is-petted');
      catPetTimer = setTimeout(() => {
        if (catVisible) {
          catEl.textContent = CAT_IDLE;
          catEl.classList.remove('is-petted');
        }
      }, 380);
    });
  }

  let noclipActive = false;
  function triggerNoclip() {
    if (noclipActive) return;
    noclipActive = true;
    document.body.classList.add('is-noclip-active');
    const targets = Array.from(
      document.querySelectorAll(
        '.brand-row, .ascii-rule, .nav-btn, .drawer, .left-ornament, .center-spine, .stage-wrap'
      )
    );

    // Phase 1: shake in place for 650ms
    for (const el of targets) {
      el.classList.remove('noclip-returning', 'noclip-falling');
      el.style.transitionDelay = '';
      el.style.transform = '';
      el.classList.add('noclip-shaking');
    }

    // Phase 2: commit starting transform, then fall past the bottom edge for 8 seconds
    setTimeout(() => {
      const fallDist = (window.innerHeight || 900) + 420;
      for (const el of targets) {
        el.classList.remove('noclip-shaking');
        el.style.transform = 'translate(0px, 0px) rotate(0deg)';
        el.classList.add('noclip-falling');
      }
      // Force layout/style commit before setting target off-screen transform
      void document.body.offsetHeight;

      requestAnimationFrame(() => {
        for (const el of targets) {
          const dx = Math.round((Math.random() - 0.5) * 140);
          const dy = Math.round(fallDist + Math.random() * 260);
          const rot = Math.round((Math.random() - 0.5) * 40);
          el.style.transitionDelay = `${Math.round(Math.random() * 140)}ms`;
          el.style.transform = `translate(${dx}px, ${dy}px) rotate(${rot}deg)`;
        }
      });

      // Phase 3: smoothly return after 8 seconds off-screen
      setTimeout(() => {
        for (const el of targets) {
          el.classList.remove('noclip-falling');
          el.style.transitionDelay = '';
          el.classList.add('noclip-returning');
        }
        void document.body.offsetHeight;

        requestAnimationFrame(() => {
          for (const el of targets) {
            el.style.transform = '';
          }
        });

        setTimeout(() => {
          for (const el of targets) {
            el.classList.remove('noclip-returning');
          }
          document.body.classList.remove('is-noclip-active');
          noclipActive = false;
        }, 650);
      }, 8000);
    }, 650);
  }

  function clearNoSignalTimers() {
    for (const id of noSignalTimers) {
      clearTimeout(id);
    }
    noSignalTimers = [];
  }

  function triggerNoSignalSequence(mode = 'avoid') {
    if (noSignalActive || !noSignalScreenEl) return;
    const isGarden = mode === 'garden';
    noSignalActive = true;
    canExitNoSignal = false;
    exitingNoSignal = false;
    clearNoSignalTimers();

    if (drawerController) {
      drawerController.abort();
      drawerController = null;
    }

    const inputEl = document.getElementById('console-input');
    if (inputEl) inputEl.blur();

    soundEngine.playClick();
    soundEngine.muted = true;
    soundEngine.suspendMusicForNoSignal();

    if (isGarden) {
      noSignalScreenEl.classList.add('is-garden');
      noSignalScreenEl.setAttribute('aria-label', 'you came too early');
      if (noSignalTitleEl) {
        noSignalTitleEl.textContent = 'you came too early';
        noSignalTitleEl.dataset.text = 'you came too early';
      }
      if (noSignalSubEl) {
        noSignalSubEl.hidden = true;
      }
    } else {
      noSignalScreenEl.classList.remove('is-garden');
      noSignalScreenEl.setAttribute('aria-label', 'No signal');
      if (noSignalTitleEl) {
        noSignalTitleEl.textContent = 'NO SIGNAL';
        noSignalTitleEl.dataset.text = 'NO SIGNAL';
      }
      if (noSignalSubEl) {
        noSignalSubEl.textContent = '无信号';
        noSignalSubEl.dataset.text = '无信号';
        noSignalSubEl.hidden = false;
      }
    }

    noSignalScreenEl.hidden = false;
    noSignalScreenEl.classList.remove('can-exit', 'is-active');
    noSignalScreenEl.classList.add('is-blackout');

    // 1 second of total darkness and silence
    const blackoutTimer = setTimeout(() => {
      if (!noSignalActive || exitingNoSignal) return;
      noSignalScreenEl.classList.remove('is-blackout');
      noSignalScreenEl.classList.add('is-active');
      noSignalRenderer.start();
      soundEngine.startNoSignalLoop(isGarden ? 'garden' : 'nosignal');

      // Lock return for 5 seconds
      const unlockTimer = setTimeout(() => {
        if (!noSignalActive || exitingNoSignal) return;
        canExitNoSignal = true;
        noSignalScreenEl.classList.add('can-exit');
      }, 5000);
      noSignalTimers.push(unlockTimer);
    }, 1000);

    noSignalTimers.push(blackoutTimer);
  }

  function exitNoSignalSequence() {
    if (!noSignalActive || !canExitNoSignal || exitingNoSignal) return;
    exitingNoSignal = true;
    canExitNoSignal = false;
    clearNoSignalTimers();

    noSignalRenderer.stop();
    soundEngine.stopNoSignalLoop();
    soundEngine.playClick();

    // 1 second blackout before returning to main screen
    noSignalScreenEl.classList.remove('is-active', 'can-exit');
    noSignalScreenEl.classList.add('is-blackout');

    const exitTimer = setTimeout(() => {
      noSignalScreenEl.classList.remove('is-blackout', 'is-garden');
      noSignalScreenEl.hidden = true;
      soundEngine.muted = false;
      soundEngine.resumeMusicAfterNoSignal();
      noSignalActive = false;
      exitingNoSignal = false;
      awaitingPassword = false;
    }, 1000);

    noSignalTimers.push(exitTimer);
  }

  if (noSignalScreenEl) {
    noSignalScreenEl.addEventListener('click', () => {
      exitNoSignalSequence();
    });
  }

  function updateNavActiveUI() {
    for (const btn of navButtons) {
      const section = btn.dataset.section;
      const item = NAV_ITEMS[section];
      const isActive = section === activeSection;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-expanded', String(isActive));
      if (introFinished && item) {
        btn.querySelector('.nav-prefix').textContent = isActive ? '>>' : '::';
        btn.querySelector('.nav-tail').textContent = isActive ? item.activeTail : item.idleTail;
      }
    }
  }

  function startAmbientAnimations() {
    if (ambientStarted) return;
    ambientStarted = true;

    let glyphIdx = 0;
    brandGlyphEl.textContent = ORNAMENTS.brandGlyphFrames[0];
    setInterval(() => {
      glyphIdx = (glyphIdx + 1) % ORNAMENTS.brandGlyphFrames.length;
      brandGlyphEl.textContent = ORNAMENTS.brandGlyphFrames[glyphIdx];
    }, 260);

    let waveIdx = 0;
    railBottomEl.textContent = ORNAMENTS.railBottomFrames[0];
    setInterval(() => {
      waveIdx = (waveIdx + 1) % ORNAMENTS.railBottomFrames.length;
      railBottomEl.textContent = ORNAMENTS.railBottomFrames[waveIdx];
    }, 220);
  }

  function finishNavIntroImmediately() {
    if (introFinished) return;
    introFinished = true;

    corners.forEach((c, idx) => {
      c.classList.remove('typing-cursor');
      c.textContent = ORNAMENTS.corners[idx] || '+';
    });

    railTopEl.textContent = ORNAMENTS.railTop;
    brandRuleTopEl.textContent = ORNAMENTS.brandRuleTop;
    brandRuleBottomEl.textContent = ORNAMENTS.brandRuleBottom;
    leftOrnamentEl.textContent = ORNAMENTS.leftOrnament;
    centerSpineEl.textContent = ORNAMENTS.centerSpine;
    stageDecoTopEl.textContent = ORNAMENTS.stageDecoTop;
    stageDecoBottomEl.textContent = ORNAMENTS.stageDecoBottom;
    stageSideLEl.textContent = ORNAMENTS.stageSide;
    stageSideREl.textContent = ORNAMENTS.stageSide;

    brandEl.classList.remove('typing-cursor');
    brandEl.textContent = SITE_CONFIG.handle;

    for (const btn of navButtons) {
      const section = btn.dataset.section;
      const item = NAV_ITEMS[section];
      const isActive = section === activeSection;
      const indexEl = btn.querySelector('.nav-index');
      const prefixEl = btn.querySelector('.nav-prefix');
      const labelEl = btn.querySelector('.nav-label');
      const tailEl = btn.querySelector('.nav-tail');

      indexEl.classList.remove('typing-cursor');
      prefixEl.classList.remove('typing-cursor');
      labelEl.classList.remove('typing-cursor');
      tailEl.classList.remove('typing-cursor');

      indexEl.textContent = item.index;
      prefixEl.textContent = isActive ? '>>' : '::';
      labelEl.textContent = item.label;
      tailEl.textContent = isActive ? item.activeTail : item.idleTail;
    }

    startAmbientAnimations();
  }

  function appendConsoleLine(logEl, text, className = '') {
    const line = document.createElement('div');
    line.className = className ? `console-line ${className}` : 'console-line';
    line.textContent = text;
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
    return line;
  }

  function attachAsciiScrollbar(logEl, barEl, slots = 9, signal = null) {
    barEl.innerHTML = '';
    const cells = [];
    for (let i = 0; i < slots; i++) {
      const cell = document.createElement('span');
      cell.className = 'ascii-scroll-cell';
      cell.textContent = '|';
      barEl.appendChild(cell);
      cells.push(cell);
    }

    const update = () => {
      const maxScroll = logEl.scrollHeight - logEl.clientHeight;
      if (maxScroll <= 1) {
        barEl.classList.add('is-inactive');
        return;
      }
      barEl.classList.remove('is-inactive');
      const ratio = Math.max(0, Math.min(1, logEl.scrollTop / maxScroll));
      const thumbIdx = Math.round(ratio * (slots - 1));
      for (let i = 0; i < slots; i++) {
        const isThumb = i === thumbIdx;
        cells[i].textContent = isThumb ? 'O' : '|';
        cells[i].classList.toggle('is-thumb', isThumb);
      }
    };

    const scrollToPointer = (clientY) => {
      const maxScroll = logEl.scrollHeight - logEl.clientHeight;
      if (maxScroll <= 1) return;
      const rect = barEl.getBoundingClientRect();
      if (rect.height <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      logEl.scrollTop = ratio * maxScroll;
      update();
    };

    let dragging = false;
    barEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragging = true;
      if (barEl.setPointerCapture) {
        try {
          barEl.setPointerCapture(e.pointerId);
        } catch (_) {
          // ignore
        }
      }
      scrollToPointer(e.clientY);
    });
    barEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      scrollToPointer(e.clientY);
    });
    const stopDrag = () => {
      dragging = false;
    };
    barEl.addEventListener('pointerup', stopDrag);
    barEl.addEventListener('pointercancel', stopDrag);

    logEl.addEventListener('scroll', update, { passive: true });
    const observer = new MutationObserver(update);
    observer.observe(logEl, { childList: true, subtree: true, characterData: true });
    if (signal) {
      signal.addEventListener('abort', () => observer.disconnect(), { once: true });
    }
    update();
  }

  const TOTAL_PASSWORDS = 11;
  const discoveredPasswords = new Set();
  const passCounterEl = document.getElementById('pass-counter');
  let passCounterTimer = 0;

  const nyCountdownEl = document.getElementById('ny-countdown');
  let nyPreviewOverride = null;
  let nyWasActive = false;

  function isCalendarNewYear(now = new Date()) {
    return now.getMonth() === 0 && now.getDate() >= 1 && now.getDate() <= 7;
  }

  function isNewYearEve(now = new Date()) {
    return now.getMonth() === 11 && now.getDate() === 31;
  }

  function computeDaysUntilNewYear(now = new Date()) {
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const nextYearUtc = Date.UTC(now.getFullYear() + 1, 0, 1);
    return Math.max(0, Math.round((nextYearUtc - todayUtc) / 86400000));
  }

  function formatCountdownHMS(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    return `${hrs}:${mins}:${secs}`;
  }

  function updateNewYearCountdown() {
    const now = new Date();
    const nyActive = nyPreviewOverride !== null ? nyPreviewOverride : isCalendarNewYear(now);

    if (nyCountdownEl) {
      if (nyActive) {
        nyCountdownEl.textContent = 'HAPPY NEW YEAR!!';
        nyCountdownEl.classList.add('is-ny-active');
      } else if (isNewYearEve(now)) {
        const nextMidnight = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
        const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
        nyCountdownEl.textContent = `${formatCountdownHMS(diffMs)} UNTIL NEW YEAR!!`;
        nyCountdownEl.classList.remove('is-ny-active');
      } else {
        const days = computeDaysUntilNewYear(now);
        nyCountdownEl.textContent = `${days} ${days === 1 ? 'DAY' : 'DAYS'} UNTIL NEW YEAR!!`;
        nyCountdownEl.classList.remove('is-ny-active');
      }
    }

    if (particleField) {
      particleField.setNewYearMode(nyActive);
      if (nyActive && !nyWasActive && entered) {
        particleField.triggerNewYearBurst();
      }
    }
    nyWasActive = nyActive;
  }

  updateNewYearCountdown();
  setInterval(updateNewYearCountdown, 1000);

  function registerPasswordDiscovery(passKey) {
    if (discoveredPasswords.has(passKey)) return false;
    discoveredPasswords.add(passKey);
    if (passCounterEl) {
      passCounterEl.textContent = `[${discoveredPasswords.size}/${TOTAL_PASSWORDS}]`;
      passCounterEl.classList.add('is-updated');
      clearTimeout(passCounterTimer);
      passCounterTimer = setTimeout(() => {
        if (passCounterEl) passCounterEl.classList.remove('is-updated');
      }, 450);
    }
    soundEngine.playPassUnlock();
    return true;
  }

  function handlePasswordAttempt(rawPass, logEl) {
    const pass = rawPass.trim().toLowerCase();
    if (pass === SECRET_PASSWORD) {
      registerPasswordDiscovery(pass);
      triggerNoSignalSequence();
      return;
    }
    if (pass === 'cubic') {
      if (!registerPasswordDiscovery(pass)) soundEngine.playCommand();
      if (physicsCube) {
        const spawned = physicsCube.toggle();
        appendConsoleLine(logEl, spawned ? 'cubic -> spawned' : 'cubic -> removed');
      }
      return;
    }
    if (pass === 'i_see_you') {
      if (!registerPasswordDiscovery(pass)) soundEngine.playCommand();
      if (paintActive) {
        closePaintImmediate();
      }
      if (gardenActive) {
        closeGardenDoorImmediate();
      }
      stageFrameEl.hidden = false;
      stageMetaEl.hidden = false;
      stageProgressEl.hidden = false;
      engine.resume();
      engine.triggerEyeMode(20000);
      appendConsoleLine(logEl, 'eye -> watching...');
      return;
    }
    if (pass === 'noclip') {
      if (!registerPasswordDiscovery(pass)) soundEngine.playCommand();
      triggerNoclip();
      appendConsoleLine(logEl, 'gravity -> disabled');
      return;
    }
    if (pass === 'rain') {
      if (!registerPasswordDiscovery(pass)) soundEngine.playCommand();
      if (particleField) {
        particleField.triggerRain(5000);
      }
      appendConsoleLine(logEl, 'rain -> 5s');
      return;
    }
    if (pass === 'mewstatic') {
      if (!registerPasswordDiscovery(pass)) soundEngine.playCommand();
      toggleCat().then((spawned) => {
        appendConsoleLine(logEl, spawned ? 'mewstatic -> spawned' : 'mewstatic -> hidden');
      });
      return;
    }
    if (pass === 'mona_lisa') {
      if (!registerPasswordDiscovery(pass)) soundEngine.playCommand();
      const opened = togglePaintCanvas();
      appendConsoleLine(logEl, opened ? 'mona_lisa -> canvas 128x128' : 'mona_lisa -> closed');
      return;
    }
    if (pass === 'humanoidroot') {
      if (!registerPasswordDiscovery(pass)) soundEngine.playCommand();
      if (stickman) {
        const spawned = stickman.toggle();
        appendConsoleLine(logEl, spawned ? 'humanoidroot -> spawned' : 'humanoidroot -> removed');
      }
      return;
    }
    if (pass === 'swordmachine') {
      if (!registerPasswordDiscovery(pass)) soundEngine.playCommand();
      if (sword) {
        const spawned = sword.toggle();
        if (!spawned && stickman) {
          stickman.dropSword(false);
        }
        appendConsoleLine(logEl, spawned ? 'swordmachine -> spawned' : 'swordmachine -> removed');
      }
      return;
    }
    if (pass === 'dream_diary') {
      if (!registerPasswordDiscovery(pass)) soundEngine.playCommand();
      if (dreamDiary) {
        const opened = dreamDiary.toggle();
        appendConsoleLine(logEl, opened ? 'dream_diary -> opened' : 'dream_diary -> closed');
      }
      return;
    }
    if (pass === 'garden_entrance') {
      if (!registerPasswordDiscovery(pass)) soundEngine.playCommand();
      const opened = toggleGardenDoor();
      appendConsoleLine(logEl, opened ? 'garden_entrance -> door appeared' : 'garden_entrance -> closed');
      return;
    }
    soundEngine.playCommand();
    appendConsoleLine(logEl, 'access denied.', 'is-err');
  }

  const PAINT_SHADES = [
    '#080808',
    '#242424',
    '#444444',
    '#686868',
    '#8c8c8c',
    '#b2b2b2',
    '#d8d8d8',
    '#ffffff'
  ];

  class AsciiPaintCanvas {
    constructor(canvasEl, paletteEl, sizeBtnEl, clearBtnEl, undoBtnEl, redoBtnEl) {
      this.canvas = canvasEl;
      this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
      this.paletteEl = paletteEl;
      this.sizeBtnEl = sizeBtnEl;
      this.clearBtnEl = clearBtnEl;
      this.undoBtnEl = undoBtnEl;
      this.redoBtnEl = redoBtnEl;
      this.shades = PAINT_SHADES;
      this.activeShadeIndex = 7;
      this.brushSizes = [1, 2, 4];
      this.brushSizeIdx = 0;
      this.drawing = false;
      this.erasing = false;
      this.strokeDirty = false;
      this.stickmanDirty = false;
      this.lastX = 0;
      this.lastY = 0;
      this.swatchBtns = [];
      this.history = [];
      this.historyIndex = -1;
      this.maxHistory = 50;

      if (this.ctx) {
        this.clear(false, false);
        this.pushSnapshot();
        this.buildPalette();
        this.bindEvents();
      }
    }

    isSameImageData(a, b) {
      if (!a || !b || a.data.length !== b.data.length) return false;
      for (let i = 0; i < a.data.length; i++) {
        if (a.data[i] !== b.data[i]) return false;
      }
      return true;
    }

    pushSnapshot() {
      if (!this.ctx) return;
      const snap = this.ctx.getImageData(0, 0, 128, 128);
      if (this.historyIndex >= 0 && this.isSameImageData(this.history[this.historyIndex], snap)) {
        this.updateHistoryButtons();
        return;
      }
      if (this.historyIndex < this.history.length - 1) {
        this.history = this.history.slice(0, this.historyIndex + 1);
      }
      this.history.push(snap);
      if (this.history.length > this.maxHistory) {
        this.history.shift();
      }
      this.historyIndex = this.history.length - 1;
      this.updateHistoryButtons();
    }

    updateHistoryButtons() {
      if (this.undoBtnEl) {
        this.undoBtnEl.disabled = this.historyIndex <= 0;
      }
      if (this.redoBtnEl) {
        this.redoBtnEl.disabled = this.historyIndex >= this.history.length - 1;
      }
    }

    undo() {
      if (!this.ctx || this.historyIndex <= 0) return false;
      this.historyIndex -= 1;
      this.ctx.putImageData(this.history[this.historyIndex], 0, 0);
      this.updateHistoryButtons();
      soundEngine.playClick();
      return true;
    }

    redo() {
      if (!this.ctx || this.historyIndex >= this.history.length - 1) return false;
      this.historyIndex += 1;
      this.ctx.putImageData(this.history[this.historyIndex], 0, 0);
      this.updateHistoryButtons();
      soundEngine.playClick();
      return true;
    }

    buildPalette() {
      if (!this.paletteEl) return;
      this.paletteEl.innerHTML = '';
      this.swatchBtns = [];
      this.shades.forEach((hex, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'paint-swatch';
        btn.style.backgroundColor = hex;
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-label', `Shade ${idx + 1} of 8`);
        btn.setAttribute('aria-checked', String(idx === this.activeShadeIndex));
        if (idx === this.activeShadeIndex) {
          btn.classList.add('is-active');
        }
        btn.addEventListener('click', () => {
          soundEngine.playClick();
          this.selectShade(idx);
        });
        this.paletteEl.appendChild(btn);
        this.swatchBtns.push(btn);
      });
    }

    selectShade(idx) {
      this.activeShadeIndex = idx;
      this.swatchBtns.forEach((btn, i) => {
        const active = i === idx;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }

    clear(withSound = true, recordHistory = true) {
      if (!this.ctx) return;
      if (withSound) soundEngine.playClick();
      this.ctx.fillStyle = this.shades[0];
      this.ctx.fillRect(0, 0, 128, 128);
      if (recordHistory) {
        this.pushSnapshot();
      }
    }

    toGridCoords(e) {
      const rect = this.canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / (rect.width || 1);
      const ny = (e.clientY - rect.top) / (rect.height || 1);
      return {
        x: Math.max(0, Math.min(127, Math.floor(nx * 128))),
        y: Math.max(0, Math.min(127, Math.floor(ny * 128)))
      };
    }

    plotDot(x, y, color, size) {
      const half = Math.floor(size / 2);
      const sx = Math.max(0, Math.min(128 - size, x - half));
      const sy = Math.max(0, Math.min(128 - size, y - half));
      this.ctx.fillStyle = color;
      this.ctx.fillRect(sx, sy, size, size);
    }

    drawLine(x0, y0, x1, y1, color, size) {
      const dx = Math.abs(x1 - x0);
      const dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      let cx = x0;
      let cy = y0;
      while (true) {
        this.plotDot(cx, cy, color, size);
        if (cx === x1 && cy === y1) break;
        const e2 = err * 2;
        if (e2 > -dy) {
          err -= dy;
          cx += sx;
        }
        if (e2 < dx) {
          err += dx;
          cy += sy;
        }
      }
    }

    scribbleNearClient(clientX, clientY) {
      if (!this.ctx) return;
      const pt = this.toGridCoords({ clientX, clientY });
      const clampCoord = (v) => Math.max(0, Math.min(127, Math.round(v)));
      const x0 = clampCoord(pt.x + (Math.random() - 0.5) * 18);
      const y0 = clampCoord(pt.y + (Math.random() - 0.5) * 18);
      const x1 = clampCoord(x0 + (Math.random() - 0.5) * 16);
      const y1 = clampCoord(y0 + (Math.random() - 0.5) * 16);
      const x2 = clampCoord(x1 + (Math.random() - 0.5) * 14);
      const y2 = clampCoord(y1 + (Math.random() - 0.5) * 14);
      const shadeIdx =
        this.activeShadeIndex >= 2
          ? this.activeShadeIndex
          : 2 + ((Math.random() * (this.shades.length - 2)) | 0);
      const color = this.shades[shadeIdx];
      const size = Math.random() < 0.35 ? 2 : 1;
      this.drawLine(x0, y0, x1, y1, color, size);
      this.drawLine(x1, y1, x2, y2, color, size);
      this.stickmanDirty = true;
    }

    commitStickmanStroke() {
      if (!this.stickmanDirty) return;
      this.stickmanDirty = false;
      this.pushSnapshot();
    }

    bindEvents() {
      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      this.canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.drawing = true;
        this.erasing = e.button === 2;
        this.strokeDirty = true;
        if (this.canvas.setPointerCapture) {
          try {
            this.canvas.setPointerCapture(e.pointerId);
          } catch (_) {
            // ignore
          }
        }
        const pt = this.toGridCoords(e);
        this.lastX = pt.x;
        this.lastY = pt.y;
        const color = this.erasing ? this.shades[0] : this.shades[this.activeShadeIndex];
        const size = this.brushSizes[this.brushSizeIdx];
        this.plotDot(pt.x, pt.y, color, size);
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.drawing) return;
        const pt = this.toGridCoords(e);
        const color = this.erasing ? this.shades[0] : this.shades[this.activeShadeIndex];
        const size = this.brushSizes[this.brushSizeIdx];
        this.drawLine(this.lastX, this.lastY, pt.x, pt.y, color, size);
        this.lastX = pt.x;
        this.lastY = pt.y;
      });

      const stopDraw = () => {
        if (this.drawing && this.strokeDirty) {
          this.drawing = false;
          this.erasing = false;
          this.strokeDirty = false;
          this.pushSnapshot();
        } else {
          this.drawing = false;
          this.erasing = false;
          this.strokeDirty = false;
        }
      };
      this.canvas.addEventListener('pointerup', stopDraw);
      this.canvas.addEventListener('pointercancel', stopDraw);

      if (this.undoBtnEl) {
        this.undoBtnEl.addEventListener('click', () => {
          this.undo();
        });
      }

      if (this.redoBtnEl) {
        this.redoBtnEl.addEventListener('click', () => {
          this.redo();
        });
      }

      if (this.sizeBtnEl) {
        this.sizeBtnEl.addEventListener('click', () => {
          soundEngine.playClick();
          this.brushSizeIdx = (this.brushSizeIdx + 1) % this.brushSizes.length;
          this.sizeBtnEl.textContent = `[${this.brushSizes[this.brushSizeIdx]}px]`;
        });
      }

      if (this.clearBtnEl) {
        this.clearBtnEl.addEventListener('click', () => {
          this.clear(true);
        });
      }
    }
  }

  const paintController = paintCanvasEl
    ? new AsciiPaintCanvas(
        paintCanvasEl,
        paintPaletteEl,
        paintSizeBtnEl,
        paintClearBtnEl,
        paintUndoBtnEl,
        paintRedoBtnEl
      )
    : null;
  let paintActive = false;
  const PAINT_REVEAL_LINES = 16;
  const PAINT_LINE_IN_MS = 32;
  const PAINT_LINE_OUT_MS = 26;
  let paintAnimTimer = 0;
  let paintRevealLine = 0;

  function applyPaintRevealLine(line, showScanline) {
    paintRevealLine = line;
    if (paintCanvasEl) {
      if (line <= 0) {
        paintCanvasEl.style.clipPath = 'inset(0 0 100% 0)';
      } else if (line >= PAINT_REVEAL_LINES) {
        paintCanvasEl.style.clipPath = '';
      } else {
        const bottomPct = ((PAINT_REVEAL_LINES - line) / PAINT_REVEAL_LINES) * 100;
        paintCanvasEl.style.clipPath = `inset(0 0 ${bottomPct}% 0)`;
      }
    }
    if (paintScanlineEl) {
      const visible = showScanline && line > 0 && line < PAINT_REVEAL_LINES;
      paintScanlineEl.classList.toggle('is-active', visible);
      if (visible) {
        paintScanlineEl.style.top = `calc(${(line / PAINT_REVEAL_LINES) * 100}% - 1px)`;
      }
    }
  }

  function finishPaintClose() {
    applyPaintRevealLine(0, false);
    paintWrapEl.classList.remove('is-animating');
    paintWrapEl.hidden = true;
    stageFrameEl.hidden = false;
    stageMetaEl.hidden = false;
    stageProgressEl.hidden = false;
    engine.resume();
  }

  function closePaintImmediate() {
    clearInterval(paintAnimTimer);
    paintAnimTimer = 0;
    paintActive = false;
    applyPaintRevealLine(0, false);
    if (paintToolbarEl) paintToolbarEl.classList.remove('is-visible');
    if (paintWrapEl) {
      paintWrapEl.classList.remove('is-animating');
      paintWrapEl.hidden = true;
    }
  }

  function togglePaintCanvas() {
    if (!paintWrapEl || !stageFrameEl) return false;
    paintActive = !paintActive;
    clearInterval(paintAnimTimer);
    paintAnimTimer = 0;
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (paintActive) {
      if (gardenActive) {
        closeGardenDoorImmediate();
      }
      stageFrameEl.hidden = true;
      stageMetaEl.hidden = true;
      stageProgressEl.hidden = true;
      engine.pause();
      if (paintWrapEl.hidden) {
        applyPaintRevealLine(0, false);
      }
      paintWrapEl.hidden = false;
      if (reduceMotion) {
        applyPaintRevealLine(PAINT_REVEAL_LINES, false);
        paintWrapEl.classList.remove('is-animating');
        if (paintToolbarEl) paintToolbarEl.classList.add('is-visible');
        return paintActive;
      }
      paintWrapEl.classList.add('is-animating');
      if (paintToolbarEl) paintToolbarEl.classList.remove('is-visible');

      paintAnimTimer = setInterval(() => {
        if (!paintActive) return;
        const nextLine = Math.min(PAINT_REVEAL_LINES, paintRevealLine + 1);
        applyPaintRevealLine(nextLine, nextLine < PAINT_REVEAL_LINES);
        soundEngine.playType(45);
        if (nextLine >= PAINT_REVEAL_LINES) {
          clearInterval(paintAnimTimer);
          paintAnimTimer = 0;
          if (paintToolbarEl) paintToolbarEl.classList.add('is-visible');
          paintWrapEl.classList.remove('is-animating');
        }
      }, PAINT_LINE_IN_MS);
    } else {
      if (reduceMotion) {
        if (paintToolbarEl) paintToolbarEl.classList.remove('is-visible');
        finishPaintClose();
        return paintActive;
      }
      paintWrapEl.classList.add('is-animating');
      if (paintToolbarEl) paintToolbarEl.classList.remove('is-visible');
      soundEngine.playType(45);

      paintAnimTimer = setInterval(() => {
        if (paintActive) return;
        const nextLine = Math.max(0, paintRevealLine - 1);
        applyPaintRevealLine(nextLine, nextLine > 0);
        soundEngine.playType(45);
        if (nextLine <= 0) {
          clearInterval(paintAnimTimer);
          paintAnimTimer = 0;
          finishPaintClose();
        }
      }, PAINT_LINE_OUT_MS);
    }
    return paintActive;
  }

  const GARDEN_DOOR_ART = [
    '      .----------------.      ',
    '     / +--------------+ \\     ',
    '    /  |  .--------.  |  \\    ',
    '   |   |  |  ||||  |  |   |   ',
    '   |   |  |  ||||  |  |   |   ',
    '   |   |  |  \'\'\'\'  |  |   |   ',
    '   |   |  +--------+  |   |   ',
    '   |   |              |   |   ',
    '   |   |            o |   |   ',
    '   |   |  .--------.  |   |   ',
    '   |   |  |        |  |   |   ',
    '   |   |  |        |  |   |   ',
    '   |   |  |        |  |   |   ',
    '   |   |  +--------+  |   |   ',
    '===+===+==============+===+==='
  ].join('\n');
  const GARDEN_GLITCH_CHARS = '█▓▒░#@$%&*+=?/:;!|';

  function scrambleAsciiArt(art, ratio) {
    if (ratio <= 0) return art;
    let out = '';
    for (let i = 0; i < art.length; i++) {
      const ch = art[i];
      if (ch === '\n' || ch === ' ') {
        out += ch;
      } else if (Math.random() < ratio) {
        out += GARDEN_GLITCH_CHARS[(Math.random() * GARDEN_GLITCH_CHARS.length) | 0];
      } else {
        out += ch;
      }
    }
    return out;
  }

  let gardenActive = false;
  let gardenCode = '';
  let gardenLocked = false;
  let gardenGlitchTimer = 0;
  let gardenDeniedTimer = 0;

  function renderGardenDisplay() {
    if (!gardenDisplayEl) return;
    gardenDisplayEl.classList.remove('is-denied');
    const slots = [];
    for (let i = 0; i < 4; i++) {
      slots.push(gardenCode[i] !== undefined ? gardenCode[i] : '_');
    }
    gardenDisplayEl.textContent = `[ ${slots.join(' ')} ]`;
  }

  function closeGardenDoorImmediate() {
    clearInterval(gardenGlitchTimer);
    gardenGlitchTimer = 0;
    clearTimeout(gardenDeniedTimer);
    gardenDeniedTimer = 0;
    gardenActive = false;
    gardenCode = '';
    gardenLocked = false;
    renderGardenDisplay();
    if (gardenWrapEl) {
      gardenWrapEl.classList.remove('is-glitching');
      gardenWrapEl.hidden = true;
    }
    if (gardenDoorEl) {
      gardenDoorEl.textContent = '';
    }
  }

  function handleGardenDigit(digit) {
    if (!gardenActive || gardenLocked || noSignalActive) return;
    if (!/^[0-9]$/.test(digit)) return;
    soundEngine.playClick();
    gardenCode += digit;
    renderGardenDisplay();

    if (gardenCode.length >= 4) {
      const enteredCode = gardenCode;
      gardenLocked = true;
      if (enteredCode === '6174') {
        clearTimeout(gardenDeniedTimer);
        gardenDeniedTimer = setTimeout(() => {
          gardenCode = '';
          gardenLocked = false;
          renderGardenDisplay();
          triggerNoSignalSequence('garden');
        }, 220);
      } else {
        soundEngine.playGardenDenied();
        if (gardenDisplayEl) {
          gardenDisplayEl.textContent = 'DENIED';
          gardenDisplayEl.classList.add('is-denied');
        }
        clearTimeout(gardenDeniedTimer);
        gardenDeniedTimer = setTimeout(() => {
          gardenCode = '';
          gardenLocked = false;
          renderGardenDisplay();
        }, 950);
      }
    }
  }

  for (const btn of gardenKeys) {
    btn.addEventListener('click', () => {
      handleGardenDigit(btn.dataset.digit || '');
    });
  }

  function toggleGardenDoor() {
    if (!gardenWrapEl || !gardenDoorEl || !stageFrameEl) return false;
    clearInterval(gardenGlitchTimer);
    gardenGlitchTimer = 0;
    clearTimeout(gardenDeniedTimer);
    gardenDeniedTimer = 0;
    gardenActive = !gardenActive;

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (gardenActive) {
      if (paintActive) {
        closePaintImmediate();
      }
      stageFrameEl.hidden = true;
      stageMetaEl.hidden = true;
      stageProgressEl.hidden = true;
      engine.pause();
      gardenCode = '';
      gardenLocked = false;
      renderGardenDisplay();
      gardenWrapEl.hidden = false;

      if (reduceMotion) {
        gardenDoorEl.textContent = GARDEN_DOOR_ART;
        gardenWrapEl.classList.remove('is-glitching');
        return gardenActive;
      }

      gardenWrapEl.classList.add('is-glitching');
      let step = 0;
      const totalSteps = 12;
      gardenDoorEl.textContent = scrambleAsciiArt(GARDEN_DOOR_ART, 0.92);
      gardenGlitchTimer = setInterval(() => {
        if (!gardenActive) {
          clearInterval(gardenGlitchTimer);
          gardenGlitchTimer = 0;
          return;
        }
        step += 1;
        soundEngine.playType(45);
        if (step >= totalSteps) {
          clearInterval(gardenGlitchTimer);
          gardenGlitchTimer = 0;
          gardenDoorEl.textContent = GARDEN_DOOR_ART;
          gardenWrapEl.classList.remove('is-glitching');
        } else {
          gardenDoorEl.textContent = scrambleAsciiArt(GARDEN_DOOR_ART, 1 - step / totalSteps);
        }
      }, 40);
    } else {
      gardenCode = '';
      gardenLocked = false;
      renderGardenDisplay();

      if (reduceMotion) {
        closeGardenDoorImmediate();
        stageFrameEl.hidden = false;
        stageMetaEl.hidden = false;
        stageProgressEl.hidden = false;
        engine.resume();
        return gardenActive;
      }

      gardenWrapEl.classList.add('is-glitching');
      let step = 0;
      const totalSteps = 8;
      gardenGlitchTimer = setInterval(() => {
        if (gardenActive) {
          clearInterval(gardenGlitchTimer);
          gardenGlitchTimer = 0;
          return;
        }
        step += 1;
        soundEngine.playType(45);
        if (step >= totalSteps) {
          clearInterval(gardenGlitchTimer);
          gardenGlitchTimer = 0;
          closeGardenDoorImmediate();
          stageFrameEl.hidden = false;
          stageMetaEl.hidden = false;
          stageProgressEl.hidden = false;
          engine.resume();
        } else {
          gardenDoorEl.textContent = scrambleAsciiArt(GARDEN_DOOR_ART, 0.15 + (step / totalSteps) * 0.85);
        }
      }, 38);
    }

    return gardenActive;
  }

  function handleConsoleSubmit(rawValue, logEl, promptEl) {
    const trimmed = rawValue.trim();
    if (!trimmed) return;

    if (awaitingPassword) {
      appendConsoleLine(logEl, `pass> ${'*'.repeat(trimmed.length)}`, 'is-dim');
      awaitingPassword = false;
      promptEl.textContent = '>';

      if (trimmed.toLowerCase() === 'cancel') {
        soundEngine.playCommand();
        appendConsoleLine(logEl, 'password prompt cancelled.', 'is-dim');
        return;
      }
      handlePasswordAttempt(trimmed, logEl);
      return;
    }

    consoleHistory.push(trimmed);
    historyIndex = consoleHistory.length;
    appendConsoleLine(logEl, `> ${trimmed}`, 'is-dim');

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');

    if (cmd === '/next' || cmd === 'next' || cmd === '/next_mesh') {
      soundEngine.playCommand();
      engine.triggerNext();
      appendConsoleLine(logEl, 'mesh -> switching...');
    } else if (
      cmd === '/freeze' ||
      cmd === 'freeze' ||
      cmd === '/resume' ||
      cmd === 'resume' ||
      cmd === '/freeze_timer'
    ) {
      soundEngine.playCommand();
      const frozen = engine.toggleTimerFreeze();
      appendConsoleLine(logEl, frozen ? 'timer -> frozen' : 'timer -> resumed');
    } else if (cmd === '/hyperlinks' || cmd === 'hyperlinks' || cmd === '/links') {
      soundEngine.playCommand();
      openSection('hyperlinks');
    } else if (cmd === '/bio' || cmd === 'bio') {
      soundEngine.playCommand();
      openSection('bio');
    } else if (cmd === '/password' || cmd === 'password') {
      if (arg) {
        handlePasswordAttempt(arg, logEl);
      } else {
        soundEngine.playCommand();
        awaitingPassword = true;
        promptEl.textContent = 'pass>';
        appendConsoleLine(logEl, 'enter password:', 'is-dim');
      }
    } else if (cmd === '/music' || cmd === 'music' || cmd === '/track' || cmd === '/tracks') {
      soundEngine.playCommand();
      if (!arg) {
        const st = soundEngine.getMusicStatus();
        const muteNote = st.muted ? ' [muted]' : '';
        appendConsoleLine(logEl, `playing -> ${st.track.id} [${st.volume}%]${muteNote}`);
        st.tracks.forEach((t, i) => {
          const mark = i === st.index ? '*' : ' ';
          appendConsoleLine(logEl, ` ${mark} ${i + 1}. ${t.id}`, 'is-dim');
        });
      } else {
        const res = soundEngine.setMusicTrack(arg);
        if (res.ok) {
          appendConsoleLine(logEl, `music -> ${res.track.id} [${res.volume}%]`);
        } else {
          appendConsoleLine(
            logEl,
            `track not found: ${arg} (${MUSIC_TRACKS.map((t) => t.id).join(', ')})`,
            'is-err'
          );
        }
      }
    } else if (cmd === '/volume' || cmd === 'volume' || cmd === '/vol' || cmd === 'vol') {
      soundEngine.playCommand();
      if (!arg) {
        const st = soundEngine.getMusicStatus();
        const muteNote = st.muted ? ' [muted]' : '';
        appendConsoleLine(logEl, `volume -> ${st.volume}%${muteNote} (/volume 0-100)`);
      } else {
        const res = soundEngine.setMusicVolume(arg);
        if (res.ok) {
          appendConsoleLine(logEl, `volume -> ${res.volume}%`);
        } else {
          appendConsoleLine(logEl, 'invalid volume (use 0-100, e.g. /volume 85)', 'is-err');
        }
      }
    } else if (cmd === '/mute' || cmd === 'mute') {
      soundEngine.playCommand();
      const res = soundEngine.toggleMusicMute();
      appendConsoleLine(logEl, res.muted ? 'music -> muted' : `music -> unmuted [${res.volume}%]`);
    } else if (cmd === '/unmute' || cmd === 'unmute') {
      soundEngine.playCommand();
      const res = soundEngine.setMusicMuted(false);
      appendConsoleLine(logEl, `music -> unmuted [${res.volume}%]`);
    } else if (cmd === '/glow' || cmd === 'glow' || cmd === '/bloom' || cmd === 'bloom') {
      soundEngine.playCommand();
      const isOff = document.body.classList.toggle('is-glow-off');
      appendConsoleLine(logEl, `glow -> ${isOff ? 'off' : 'on'}`);
    } else if (cmd === '/ny' || cmd === 'ny') {
      soundEngine.playCommand();
      const currentlyActive = nyPreviewOverride !== null ? nyPreviewOverride : isCalendarNewYear(new Date());
      nyPreviewOverride = !currentlyActive;
      updateNewYearCountdown();
      appendConsoleLine(logEl, `new year -> ${nyPreviewOverride ? 'on' : 'off'}`);
    } else if (cmd === '/help' || cmd === 'help') {
      soundEngine.playCommand();
      appendConsoleLine(logEl, '/next        -> next 3d mesh', 'is-dim');
      appendConsoleLine(logEl, '/freeze      -> freeze / resume timer', 'is-dim');
      appendConsoleLine(logEl, '/glow        -> toggle crt glow', 'is-dim');
      appendConsoleLine(logEl, '/ny          -> toggle new year mode', 'is-dim');
      appendConsoleLine(logEl, '/music       -> select track', 'is-dim');
      appendConsoleLine(logEl, '/volume <n>  -> set volume (0-100%)', 'is-dim');
      appendConsoleLine(logEl, '/mute        -> mute / unmute music', 'is-dim');
      appendConsoleLine(logEl, '/hyperlinks  -> open hyperlinks', 'is-dim');
      appendConsoleLine(logEl, '/bio         -> open bio', 'is-dim');
      appendConsoleLine(logEl, '/password    -> enter access key', 'is-dim');
      appendConsoleLine(logEl, '/clear       -> clear console', 'is-dim');
    } else if (cmd === '/clear' || cmd === 'clear') {
      soundEngine.playCommand();
      logEl.innerHTML = '';
    } else {
      soundEngine.playCommand();
      appendConsoleLine(logEl, `unknown command: ${cmd} (try /help)`, 'is-err');
    }
  }

  async function openSection(section) {
    if (!introFinished) {
      finishNavIntroImmediately();
    }

    if (drawerController) {
      drawerController.abort();
      drawerController = null;
    }

    if (activeSection === section) {
      activeSection = null;
      awaitingPassword = false;
      updateNavActiveUI();
      drawerEl.hidden = true;
      drawerEl.innerHTML = '';
      return;
    }

    activeSection = section;
    awaitingPassword = false;
    updateNavActiveUI();

    drawerController = new AbortController();
    const { signal } = drawerController;

    drawerEl.hidden = false;
    drawerEl.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'drawer-header';
    const list = document.createElement('div');
    list.className = 'drawer-list';
    drawerEl.appendChild(header);
    drawerEl.appendChild(list);

    const rawTitle = `+-- // ${NAV_ITEMS[section].label.toLowerCase()} `;
    const headerTitle = (rawTitle + '-'.repeat(35)).slice(0, 35) + '+';
    const okHeader = await typeText(header, headerTitle, { charDelay: 12, signal });
    if (!okHeader) return;

    if (section === 'hyperlinks') {
      for (const item of SITE_CONFIG.hyperlinks) {
        const row = document.createElement('div');
        row.className = 'drawer-row';
        const keyEl = document.createElement('span');
        keyEl.className = 'drawer-key';
        const linkEl = document.createElement('a');
        linkEl.className = 'drawer-link';
        linkEl.href = item.url;
        linkEl.target = '_blank';
        linkEl.rel = 'noopener noreferrer';

        row.appendChild(keyEl);
        row.appendChild(linkEl);
        list.appendChild(row);

        const okKey = await typeText(keyEl, `${item.label.padEnd(11, ' ')}->`, {
          charDelay: 14,
          cursor: false,
          signal,
          sound: true
        });
        if (!okKey) return;

        const okLink = await typeText(linkEl, item.display, {
          charDelay: 14,
          cursor: true,
          signal,
          sound: true
        });
        if (!okLink) return;
      }
    } else if (section === 'bio') {
      const row = document.createElement('div');
      row.className = 'drawer-row';
      const valEl = document.createElement('span');
      valEl.className = 'drawer-val';

      row.appendChild(valEl);
      list.appendChild(row);

      const okBio = await typeText(valEl, SITE_CONFIG.bio, {
        charDelay: 16,
        cursor: true,
        signal,
        sound: true
      });
      if (!okBio) return;
    } else if (section === 'console') {
      const bodyEl = document.createElement('div');
      bodyEl.className = 'console-body';

      const logEl = document.createElement('div');
      logEl.className = 'console-log';
      logEl.id = 'console-log';

      const scrollbarEl = document.createElement('div');
      scrollbarEl.className = 'ascii-scrollbar is-inactive';
      scrollbarEl.id = 'console-scrollbar';
      scrollbarEl.setAttribute('aria-hidden', 'true');

      const formEl = document.createElement('form');
      formEl.className = 'console-form';

      const promptEl = document.createElement('span');
      promptEl.className = 'console-prompt';
      promptEl.textContent = '>';

      const inputEl = document.createElement('input');
      inputEl.type = 'text';
      inputEl.id = 'console-input';
      inputEl.className = 'console-input';
      inputEl.autocomplete = 'off';
      inputEl.spellcheck = false;
      inputEl.placeholder = 'type command...';
      inputEl.setAttribute('aria-label', 'Console command input');

      formEl.appendChild(promptEl);
      formEl.appendChild(inputEl);
      bodyEl.appendChild(logEl);
      bodyEl.appendChild(scrollbarEl);
      list.appendChild(bodyEl);
      list.appendChild(formEl);

      attachAsciiScrollbar(logEl, scrollbarEl, 9, signal);

      logEl.addEventListener('click', () => {
        inputEl.focus();
      });

      inputEl.addEventListener('input', () => {
        soundEngine.playType(25);
      });

      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp') {
          if (consoleHistory.length) {
            e.preventDefault();
            historyIndex = Math.max(0, historyIndex - 1);
            inputEl.value = consoleHistory[historyIndex] || '';
          }
        } else if (e.key === 'ArrowDown') {
          if (consoleHistory.length) {
            e.preventDefault();
            historyIndex = Math.min(consoleHistory.length, historyIndex + 1);
            inputEl.value = consoleHistory[historyIndex] || '';
          }
        } else if (e.key === 'Escape') {
          e.stopPropagation();
          if (awaitingPassword) {
            awaitingPassword = false;
            promptEl.textContent = '>';
            inputEl.value = '';
            appendConsoleLine(logEl, 'password prompt cancelled.', 'is-dim');
          } else {
            openSection('console');
          }
        }
      });

      formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = inputEl.value;
        inputEl.value = '';
        handleConsoleSubmit(val, logEl, promptEl);
      });

      const footer = document.createElement('div');
      footer.className = 'drawer-footer';
      drawerEl.appendChild(footer);

      inputEl.focus();

      const helpLines = [
        '/next       -> next 3d mesh',
        '/freeze     -> freeze / resume timer',
        '/glow       -> toggle crt glow',
        '/ny         -> toggle new year mode',
        '/music      -> select track',
        '/volume <n> -> volume (def 70%)',
        '/mute       -> mute / unmute music',
        '/hyperlinks -> open hyperlinks',
        '/bio        -> open bio',
        '/password   -> enter access key',
        '/clear      -> clear console'
      ];

      for (const lineText of helpLines) {
        const lineEl = appendConsoleLine(logEl, '', 'is-dim');
        const okLine = await typeText(lineEl, lineText, {
          charDelay: 9,
          cursor: false,
          signal,
          sound: true
        });
        if (!okLine) return;
      }

      await typeText(footer, ORNAMENTS.drawerRule, {
        charDelay: 7,
        cursor: false,
        signal
      });
      return;
    }

    const footer = document.createElement('div');
    footer.className = 'drawer-footer';
    drawerEl.appendChild(footer);
    await typeText(footer, ORNAMENTS.drawerRule, {
      charDelay: 7,
      cursor: false,
      signal
    });
  }

  for (const btn of navButtons) {
    btn.addEventListener('click', () => {
      soundEngine.playClick();
      openSection(btn.dataset.section);
    });
  }

  stageMetaEl.title = 'Freeze / resume timer (Space)';
  stageProgressEl.title = 'Freeze / resume timer (Space)';
  stageMetaEl.addEventListener('click', () => {
    soundEngine.playClick();
    engine.toggleTimerFreeze();
  });
  stageProgressEl.addEventListener('click', () => {
    soundEngine.playClick();
    engine.toggleTimerFreeze();
  });

  window.addEventListener('keydown', (e) => {
    if (!entered) {
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.code === 'Space' || e.key === 'Enter') e.preventDefault();
        enterSite();
      }
      return;
    }
    if (noSignalActive) {
      if (canExitNoSignal && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.code === 'Space' || e.key === 'Enter') e.preventDefault();
        exitNoSignalSequence();
      }
      return;
    }
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (gardenActive && !gardenLocked && !noSignalActive && e.key === 'Backspace' && gardenCode.length > 0) {
      e.preventDefault();
      gardenCode = gardenCode.slice(0, -1);
      renderGardenDisplay();
      return;
    }
    if (paintActive && paintController && (e.ctrlKey || e.metaKey) && !e.altKey) {
      if (e.code === 'KeyZ') {
        e.preventDefault();
        if (e.shiftKey) {
          paintController.redo();
        } else {
          paintController.undo();
        }
        return;
      }
      if (e.code === 'KeyY') {
        e.preventDefault();
        paintController.redo();
        return;
      }
    }
    if (e.code === 'Space') {
      if (tag === 'BUTTON' || tag === 'A') return;
      e.preventDefault();
      engine.toggleTimerFreeze();
    } else if (e.key === '1') openSection('hyperlinks');
    else if (e.key === '2') openSection('bio');
    else if (e.key === '3') openSection('console');
    else if (e.key === 'm' || e.key === 'M') {
      soundEngine.playClick();
      soundEngine.toggleMusicMute();
    } else if (e.key === 'Escape' && activeSection) openSection(activeSection);
  });

  async function typePerimeterAndFrame() {
    await Promise.all([
      ...corners.map((corner, idx) =>
        typeText(corner, ORNAMENTS.corners[idx], { charDelay: 18, cursor: false })
      ),
      typeText(railTopEl, ORNAMENTS.railTop, { charDelay: 16, cursor: false }),
      typeText(railBottomEl, ORNAMENTS.railBottomFrames[0], { charDelay: 16, cursor: false }),
      typeText(centerSpineEl, ORNAMENTS.centerSpine, { charDelay: 12, cursor: false }),
      typeText(stageDecoTopEl, ORNAMENTS.stageDecoTop, { charDelay: 10, cursor: false }),
      typeText(stageDecoBottomEl, ORNAMENTS.stageDecoBottom, { charDelay: 14, cursor: false }),
      typeText(stageSideLEl, ORNAMENTS.stageSide, { charDelay: 14, cursor: false }),
      typeText(stageSideREl, ORNAMENTS.stageSide, { charDelay: 14, cursor: false })
    ]);
  }

  async function runPageIntro() {
    // 1. Perimeter brackets, rails, spine, and stage frame draw in char-by-char
    const framePromise = typePerimeterAndFrame();

    // 2. Start 3D ASCII Cube char-by-char draw-in
    setTimeout(() => {
      engine.startIntro(1400, async () => {
        await Promise.all([
          typeText(stageMetaEl, formatMetaText(latestEngineState), {
            charDelay: 18,
            cursor: true,
            sound: true
          }),
          typeText(stageProgressEl, formatProgressBar(latestEngineState), {
            charDelay: 18,
            cursor: false
          })
        ]);
        metaReady = true;
        renderStageMeta(latestEngineState);
      });
    }, 300);

    // 3. Brand rules + handle draw char-by-char
    if (!introFinished) {
      await typeText(brandRuleTopEl, ORNAMENTS.brandRuleTop, { charDelay: 8, cursor: false });
    }
    if (!introFinished) {
      await Promise.all([
        typeText(brandEl, SITE_CONFIG.handle, { charDelay: 24, cursor: true, sound: true }),
        typeText(brandGlyphEl, ORNAMENTS.brandGlyphFrames[0], { charDelay: 24, cursor: false })
      ]);
    }
    if (!introFinished) {
      await typeText(brandRuleBottomEl, ORNAMENTS.brandRuleBottom, { charDelay: 8, cursor: false });
    }

    // 4. Three larger left buttons type char-by-char sequentially
    for (const btn of navButtons) {
      if (introFinished) break;
      const section = btn.dataset.section;
      const item = NAV_ITEMS[section];
      const indexEl = btn.querySelector('.nav-index');
      const prefixEl = btn.querySelector('.nav-prefix');
      const labelEl = btn.querySelector('.nav-label');
      const tailEl = btn.querySelector('.nav-tail');

      await typeText(indexEl, item.index, { charDelay: 16, cursor: false });
      if (introFinished) break;
      await typeText(prefixEl, '::', { charDelay: 18, cursor: false });
      if (introFinished) break;
      await typeText(labelEl, item.label, { charDelay: 26, cursor: true, sound: true });
      if (introFinished) break;
      await typeText(tailEl, item.idleTail, { charDelay: 16, cursor: false });
      await sleep(50);
    }

    // 5. Left bottom geometric ornament draws char-by-char
    if (!introFinished) {
      await typeText(leftOrnamentEl, ORNAMENTS.leftOrnament, { charDelay: 7, cursor: false });
    }

    await framePromise;
    introFinished = true;
    updateNavActiveUI();
    startAmbientAnimations();
  }

  function enterSite() {
    if (entered) return;
    entered = true;
    soundEngine.unlockNow();
    soundEngine.playClick();
    soundEngine.startMusic();

    if (enterScreenEl) {
      enterScreenEl.classList.add('is-leaving');
      setTimeout(() => {
        enterScreenEl.hidden = true;
      }, 220);
    }

    if (particleField) {
      particleField.start();
      if (nyWasActive) {
        particleField.triggerNewYearBurst();
      }
    }
    runPageIntro();
  }

  if (enterScreenEl && enterBtnEl) {
    enterScreenEl.addEventListener('click', enterSite);
    enterBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      enterSite();
    });
  } else {
    enterSite();
  }
})();
