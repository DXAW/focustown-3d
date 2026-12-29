'use client';
/**
 * Web Audio API 升级版多轨音乐与白噪音引擎
 * - 6 首带真实旋律动机与丰富和声的治愈系曲目：Lo-Fi / 轻爵士 / 治愈钢琴 / 海风吉他 / 森林八音盒 / 深夜合成器
 * - 6 轨环境白噪音实时合成：雨声 / 咖啡馆人声 / 机械键盘 / 壁炉柴火 / 海浪拍岸 / 列车铁轨节律
 */
import type { AmbientTrack } from '@/stores/useAudioStore';

export interface MusicTrack {
  name: string;
  subtitle: string;
  style: 'lofi' | 'jazz' | 'piano' | 'guitar' | 'musicbox' | 'synth' | 'koto' | 'space' | 'alpine' | 'bossa';
  bpm: number;
  chords: number[][];
  scale: number[]; // 五声/调式旋律音阶（MIDI）
  src?: string;
}

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    name: 'Lo-Fi · 雨夜便利店',
    subtitle: '暖电钢 · 柔和鼓点',
    style: 'lofi',
    bpm: 74,
    chords: [
      [53, 57, 60, 64, 67],
      [52, 55, 59, 62, 67],
      [50, 53, 57, 60, 64],
      [48, 52, 55, 59, 62],
    ],
    scale: [72, 74, 76, 79, 81, 84],
  },
  {
    name: '轻爵士 · 深夜书房',
    subtitle: '行走贝斯 · 爵士刷鼓',
    style: 'jazz',
    bpm: 88,
    chords: [
      [50, 53, 57, 60, 64],
      [55, 59, 62, 65, 69],
      [48, 52, 55, 59, 62],
      [57, 61, 64, 67, 70],
    ],
    scale: [69, 72, 74, 76, 79, 81],
  },
  {
    name: '治愈钢琴 · 窗边星光',
    subtitle: '分解和弦 · 高音独奏',
    style: 'piano',
    bpm: 64,
    chords: [
      [48, 55, 60, 62, 64],
      [45, 52, 57, 60, 64],
      [41, 48, 53, 57, 60],
      [43, 50, 55, 59, 62],
    ],
    scale: [72, 74, 76, 79, 81, 84, 86],
  },
  {
    name: '海风吉他 · 海岸慢车',
    subtitle: '尼龙拨弦 · 黄昏微风',
    style: 'guitar',
    bpm: 78,
    chords: [
      [43, 50, 55, 59, 62],
      [40, 47, 52, 55, 59],
      [48, 52, 55, 59, 62],
      [50, 54, 57, 60, 64],
    ],
    scale: [67, 69, 71, 74, 76, 79],
  },
  {
    name: '森林八音盒 · 树屋书馆',
    subtitle: '清脆钟琴 · 柔和长笛铺底',
    style: 'musicbox',
    bpm: 68,
    chords: [
      [50, 54, 57, 61, 64],
      [47, 54, 57, 61, 62],
      [43, 50, 54, 59, 62],
      [45, 52, 57, 61, 64],
    ],
    scale: [74, 76, 78, 81, 83, 86],
  },
  {
    name: '深夜 Synth · 霓虹微风',
    subtitle: '模拟暖音垫 · 极简律动',
    style: 'synth',
    bpm: 70,
    chords: [
      [45, 52, 57, 59, 60],
      [41, 48, 53, 57, 60],
      [48, 55, 60, 64, 67],
      [43, 50, 55, 59, 62],
    ],
    scale: [69, 72, 74, 76, 79, 81],
  },
  {
    name: '樱花风铃 · 暮色天台',
    subtitle: '和风拨弦 · 晚风铃音',
    style: 'koto',
    bpm: 72,
    chords: [
      [43, 50, 55, 57, 59],
      [42, 49, 54, 57, 61],
      [40, 47, 52, 55, 59],
      [50, 54, 57, 61, 64],
    ],
    scale: [71, 74, 76, 78, 81, 83],
  },
  {
    name: '星海漂流 · 太空舱',
    subtitle: '深空缓释 · 晶莹琶音',
    style: 'space',
    bpm: 58,
    chords: [
      [48, 55, 60, 62, 67],
      [45, 52, 57, 59, 64],
      [41, 48, 53, 57, 62],
      [43, 50, 55, 59, 64],
    ],
    scale: [72, 74, 76, 79, 83, 84, 86],
  },
  {
    name: '雪夜壁炉 · 阿尔卑斯',
    subtitle: '温暖大提琴 · 柔和竖琴',
    style: 'alpine',
    bpm: 62,
    chords: [
      [46, 53, 58, 62, 65], // Bbmaj7
      [43, 50, 55, 58, 62], // Gm7
      [48, 55, 58, 62, 65], // Cm9
      [41, 48, 53, 57, 60], // Fmaj7
    ],
    scale: [70, 72, 74, 77, 79, 82],
  },
  {
    name: '港湾微风 · 灯塔爵士',
    subtitle: 'Bossa Nova · 暖阳吉他',
    style: 'bossa',
    bpm: 96,
    chords: [
      [53, 57, 60, 64, 67], // Fmaj9
      [50, 53, 57, 60, 64], // Dm9
      [55, 59, 62, 65, 69], // G13
      [48, 52, 55, 59, 62], // Cmaj9
    ],
    scale: [72, 74, 76, 79, 81, 84],
  },
];

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  analyser: AnalyserNode | null = null;
  musicBus!: GainNode;
  ambientGains = {} as Record<AmbientTrack, GainNode>;
  ambientLevels: Record<AmbientTrack, number> = {
    rain: 0,
    cafe: 0,
    keyboard: 0,
    fire: 0,
    ocean: 0,
    train: 0,
    crickets: 0,
    chimes: 0,
    snowwind: 0,
    harbor: 0,
  };
  noise!: { white: AudioBuffer; pink: AudioBuffer; brown: AudioBuffer };
  private schedulerId: number | null = null;
  private musicOn = false;
  private track: MusicTrack = MUSIC_TRACKS[0];
  private nextBeatTime = 0;
  private beat = 0;
  private nextKeyTime = 0;
  private nextCrackleTime = 0;
  private nextClinkTime = 0;
  private nextRailTime = 0;
  private nextCricketTime = 0;
  private nextChimeTime = 0;
  private nextHarborTime = 0;
  private audioEl: HTMLAudioElement | null = null;
  private vinyl: AudioBufferSourceNode | null = null;
  private vinylGain!: GainNode;

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.82;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 128;
    this.analyser.smoothingTimeConstant = 0.82;
    this.master.connect(comp).connect(this.analyser).connect(ctx.destination);

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.55;

    // 温暖低通 + 真实立体声木屋空间卷积混响（Convolver Reverb）+ 柔和双延迟
    const warm = ctx.createBiquadFilter();
    warm.type = 'lowpass';
    warm.frequency.value = 3800;

    const reverb = ctx.createConvolver();
    reverb.buffer = this.makeRoomImpulse(2.1, 2.4);
    const revWet = ctx.createGain();
    revWet.gain.value = 0.32;

    const delayL = ctx.createDelay(1.5);
    delayL.delayTime.value = 0.34;
    const delayR = ctx.createDelay(1.5);
    delayR.delayTime.value = 0.48;
    const fb = ctx.createGain();
    fb.gain.value = 0.22;
    const wet = ctx.createGain();
    wet.gain.value = 0.16;

    this.musicBus.connect(warm).connect(this.master);
    warm.connect(reverb).connect(revWet).connect(this.master);
    warm.connect(delayL);
    delayL.connect(fb).connect(delayR).connect(wet).connect(this.master);

    this.noise = { white: this.makeNoise('white'), pink: this.makeNoise('pink'), brown: this.makeNoise('brown') };
    this.buildAmbient();

    this.vinylGain = ctx.createGain();
    this.vinylGain.gain.value = 0;
    this.vinylGain.connect(this.musicBus);

    this.schedulerId = window.setInterval(() => this.schedule(), 55);
    return ctx;
  }

  private makeRoomImpulse(duration: number, decay: number) {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        const w = (Math.random() * 2 - 1) * env;
        lp = lp * 0.65 + w * 0.35; // 暖木吸收高频，混响更柔和不刺耳
        d[i] = lp;
      }
    }
    return buf;
  }

  private makeNoise(kind: 'white' | 'pink' | 'brown') {
    const ctx = this.ctx!;
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'white') d[i] = w * 0.5;
        else if (kind === 'pink') {
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856;
          b4 = 0.55 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.016898;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
          b6 = w * 0.115926;
        } else {
          last = (last + 0.02 * w) / 1.02;
          d[i] = last * 3.5;
        }
      }
    }
    return buf;
  }

  private loopNoise(kind: 'white' | 'pink' | 'brown', dest: AudioNode) {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noise[kind];
    src.loop = true;
    src.loopStart = Math.random();
    src.connect(dest);
    src.start(0, Math.random() * 3);
    return src;
  }

  private buildAmbient() {
    const ctx = this.ctx!;
    const mk = (t: AmbientTrack) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.master);
      this.ambientGains[t] = g;
      return g;
    };

    // 1. 雨声
    const rain = mk('rain');
    const rainHp = ctx.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.value = 350;
    const rainLp = ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 7000;
    rainHp.connect(rainLp).connect(rain);
    this.loopNoise('pink', rainHp);
    const rumble = ctx.createGain();
    rumble.gain.value = 0.45;
    const rumbleLp = ctx.createBiquadFilter();
    rumbleLp.type = 'lowpass';
    rumbleLp.frequency.value = 380;
    rumbleLp.connect(rumble).connect(rain);
    this.loopNoise('brown', rumbleLp);

    // 2. 咖啡馆人声
    const cafe = mk('cafe');
    const murmur = ctx.createBiquadFilter();
    murmur.type = 'bandpass';
    murmur.frequency.value = 520;
    murmur.Q.value = 0.8;
    const murmurAmp = ctx.createGain();
    murmurAmp.gain.value = 0.7;
    murmur.connect(murmurAmp).connect(cafe);
    this.loopNoise('brown', murmur);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.23;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.25;
    lfo.connect(lfoGain).connect(murmurAmp.gain);
    lfo.start();

    // 3. 机械键盘（调度器触发）
    mk('keyboard');

    // 4. 壁炉柴火
    const fire = mk('fire');
    const fireLp = ctx.createBiquadFilter();
    fireLp.type = 'lowpass';
    fireLp.frequency.value = 550;
    const fireG = ctx.createGain();
    fireG.gain.value = 0.8;
    fireLp.connect(fireG).connect(fire);
    this.loopNoise('brown', fireLp);

    // 5. 海浪拍岸（慢速 LFO 调制粉噪+棕噪滤波，模拟潮汐起落）
    const ocean = mk('ocean');
    const oceanLp = ctx.createBiquadFilter();
    oceanLp.type = 'lowpass';
    oceanLp.frequency.value = 900;
    const oceanAmp = ctx.createGain();
    oceanAmp.gain.value = 0.55;
    oceanLp.connect(oceanAmp).connect(ocean);
    this.loopNoise('pink', oceanLp);
    const waveLfo = ctx.createOscillator();
    waveLfo.frequency.value = 0.12; // ~8秒一次海浪
    const waveAmpMod = ctx.createGain();
    waveAmpMod.gain.value = 0.35;
    const waveFreqMod = ctx.createGain();
    waveFreqMod.gain.value = 550;
    waveLfo.connect(waveAmpMod).connect(oceanAmp.gain);
    waveLfo.connect(waveFreqMod).connect(oceanLp.frequency);
    waveLfo.start();

    // 6. 列车铁轨（低频车厢轰鸣 + 调度器「况且况且」节律）
    const train = mk('train');
    const trainLp = ctx.createBiquadFilter();
    trainLp.type = 'lowpass';
    trainLp.frequency.value = 240;
    const trainG = ctx.createGain();
    trainG.gain.value = 0.65;
    trainLp.connect(trainG).connect(train);
    this.loopNoise('brown', trainLp);

    // 7. 夏夜虫鸣 & 8. 清脆风铃
    mk('crickets');
    mk('chimes');

    // 9. 雪山微风（缓慢带通 LFO 风声）
    const snowwind = mk('snowwind');
    const windBp = ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.value = 340;
    windBp.Q.value = 2.4;
    windBp.connect(snowwind);
    this.loopNoise('pink', windBp);
    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.09;
    const windMod = ctx.createGain();
    windMod.gain.value = 180;
    windLfo.connect(windMod).connect(windBp.frequency);
    windLfo.start();

    // 10. 港湾海鸥与远船浮标
    const harbor = mk('harbor');
    const harborLp = ctx.createBiquadFilter();
    harborLp.type = 'lowpass';
    harborLp.frequency.value = 320;
    const harborG = ctx.createGain();
    harborG.gain.value = 0.35;
    harborLp.connect(harborG).connect(harbor);
    this.loopNoise('brown', harborLp);
  }

  setMaster(v: number) {
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
  }

  setAmbient(t: AmbientTrack, v: number) {
    this.ambientLevels[t] = v;
    if (!this.ctx) return;
    const scale = t === 'rain' ? 0.9 : t === 'cafe' ? 1.1 : t === 'ocean' ? 0.95 : t === 'train' ? 0.85 : 0.95;
    this.ambientGains[t].gain.setTargetAtTime(v * v * scale, this.ctx.currentTime, 0.15);
  }

  setMusicVolume(v: number) {
    if (!this.ctx) return;
    this.musicBus.gain.setTargetAtTime(v * 0.95, this.ctx.currentTime, 0.1);
    if (this.audioEl) this.audioEl.volume = v;
  }

  setMusic(on: boolean, track: MusicTrack) {
    const ctx = this.ensure();
    const changed = track !== this.track;
    this.track = track;
    if (on && (!this.musicOn || changed)) {
      this.beat = 0;
      this.nextBeatTime = ctx.currentTime + 0.08;
    }
    this.musicOn = on;
    if (track.src && on) {
      if (!this.audioEl || this.audioEl.src !== track.src) {
        this.audioEl?.pause();
        this.audioEl = new Audio(track.src);
        this.audioEl.loop = true;
        this.audioEl.crossOrigin = 'anonymous';
      }
      void this.audioEl.play().catch(() => undefined);
    } else {
      this.audioEl?.pause();
    }
    if (on && (track.style === 'lofi' || track.style === 'jazz') && !track.src) {
      if (!this.vinyl) {
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2600;
        hp.connect(this.vinylGain);
        this.vinyl = this.loopNoise('white', hp);
      }
      this.vinylGain.gain.setTargetAtTime(0.025, ctx.currentTime, 0.3);
    } else if (this.vinylGain) {
      this.vinylGain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    }
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const ahead = now + 0.25;

    if (this.musicOn && !this.track.src) {
      if (this.nextBeatTime < now - 0.5) this.nextBeatTime = now + 0.05;
      while (this.nextBeatTime < ahead) {
        this.playBeat(this.nextBeatTime, this.beat);
        this.nextBeatTime += 60 / this.track.bpm;
        this.beat++;
      }
    }
    if (this.ambientLevels.keyboard > 0.01) {
      if (this.nextKeyTime < now) this.nextKeyTime = now + 0.05;
      while (this.nextKeyTime < ahead) {
        this.keyClick(this.nextKeyTime);
        this.nextKeyTime += Math.random() < 0.07 ? 0.6 + Math.random() * 1.4 : 0.07 + Math.random() * 0.14;
      }
    }
    if (this.ambientLevels.fire > 0.01) {
      if (this.nextCrackleTime < now) this.nextCrackleTime = now + 0.05;
      while (this.nextCrackleTime < ahead) {
        this.crackle(this.nextCrackleTime);
        this.nextCrackleTime += Math.random() < 0.3 ? 0.02 + Math.random() * 0.05 : 0.12 + Math.random() * 0.55;
      }
    }
    if (this.ambientLevels.cafe > 0.01) {
      if (this.nextClinkTime < now) this.nextClinkTime = now + 1.5 + Math.random() * 3;
      if (this.nextClinkTime < ahead) {
        this.clink(this.nextClinkTime);
        this.nextClinkTime += 3 + Math.random() * 6;
      }
    }
    if (this.ambientLevels.train > 0.01) {
      if (this.nextRailTime < now) this.nextRailTime = now + 0.2;
      while (this.nextRailTime < ahead) {
        this.railClack(this.nextRailTime);
        this.nextRailTime += 1.55; // 舒缓慢车节拍
      }
    }
    if (this.ambientLevels.crickets > 0.01) {
      if (this.nextCricketTime < now) this.nextCricketTime = now + 0.3;
      while (this.nextCricketTime < ahead) {
        this.cricketChirp(this.nextCricketTime);
        this.nextCricketTime += 0.9 + Math.random() * 1.4;
      }
    }
    if (this.ambientLevels.chimes > 0.01) {
      if (this.nextChimeTime < now) this.nextChimeTime = now + 0.6;
      while (this.nextChimeTime < ahead) {
        this.windChime(this.nextChimeTime);
        this.nextChimeTime += 1.8 + Math.random() * 2.8;
      }
    }
    if (this.ambientLevels.harbor > 0.01) {
      if (this.nextHarborTime < now) this.nextHarborTime = now + 1.2;
      while (this.nextHarborTime < ahead) {
        this.harborAccent(this.nextHarborTime);
        this.nextHarborTime += 4.2 + Math.random() * 4.5;
      }
    }
  }

  private burst(t: number, dest: AudioNode, dur: number, freq: number, q: number, gain: number, type: BiquadFilterType = 'bandpass') {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise.white;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t, Math.random() * 3, dur + 0.05);
  }

  private tone(t: number, dest: AudioNode, freq: number, dur: number, gain: number, type: OscillatorType = 'sine', attack = 0.01) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }

  private keyClick(t: number) {
    const dest = this.ambientGains.keyboard;
    this.burst(t, dest, 0.035, 2200 + Math.random() * 1800, 1.2, 0.45);
    this.tone(t, dest, 140 + Math.random() * 60, 0.05, 0.22, 'triangle', 0.002);
  }

  private crackle(t: number) {
    this.burst(t, this.ambientGains.fire, 0.01 + Math.random() * 0.03, 1500 + Math.random() * 3000, 2, 0.28 + Math.random() * 0.5);
  }

  private clink(t: number) {
    const dest = this.ambientGains.cafe;
    const base = 2400 + Math.random() * 1600;
    this.tone(t, dest, base, 0.6, 0.05);
    this.tone(t, dest, base * 1.51, 0.4, 0.025);
  }

  private railClack(t: number) {
    const dest = this.ambientGains.train;
    // 经典「况且-况且」双拍铁轨接缝声
    [0, 0.16, 0.58, 0.74].forEach((offset, idx) => {
      this.tone(t + offset, dest, idx % 2 === 0 ? 78 : 66, 0.11, 0.26, 'triangle', 0.004);
      this.burst(t + offset, dest, 0.06, 480, 1.2, 0.16);
    });
  }

  private playBeat(t: number, beat: number) {
    const tr = this.track;
    const bus = this.musicBus;
    const spb = 60 / tr.bpm;
    const bar = Math.floor(beat / 4) % tr.chords.length;
    const inBar = beat % 4;
    const chord = tr.chords[bar];
    const scale = tr.scale;
    const melNote = scale[(bar * 2 + inBar + Math.floor(beat / 16)) % scale.length];

    if (tr.style === 'lofi') {
      if (inBar === 0) chord.forEach((n, i) => this.epiano(t + i * 0.018, n, spb * 3.9, 0.055));
      // 柔和五声音阶点缀旋律
      if ((inBar === 1 || inBar === 3) && (beat + bar) % 3 !== 0) {
        this.epiano(t + spb * 0.5, melNote, spb * 1.5, 0.042);
      }
      if (inBar === 0 || (inBar === 2 && beat % 8 === 2)) this.kick(t);
      if (inBar === 1 || inBar === 3) this.burst(t, bus, 0.16, 1750, 0.7, 0.14);
      this.burst(t, bus, 0.035, 8000, 0.5, 0.04, 'highpass');
      this.burst(t + spb * 0.54, bus, 0.03, 8000, 0.5, 0.025, 'highpass');
      if (inBar === 0) this.tone(t, bus, midiToFreq(chord[0] - 12), spb * 3.4, 0.11, 'sine', 0.03);
    } else if (tr.style === 'jazz') {
      if (inBar === 0 || inBar === 2) {
        chord.slice(0, 4).forEach((n, i) => this.epiano(t + (inBar === 2 ? spb * 0.66 : 0) + i * 0.01, n + 12, spb * 1.5, 0.04));
      }
      if (inBar === 1) this.epiano(t + spb * 0.33, melNote, spb * 1.2, 0.035);
      const walk = [chord[0], chord[1], chord[2], chord[0] + 2][inBar] - 12;
      this.tone(t, bus, midiToFreq(walk), spb * 0.9, 0.14, 'triangle', 0.01);
      this.burst(t, bus, 0.14, 5200, 0.4, 0.038);
      this.burst(t + spb * 0.66, bus, 0.07, 7200, 0.5, 0.024, 'highpass');
    } else if (tr.style === 'piano') {
      const pattern = [0, 1, 2, 4, 3, 2, 1, 3];
      for (let k = 0; k < 2; k++) {
        const idx = pattern[(inBar * 2 + k) % pattern.length];
        this.piano(t + k * spb * 0.5, chord[idx] + 12, spb * 2.4, 0.052);
      }
      if (inBar === 0) {
        this.piano(t, chord[0] - 12, spb * 4, 0.065);
        this.piano(t + spb * 0.5, melNote, spb * 2.2, 0.042);
      }
      if (inBar === 2) this.piano(t + spb * 0.25, scale[(bar + 3) % scale.length], spb * 1.8, 0.038);
    } else if (tr.style === 'guitar') {
      // 尼龙吉他分解拨弦 + 柔和海风和弦垫
      const pickOrder = [0, 2, 3, 4, 2, 3, 1, 4];
      for (let k = 0; k < 2; k++) {
        const n = chord[pickOrder[(inBar * 2 + k) % pickOrder.length]];
        this.guitar(t + k * spb * 0.5, n + 12, spb * 1.8, 0.06);
      }
      if (inBar === 0) {
        this.guitar(t, chord[0], spb * 3.5, 0.075);
        this.pad(t, chord[2] + 12, spb * 4, 0.022);
      }
      if (inBar === 3) this.guitar(t + spb * 0.5, melNote, spb * 1.6, 0.045);
    } else if (tr.style === 'musicbox') {
      // 森林八音盒清脆钟琴 + 空气感长笛铺底
      if (inBar === 0) {
        this.pad(t, chord[0] + 12, spb * 4, 0.028);
        this.pad(t, chord[2] + 12, spb * 4, 0.022);
      }
      const n1 = chord[(inBar * 2) % chord.length] + 24;
      const n2 = scale[(bar + inBar) % scale.length] + 12;
      this.bell(t, n1, spb * 2.2, 0.035);
      if (inBar % 2 === 1) this.bell(t + spb * 0.5, n2, spb * 2.0, 0.03);
    } else if (tr.style === 'koto') {
      // 和风古筝拨弦 + 晚风铃音
      const idx = (inBar * 2 + bar) % chord.length;
      this.guitar(t, chord[idx] + 12, spb * 1.6, 0.055);
      if (inBar === 0) this.guitar(t, chord[0], spb * 3.5, 0.068);
      if (inBar === 1 || inBar === 3) this.bell(t + spb * 0.5, melNote + 12, spb * 1.8, 0.028);
    } else if (tr.style === 'space') {
      // 深空缓释和弦垫 + 晶莹高音琶音
      if (inBar === 0) {
        chord.slice(0, 4).forEach((n) => this.pad(t, n + 12, spb * 4.5, 0.025));
        this.tone(t, bus, midiToFreq(chord[0] - 12), spb * 4.2, 0.09, 'sine', 0.3);
      }
      this.bell(t + spb * 0.25, melNote + 12, spb * 2.6, 0.022);
    } else if (tr.style === 'alpine') {
      // 温暖大提琴长音 + 柔和竖琴分解
      if (inBar === 0) {
        this.pad(t, chord[0] - 12, spb * 4.3, 0.075);
        this.pad(t, chord[2], spb * 4.0, 0.032);
      }
      const n = chord[(inBar * 2) % chord.length] + 12;
      this.piano(t, n, spb * 2.2, 0.045);
      if (inBar % 2 === 1) this.piano(t + spb * 0.5, melNote, spb * 2.0, 0.038);
    } else if (tr.style === 'bossa') {
      // 巴萨诺瓦切分吉他 + 柔和贝斯
      if (inBar === 0 || inBar === 2) this.tone(t, bus, midiToFreq(chord[0] - 12), spb * 1.4, 0.13, 'sine', 0.01);
      if (inBar === 0 || inBar === 1 || inBar === 3) {
        chord.slice(1, 4).forEach((n, i) => this.guitar(t + (inBar === 1 ? spb * 0.5 : 0) + i * 0.01, n + 12, spb * 0.9, 0.035));
      }
      if (inBar === 2) this.epiano(t + spb * 0.5, melNote, spb * 1.6, 0.042);
      this.burst(t, bus, 0.04, 6500, 0.6, 0.025, 'highpass');
    } else {
      // 深夜模拟暖合成器
      if (inBar === 0) {
        chord.slice(0, 4).forEach((n) => this.pad(t, n + 12, spb * 4.2, 0.028));
        this.tone(t, bus, midiToFreq(chord[0] - 12), spb * 3.8, 0.1, 'sine', 0.15);
      }
      if (inBar === 2) this.epiano(t, melNote, spb * 2.4, 0.036);
    }
  }

  private harborAccent(t: number) {
    const dest = this.ambientGains.harbor;
    // 远方港口浮标钟声 / 柔和海鸥鸣叫
    if (Math.random() < 0.5) {
      this.tone(t, dest, 520, 1.8, 0.035, 'sine', 0.01);
      this.tone(t + 0.35, dest, 660, 1.6, 0.028, 'sine', 0.01);
    } else {
      const ctx = this.ctx!;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(1450, t);
      o.frequency.exponentialRampToValueAtTime(980, t + 0.42);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.024, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      o.connect(g).connect(dest);
      o.start(t);
      o.stop(t + 0.5);
    }
  }

  private cricketChirp(t: number) {
    const dest = this.ambientGains.crickets;
    const base = 4100 + Math.random() * 500;
    for (let i = 0; i < 3; i++) {
      this.tone(t + i * 0.055, dest, base, 0.035, 0.04, 'sine', 0.004);
    }
  }

  private windChime(t: number) {
    const dest = this.ambientGains.chimes;
    const notes = [83, 86, 88, 91, 95];
    const n = notes[Math.floor(Math.random() * notes.length)];
    const f = midiToFreq(n);
    this.tone(t, dest, f, 2.2, 0.045, 'sine', 0.003);
    this.tone(t, dest, f * 2.76, 0.7, 0.014, 'sine', 0.003);
  }

  private epiano(t: number, midi: number, dur: number, gain: number) {
    const f = midiToFreq(midi);
    this.tone(t, this.musicBus, f, dur, gain, 'sine', 0.015);
    this.tone(t, this.musicBus, f * 2.001, dur * 0.35, gain * 0.22, 'triangle', 0.005);
  }

  private piano(t: number, midi: number, dur: number, gain: number) {
    const f = midiToFreq(midi);
    this.tone(t, this.musicBus, f, dur, gain, 'triangle', 0.004);
    this.tone(t, this.musicBus, f * 2, dur * 0.45, gain * 0.18, 'sine', 0.004);
  }

  private guitar(t: number, midi: number, dur: number, gain: number) {
    const f = midiToFreq(midi);
    this.tone(t, this.musicBus, f, dur, gain, 'triangle', 0.003);
    this.tone(t, this.musicBus, f * 3, dur * 0.18, gain * 0.12, 'sine', 0.002);
  }

  private bell(t: number, midi: number, dur: number, gain: number) {
    const f = midiToFreq(midi);
    this.tone(t, this.musicBus, f, dur, gain, 'sine', 0.002);
    this.tone(t, this.musicBus, f * 2.756, dur * 0.35, gain * 0.22, 'sine', 0.002);
  }

  private pad(t: number, midi: number, dur: number, gain: number) {
    const f = midiToFreq(midi);
    this.tone(t, this.musicBus, f, dur, gain, 'sine', 0.45);
    this.tone(t, this.musicBus, f * 1.003, dur, gain * 0.7, 'triangle', 0.55);
  }

  private kick(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(115, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + 0.32);
  }

  chime(kind: 'start' | 'complete' | 'soft' | 'pop', style: 'windchime' | 'singing_bowl' = 'singing_bowl') {
    const ctx = this.ensure();
    if (kind === 'complete' && style === 'singing_bowl') {
      this.singingBowl();
      return;
    }
    const t = ctx.currentTime + 0.02;
    const notes =
      kind === 'complete' ? [72, 76, 79, 84] : kind === 'start' ? [67, 72] : kind === 'pop' ? [84] : [76, 72];
    notes.forEach((n, i) => {
      this.tone(t + i * 0.12, this.master, midiToFreq(n), 1.2, 0.08, 'sine', 0.005);
      this.tone(t + i * 0.12, this.master, midiToFreq(n) * 3, 0.4, 0.015, 'sine', 0.005);
    });
  }

  /** 空灵治愈西藏颂钵余韵（基频 + 非谐泛音 + 轻柔拍频） */
  singingBowl() {
    const ctx = this.ensure();
    const t = ctx.currentTime + 0.02;
    const partials: [number, number, number][] = [
      [256, 3.8, 0.11],
      [258.5, 3.6, 0.055], // 柔和拍频呼吸感
      [718, 2.8, 0.04],
      [1340, 2.1, 0.018],
    ];
    partials.forEach(([f, dur, gain]) => {
      this.tone(t, this.master, f, dur, gain, 'sine', 0.03);
    });
  }

  /** 海港黄铜船钟（双声清脆铜铃） */
  shipBell() {
    const ctx = this.ensure();
    const t = ctx.currentTime + 0.02;
    [0, 0.34].forEach((offset) => {
      this.tone(t + offset, this.master, 880, 1.5, 0.085, 'sine', 0.004);
      this.tone(t + offset, this.master, 1765, 1.1, 0.032, 'sine', 0.004);
      this.tone(t + offset, this.master, 2610, 0.7, 0.018, 'triangle', 0.004);
    });
  }

  /** 雪山木屋添柴旺火音效（连续温暖噼啪火星） */
  fireStoke() {
    const ctx = this.ensure();
    const now = ctx.currentTime + 0.02;
    for (let i = 0; i < 6; i++) {
      const t = now + i * 0.09 + Math.random() * 0.06;
      const src = ctx.createBufferSource();
      src.buffer = this.noise.white;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800 + Math.random() * 2600;
      bp.Q.value = 3;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
      src.connect(bp).connect(g).connect(this.master);
      src.start(t, Math.random() * 2, 0.045);
    }
  }

  /** 可爱宠物互动声效（温柔猫咪呼噜喵 / 小柴汪 / 兔兔啾） */
  petVoice(kind: 'meow' | 'bark' | 'chirp') {
    const ctx = this.ensure();
    const t = ctx.currentTime + 0.02;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    if (kind === 'meow') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(520, t);
      o.frequency.exponentialRampToValueAtTime(780, t + 0.12);
      o.frequency.exponentialRampToValueAtTime(460, t + 0.34);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.085, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.4);
    } else if (kind === 'bark') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(340, t);
      o.frequency.exponentialRampToValueAtTime(520, t + 0.06);
      o.frequency.exponentialRampToValueAtTime(240, t + 0.16);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.22);
    } else {
      o.type = 'sine';
      o.frequency.setValueAtTime(980, t);
      o.frequency.exponentialRampToValueAtTime(1420, t + 0.1);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.18);
    }
  }

  dispose() {
    if (this.schedulerId) clearInterval(this.schedulerId);
    void this.ctx?.close();
    this.ctx = null;
  }
}

let engine: AudioEngine | null = null;
export function getAudioEngine() {
  if (typeof window === 'undefined') return null;
  if (!engine) engine = new AudioEngine();
  return engine;
}

export function playChime(kind: 'start' | 'complete' | 'soft' | 'pop', style: 'windchime' | 'singing_bowl' = 'singing_bowl') {
  const e = getAudioEngine();
  if (!e || !e.ctx) return;
  e.chime(kind, style);
}
