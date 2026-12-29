'use client';
/**
 * FocusTown 3D · 专业多乐章长曲目 Web Audio 空间声景与混音引擎 (v16)
 * - 25 首风格鲜明、每首 3:00–4:40 的多乐章完整曲目（总计 >95 分钟不重样连续歌单）
 * - 7 段式完整曲式编排：前奏 Intro → 主歌 A → 展开副歌 B → 变奏 A' → 桥段 C → 高潮 B' → 尾声 Outro
 * - 真正基于和弦音落点 + 乐句呼吸休止 + 人性化微时差与力度起伏的作曲引擎，告别机械短循环
 * - 支持顺序连播 / 随机漫游 / 单曲循环，以及进度条实时显示与点击跳转
 * - 10 轨立体声环境白噪音 + 独立黑胶底噪 + 心理声学防疲劳母带链 + 3.2s 教堂混响
 */
import type { AmbientTrack } from '@/stores/useAudioStore';

export type MusicCategory = 'calm' | 'piano' | 'lofi' | 'oriental';

export type MusicStyle =
  | 'felt_piano'
  | 'alpha_flow'
  | 'bowl_meditation'
  | 'aurora_cello'
  | 'nordic_harp'
  | 'theta_drift'
  | 'alpine_flute'
  | 'piano'
  | 'ghibli_waltz'
  | 'impressionist'
  | 'guitar'
  | 'fingerstyle'
  | 'alpine'
  | 'lofi'
  | 'shibuya_lofi'
  | 'vinyl_chill'
  | 'jazz'
  | 'midnight_jazz'
  | 'bossa'
  | 'synth'
  | 'guqin_tea'
  | 'guzheng_autumn'
  | 'koto'
  | 'musicbox'
  | 'space';

export interface MusicTrack {
  name: string;
  subtitle: string;
  category: MusicCategory;
  calm?: boolean;
  style: MusicStyle;
  bpm: number;
  beatsPerBar?: 3 | 4;
  totalBars: number;
  durationSec: number;
  melodySeed: number;
  /** 主歌 A 和声进行（4 小节） */
  chords: number[][];
  /** 展开 / 副歌 B 和声进行（4 小节，情感抬升） */
  chordsB: number[][];
  /** 桥段 C 和声进行（4 小节，转调 / 空间对比） */
  chordsC: number[][];
  /** 调式音阶（MIDI） */
  scale: number[];
  src?: string;
}

export interface PlaybackProgress {
  elapsedSec: number;
  durationSec: number;
  progress: number;
  sectionLabel: string;
  isCustom: boolean;
}

export const MUSIC_CATEGORIES: { id: 'all' | MusicCategory; label: string; emoji: string }[] = [
  { id: 'all', label: '全部', emoji: '🎵' },
  { id: 'calm', label: '空间冥想', emoji: '✦' },
  { id: 'piano', label: '钢琴器乐', emoji: '🎹' },
  { id: 'lofi', label: 'Lo-Fi 爵士', emoji: '☕' },
  { id: 'oriental', label: '东方空灵', emoji: '🏮' },
];

type RawTrack = Omit<MusicTrack, 'durationSec'>;

function buildTrack(t: RawTrack): MusicTrack {
  const bpb = t.beatsPerBar ?? 4;
  const durationSec = Math.round((t.totalBars * bpb * 60) / t.bpm);
  return { ...t, beatsPerBar: bpb, durationSec };
}

export const MUSIC_TRACKS: MusicTrack[] = [
  // ==================== 1. 空间冥想（Calm & Headspace · 7 首） ====================
  buildTrack({
    name: 'Calm · 挪威毛毡钢琴',
    subtitle: '近麦柔锤毛毡钢琴 · 教堂混响',
    category: 'calm',
    calm: true,
    style: 'felt_piano',
    bpm: 56,
    totalBars: 56,
    melodySeed: 1,
    chords: [
      [53, 57, 60, 64, 67], // Fmaj9
      [55, 59, 62, 64, 69], // G6/9
      [52, 55, 59, 62, 67], // Em9
      [48, 55, 59, 62, 64], // Cmaj9
    ],
    chordsB: [
      [45, 52, 57, 60, 64], // Am9
      [53, 57, 60, 64, 69], // Fmaj13
      [48, 55, 59, 64, 67], // Cmaj9
      [55, 59, 62, 67, 69], // G6/9
    ],
    chordsC: [
      [50, 57, 60, 64, 69], // Dm11
      [52, 59, 62, 67, 71], // Em11
      [53, 60, 64, 67, 69], // Fmaj9
      [55, 57, 62, 67, 69], // Gsus4/9
    ],
    scale: [67, 69, 71, 72, 74, 76, 79, 81],
  }),
  buildTrack({
    name: 'Headspace · α脑波心流',
    subtitle: '10Hz 立体声α波 · 呼吸感暖弦乐',
    category: 'calm',
    calm: true,
    style: 'alpha_flow',
    bpm: 50,
    totalBars: 56,
    melodySeed: 2,
    chords: [
      [50, 57, 61, 64, 66], // Dmaj9
      [47, 54, 57, 61, 64], // Bm9
      [43, 50, 54, 57, 61], // Gmaj9
      [45, 52, 57, 59, 64], // Asus2/9
    ],
    chordsB: [
      [43, 50, 54, 59, 62], // Gmaj7
      [45, 52, 57, 61, 64], // Aadd9
      [42, 49, 54, 57, 61], // F#m9
      [47, 54, 59, 61, 66], // Bm9
    ],
    chordsC: [
      [40, 47, 52, 55, 59], // Em9
      [42, 49, 54, 57, 61], // F#m7
      [43, 50, 54, 57, 62], // Gmaj9
      [45, 52, 55, 59, 64], // A11
    ],
    scale: [66, 69, 71, 73, 74, 76, 78, 81],
  }),
  buildTrack({
    name: 'Calm · 喜马拉雅颂钵',
    subtitle: '真实泛音颂钵 · 深谷立体声长音',
    category: 'calm',
    calm: true,
    style: 'bowl_meditation',
    bpm: 46,
    totalBars: 52,
    melodySeed: 3,
    chords: [
      [48, 55, 60, 62, 67], // Csus2
      [45, 52, 57, 60, 64], // Am7
      [41, 48, 53, 55, 60], // Fadd9
      [43, 50, 55, 57, 62], // Gsus2
    ],
    chordsB: [
      [41, 48, 53, 57, 60], // Fmaj7
      [43, 50, 55, 59, 62], // G6
      [48, 55, 60, 64, 67], // Cmaj7
      [45, 52, 57, 62, 64], // Am11
    ],
    chordsC: [
      [50, 57, 60, 62, 65], // Dm9
      [45, 52, 55, 60, 64], // Am7
      [41, 48, 53, 55, 60], // Fsus2
      [43, 50, 55, 60, 62], // Gsus4
    ],
    scale: [60, 62, 64, 67, 69, 72, 74, 76],
  }),
  buildTrack({
    name: 'Headspace · 极光大提琴',
    subtitle: '峡湾慢弓大提琴 · 利底亚治愈和声',
    category: 'calm',
    calm: true,
    style: 'aurora_cello',
    bpm: 52,
    totalBars: 56,
    melodySeed: 4,
    chords: [
      [41, 48, 53, 57, 60, 64], // Fmaj7
      [43, 50, 55, 59, 62, 64], // G6
      [40, 47, 52, 55, 59, 62], // Em7
      [45, 52, 57, 60, 62, 64], // Am11
    ],
    chordsB: [
      [48, 55, 60, 64, 67, 71], // Cmaj9
      [43, 50, 55, 59, 64, 67], // G6/9
      [41, 48, 53, 57, 60, 64], // Fmaj7
      [43, 50, 55, 57, 62, 67], // Gsus2
    ],
    chordsC: [
      [38, 45, 50, 53, 57, 60], // Dm7
      [41, 48, 53, 55, 60, 64], // Fadd9
      [40, 47, 52, 57, 59, 62], // Em11
      [45, 52, 57, 60, 64, 67], // Am9
    ],
    scale: [64, 67, 69, 71, 72, 74, 76, 79],
  }),
  buildTrack({
    name: 'Calm · 冰岛极夜竖琴',
    subtitle: '立体声凯尔特竖琴 · 冰原柔光弦乐',
    category: 'calm',
    calm: true,
    style: 'nordic_harp',
    bpm: 58,
    totalBars: 56,
    melodySeed: 5,
    chords: [
      [51, 58, 63, 65, 67], // Ebmaj9
      [48, 55, 60, 63, 67], // Cm9
      [44, 51, 56, 60, 63], // Abmaj9
      [46, 53, 58, 60, 65], // Bbsus2
    ],
    chordsB: [
      [44, 51, 56, 60, 65], // Abmaj9
      [46, 53, 58, 62, 65], // Bb6
      [43, 50, 55, 58, 62], // Gm9
      [48, 55, 60, 62, 67], // Cm9
    ],
    chordsC: [
      [41, 48, 53, 56, 60], // Fm9
      [43, 50, 55, 58, 63], // Gm7
      [44, 51, 56, 60, 63], // Abmaj7
      [46, 53, 56, 60, 65], // Bb11
    ],
    scale: [67, 68, 70, 72, 74, 75, 77, 79],
  }),
  buildTrack({
    name: 'Headspace · θ深度潜航',
    subtitle: '6Hz 立体声θ双耳波 · 深海治愈音垫',
    category: 'calm',
    calm: true,
    style: 'theta_drift',
    bpm: 48,
    totalBars: 52,
    melodySeed: 6,
    chords: [
      [46, 53, 58, 60, 62], // Bbadd9
      [43, 50, 55, 58, 62], // Gm9
      [39, 46, 51, 55, 58], // Ebmaj9
      [41, 48, 53, 55, 60], // Fsus2
    ],
    chordsB: [
      [39, 46, 51, 55, 60], // Ebmaj13
      [41, 48, 53, 57, 60], // F6
      [46, 53, 58, 62, 65], // Bbmaj7
      [43, 50, 55, 60, 62], // Gm11
    ],
    chordsC: [
      [48, 55, 58, 62, 65], // Cm9
      [41, 48, 53, 57, 62], // F6/9
      [46, 53, 57, 60, 62], // Bbmaj9
      [43, 50, 53, 58, 62], // Gm7
    ],
    scale: [62, 65, 67, 69, 70, 72, 74, 77],
  }),
  buildTrack({
    name: 'Calm · 瑞士山谷木笛',
    subtitle: '气声木笛独奏 · 晨雾林间弦乐',
    category: 'calm',
    calm: true,
    style: 'alpine_flute',
    bpm: 60,
    totalBars: 56,
    melodySeed: 7,
    chords: [
      [43, 50, 55, 59, 62], // Gmaj9
      [40, 47, 52, 55, 59], // Em9
      [48, 55, 59, 62, 64], // Cmaj9
      [50, 54, 57, 60, 64], // D9sus
    ],
    chordsB: [
      [48, 55, 59, 64, 67], // Cmaj7
      [50, 57, 62, 66, 69], // Dadd9
      [47, 54, 59, 62, 66], // Bm9
      [40, 47, 52, 57, 59], // Em11
    ],
    chordsC: [
      [45, 52, 57, 60, 64], // Am9
      [47, 54, 59, 62, 64], // Bm7
      [48, 55, 60, 62, 67], // Cadd9
      [50, 57, 60, 62, 67], // D11
    ],
    scale: [67, 69, 71, 72, 74, 76, 78, 79],
  }),

  // ==================== 2. 钢琴与原声器乐（Piano & Acoustic · 6 首） ====================
  buildTrack({
    name: '治愈钢琴 · 窗边星光',
    subtitle: '浪漫分解和弦 · 高音抒情独奏',
    category: 'piano',
    style: 'piano',
    bpm: 64,
    totalBars: 56,
    melodySeed: 8,
    chords: [
      [48, 55, 60, 62, 64], // Cadd9
      [45, 52, 57, 60, 64], // Am9
      [41, 48, 53, 57, 60], // Fmaj7
      [43, 50, 55, 59, 62], // G6
    ],
    chordsB: [
      [41, 48, 53, 57, 64], // Fmaj9
      [43, 50, 55, 59, 64], // G6
      [40, 47, 52, 55, 62], // Em7
      [45, 52, 57, 60, 64], // Am9
    ],
    chordsC: [
      [50, 57, 60, 64, 65], // Dm9
      [43, 50, 55, 57, 62], // Gsus2
      [48, 55, 59, 62, 64], // Cmaj9
      [41, 48, 53, 55, 60], // Fadd9
    ],
    scale: [72, 74, 76, 79, 81, 83, 84, 86],
  }),
  buildTrack({
    name: '久石让风 · 夏日微风',
    subtitle: '3/4 暖心圆舞曲钢琴 · 弦乐四重奏',
    category: 'piano',
    style: 'ghibli_waltz',
    bpm: 92,
    beatsPerBar: 3,
    totalBars: 64,
    melodySeed: 9,
    chords: [
      [53, 57, 60, 64, 67], // Fmaj9
      [55, 59, 62, 65, 69], // G9
      [52, 55, 59, 62, 67], // Em9
      [45, 52, 57, 60, 64], // Am9
    ],
    chordsB: [
      [50, 53, 57, 60, 64], // Dm9
      [55, 59, 62, 65, 67], // G7
      [48, 52, 55, 59, 64], // Cmaj9
      [48, 52, 55, 58, 62], // C9
    ],
    chordsC: [
      [53, 57, 60, 64, 69], // Fmaj13
      [53, 56, 60, 63, 67], // Fm9 (吉卜力标志性小四级泪点!)
      [48, 55, 59, 62, 64], // Cmaj9
      [55, 59, 62, 67, 69], // G6/9
    ],
    scale: [67, 69, 71, 72, 74, 76, 77, 79, 81],
  }),
  buildTrack({
    name: '德彪西风 · 月光水影',
    subtitle: '印象派九和弦琶音 · 柔焦钟琴泛音',
    category: 'piano',
    calm: true,
    style: 'impressionist',
    bpm: 54,
    totalBars: 56,
    melodySeed: 10,
    chords: [
      [49, 56, 61, 63, 65], // Dbmaj9
      [46, 53, 58, 61, 65], // Bbm9
      [42, 49, 54, 58, 61], // Gbmaj9
      [44, 51, 56, 60, 63], // Ab6/9
    ],
    chordsB: [
      [42, 49, 54, 58, 63], // Gbmaj13
      [41, 48, 53, 56, 60], // Fm7
      [46, 53, 58, 61, 63], // Bbm11
      [44, 51, 54, 58, 61], // Ab11
    ],
    chordsC: [
      [51, 58, 61, 65, 68], // Ebm9
      [44, 51, 56, 58, 63], // Absus2
      [49, 56, 60, 63, 65], // Dbmaj9
      [42, 49, 53, 56, 61], // Gbmaj7
    ],
    scale: [65, 66, 68, 70, 72, 73, 75, 77],
  }),
  buildTrack({
    name: '海风吉他 · 海岸慢车',
    subtitle: '尼龙拨弦 · 黄昏微风铺底',
    category: 'piano',
    style: 'guitar',
    bpm: 78,
    totalBars: 60,
    melodySeed: 11,
    chords: [
      [43, 50, 55, 59, 62], // Gmaj7
      [40, 47, 52, 55, 59], // Em7
      [48, 52, 55, 59, 62], // Cmaj9
      [50, 54, 57, 60, 64], // D9
    ],
    chordsB: [
      [48, 55, 59, 62, 64], // Cmaj9
      [47, 54, 59, 62, 66], // Bm9
      [45, 52, 57, 60, 64], // Am9
      [50, 57, 60, 62, 66], // D9sus
    ],
    chordsC: [
      [40, 47, 52, 55, 62], // Em7
      [48, 55, 60, 64, 67], // Cmaj7
      [43, 50, 55, 59, 64], // G6
      [50, 54, 57, 62, 64], // Dadd9
    ],
    scale: [67, 69, 71, 74, 76, 78, 79],
  }),
  buildTrack({
    name: '北欧木吉他 · 秋日枫林',
    subtitle: '原声指弹民谣 · 温暖大提琴低音',
    category: 'piano',
    style: 'fingerstyle',
    bpm: 72,
    totalBars: 60,
    melodySeed: 12,
    chords: [
      [50, 57, 62, 64, 66], // Dadd9
      [45, 52, 57, 61, 64], // Aadd9
      [47, 54, 59, 62, 66], // Bm9
      [43, 50, 55, 59, 62], // Gmaj7
    ],
    chordsB: [
      [43, 50, 55, 59, 66], // Gmaj9
      [50, 57, 62, 66, 69], // Dmaj7
      [40, 47, 52, 55, 59], // Em9
      [45, 52, 57, 59, 64], // Asus2
    ],
    chordsC: [
      [42, 49, 54, 57, 61], // F#m7
      [47, 54, 59, 61, 66], // Bm9
      [43, 50, 55, 57, 62], // Gadd9
      [45, 52, 55, 59, 64], // A11
    ],
    scale: [66, 69, 71, 73, 74, 76, 78, 81],
  }),
  buildTrack({
    name: '雪夜壁炉 · 阿尔卑斯',
    subtitle: '温暖大提琴 · 柔和竖琴与钢琴',
    category: 'piano',
    style: 'alpine',
    bpm: 62,
    totalBars: 56,
    melodySeed: 13,
    chords: [
      [46, 53, 58, 62, 65], // Bbmaj7
      [43, 50, 55, 58, 62], // Gm7
      [48, 55, 58, 62, 65], // Cm9
      [41, 48, 53, 57, 60], // Fmaj7
    ],
    chordsB: [
      [39, 46, 51, 55, 58], // Ebmaj7
      [41, 48, 53, 57, 62], // F6
      [50, 57, 60, 62, 65], // Dm7
      [43, 50, 55, 58, 62], // Gm9
    ],
    chordsC: [
      [48, 55, 58, 62, 67], // Cm11
      [41, 48, 51, 55, 60], // F9sus
      [46, 53, 58, 60, 62], // Bbadd9
      [39, 46, 51, 53, 58], // Ebadd9
    ],
    scale: [70, 72, 74, 77, 79, 81, 82],
  }),

  // ==================== 3. Lo-Fi & 轻爵士节拍（Lo-Fi & Jazz · 7 首） ====================
  buildTrack({
    name: 'Lo-Fi · 雨夜便利店',
    subtitle: '暖电钢九和弦 · 柔和磁带鼓点',
    category: 'lofi',
    style: 'lofi',
    bpm: 74,
    totalBars: 60,
    melodySeed: 14,
    chords: [
      [53, 57, 60, 64, 67], // Fmaj9
      [52, 55, 59, 62, 67], // Em9
      [50, 53, 57, 60, 64], // Dm9
      [48, 52, 55, 59, 62], // Cmaj9
    ],
    chordsB: [
      [50, 53, 57, 60, 64], // Dm9
      [55, 59, 62, 65, 69], // G13
      [52, 55, 59, 62, 64], // Em7
      [45, 52, 55, 59, 64], // Am9
    ],
    chordsC: [
      [53, 57, 60, 64, 69], // Fmaj13
      [53, 56, 60, 63, 67], // Fm9
      [48, 52, 55, 59, 64], // Cmaj9
      [55, 59, 62, 64, 69], // G6/9
    ],
    scale: [72, 74, 76, 79, 81, 83, 84],
  }),
  buildTrack({
    name: 'Lo-Fi · 涩谷深夜电车',
    subtitle: '慵懒 Rhodes 电钢 · 霓虹切分律动',
    category: 'lofi',
    style: 'shibuya_lofi',
    bpm: 78,
    totalBars: 64,
    melodySeed: 15,
    chords: [
      [51, 55, 58, 62, 65], // Ebmaj9
      [50, 53, 57, 60, 65], // Dm7b5/9
      [48, 51, 55, 58, 62], // Cm9
      [46, 50, 53, 56, 60], // Bb9
    ],
    chordsB: [
      [44, 48, 51, 55, 58], // Abmaj9
      [43, 46, 50, 53, 58], // Gm7
      [41, 44, 48, 51, 55], // Fm9
      [46, 50, 53, 58, 60], // Bb13
    ],
    chordsC: [
      [44, 48, 51, 55, 60], // Abmaj13
      [44, 47, 51, 54, 58], // Abm9
      [43, 46, 50, 53, 57], // Gm9
      [48, 51, 55, 58, 62], // Cm9
    ],
    scale: [70, 72, 74, 75, 77, 79, 82],
  }),
  buildTrack({
    name: 'Chillhop · 午后黑胶店',
    subtitle: '温暖爵士吉他 · 律动低音贝斯',
    category: 'lofi',
    style: 'vinyl_chill',
    bpm: 82,
    totalBars: 64,
    melodySeed: 16,
    chords: [
      [50, 54, 57, 61, 64], // Dmaj9
      [49, 52, 56, 59, 64], // C#m9
      [47, 50, 54, 57, 61], // Bm9
      [45, 49, 52, 56, 59], // Amaj9
    ],
    chordsB: [
      [47, 50, 54, 57, 61], // Bm9
      [52, 56, 59, 62, 66], // E13
      [49, 52, 56, 59, 61], // C#m7
      [42, 49, 52, 56, 61], // F#m9
    ],
    chordsC: [
      [50, 54, 57, 61, 66], // Dmaj13
      [50, 53, 57, 60, 64], // Dm9
      [45, 49, 52, 56, 61], // Amaj9
      [52, 56, 59, 61, 66], // E6/9
    ],
    scale: [69, 71, 73, 76, 78, 80, 81],
  }),
  buildTrack({
    name: '轻爵士 · 深夜书房',
    subtitle: '行走贝斯 · 轻柔爵士刷鼓',
    category: 'lofi',
    style: 'jazz',
    bpm: 88,
    totalBars: 64,
    melodySeed: 17,
    chords: [
      [50, 53, 57, 60, 64], // Dm9
      [55, 59, 62, 65, 69], // G13
      [48, 52, 55, 59, 62], // Cmaj9
      [57, 61, 64, 67, 70], // A7b9
    ],
    chordsB: [
      [53, 57, 60, 64, 67], // Fmaj9
      [52, 55, 59, 62, 64], // Em7
      [50, 53, 57, 60, 64], // Dm9
      [55, 59, 62, 65, 67], // G7
    ],
    chordsC: [
      [45, 52, 55, 59, 64], // Am9
      [50, 54, 57, 60, 64], // D9
      [55, 59, 62, 65, 69], // G13
      [48, 52, 55, 59, 62], // Cmaj9
    ],
    scale: [69, 72, 74, 76, 79, 81, 83],
  }),
  buildTrack({
    name: '夜色钢琴爵士 · 蓝调酒廊',
    subtitle: '微醺爵士钢琴 · 柔光萨克斯长音',
    category: 'lofi',
    style: 'midnight_jazz',
    bpm: 66,
    totalBars: 56,
    melodySeed: 18,
    chords: [
      [48, 51, 55, 58, 62], // Cm9
      [41, 44, 48, 51, 55], // Fm9
      [46, 50, 53, 56, 60], // Bb13
      [51, 55, 58, 62, 65], // Ebmaj9
    ],
    chordsB: [
      [44, 48, 51, 55, 58], // Abmaj9
      [50, 53, 56, 60, 62], // Dm7b5
      [43, 47, 50, 53, 56], // G7b9
      [48, 51, 55, 58, 62], // Cm9
    ],
    chordsC: [
      [41, 44, 48, 51, 55], // Fm9
      [46, 50, 53, 56, 60], // Bb9
      [43, 46, 50, 53, 58], // Gm7
      [48, 52, 55, 58, 62], // C9
    ],
    scale: [67, 70, 72, 74, 75, 77, 79],
  }),
  buildTrack({
    name: '港湾微风 · 灯塔爵士',
    subtitle: 'Bossa Nova 切分吉他 · 暖阳海风',
    category: 'lofi',
    style: 'bossa',
    bpm: 94,
    totalBars: 64,
    melodySeed: 19,
    chords: [
      [53, 57, 60, 64, 67], // Fmaj9
      [50, 53, 57, 60, 64], // Dm9
      [55, 59, 62, 65, 69], // G13
      [48, 52, 55, 59, 62], // Cmaj9
    ],
    chordsB: [
      [48, 52, 55, 59, 64], // Cmaj9
      [47, 50, 53, 57, 62], // Bm7b5
      [52, 56, 59, 62, 67], // E7#9
      [45, 52, 55, 59, 64], // Am9
    ],
    chordsC: [
      [50, 53, 57, 60, 64], // Dm9
      [55, 59, 62, 65, 69], // G13
      [52, 55, 59, 62, 67], // Em9
      [45, 49, 52, 55, 59], // A13
    ],
    scale: [72, 74, 76, 79, 81, 83, 84],
  }),
  buildTrack({
    name: '深夜 Synth · 霓虹微风',
    subtitle: '模拟暖音垫 · 极简微醺脉冲',
    category: 'lofi',
    style: 'synth',
    bpm: 72,
    totalBars: 60,
    melodySeed: 20,
    chords: [
      [45, 52, 57, 59, 60], // Am9
      [41, 48, 53, 57, 60], // Fmaj7
      [48, 55, 60, 64, 67], // Cmaj7
      [43, 50, 55, 59, 62], // G6
    ],
    chordsB: [
      [41, 48, 53, 57, 64], // Fmaj9
      [43, 50, 55, 59, 64], // G6
      [45, 52, 57, 60, 64], // Am9
      [40, 47, 52, 55, 62], // Em7
    ],
    chordsC: [
      [50, 57, 60, 64, 65], // Dm9
      [45, 52, 57, 59, 64], // Am9
      [41, 48, 53, 55, 60], // Fadd9
      [43, 50, 55, 57, 62], // Gsus2
    ],
    scale: [69, 72, 74, 76, 79, 81, 84],
  }),

  // ==================== 4. 东方诗意与空灵音景（Oriental & Dream · 5 首） ====================
  buildTrack({
    name: '江南古琴 · 烟雨听茶',
    subtitle: '宫商角徵羽古琴滑音 · 烟雨竹笛',
    category: 'oriental',
    calm: true,
    style: 'guqin_tea',
    bpm: 54,
    totalBars: 56,
    melodySeed: 21,
    chords: [
      [50, 57, 62, 64, 69], // D 五声
      [47, 54, 59, 62, 66], // Bm 五声
      [43, 50, 55, 57, 62], // Gsus2
      [45, 52, 57, 59, 64], // Asus2
    ],
    chordsB: [
      [43, 50, 55, 59, 62], // Gmaj
      [45, 52, 57, 62, 64], // Asus4
      [42, 49, 54, 57, 61], // F#m7
      [47, 54, 57, 62, 66], // Bm7
    ],
    chordsC: [
      [40, 47, 52, 57, 59], // Em11
      [43, 50, 55, 57, 62], // Gsus2
      [45, 52, 57, 59, 64], // Asus2
      [50, 57, 62, 64, 69], // Dadd9
    ],
    scale: [62, 64, 66, 69, 71, 74, 76, 78, 81], // D 大调五声音阶
  }),
  buildTrack({
    name: '故宫古筝 · 银杏流年',
    subtitle: '古筝流水轮指 · 温润箫声铺底',
    category: 'oriental',
    calm: true,
    style: 'guzheng_autumn',
    bpm: 58,
    totalBars: 56,
    melodySeed: 22,
    chords: [
      [45, 52, 57, 60, 64], // Am 五声
      [41, 48, 53, 55, 60], // Fadd9
      [48, 55, 60, 62, 67], // Cadd9
      [43, 50, 55, 57, 62], // Gsus2
    ],
    chordsB: [
      [41, 48, 53, 57, 60], // Fmaj
      [43, 50, 55, 59, 62], // G6
      [40, 47, 52, 55, 60], // Em
      [45, 52, 57, 60, 62], // Am11
    ],
    chordsC: [
      [50, 57, 60, 62, 65], // Dm9
      [40, 47, 52, 55, 59], // Em7
      [41, 48, 53, 55, 60], // Fsus2
      [43, 50, 55, 57, 62], // Gsus2
    ],
    scale: [64, 67, 69, 72, 74, 76, 79, 81], // A 羽五声音阶
  }),
  buildTrack({
    name: '樱花风铃 · 暮色天台',
    subtitle: '和风十三弦筝 · 暮色风铃',
    category: 'oriental',
    style: 'koto',
    bpm: 70,
    totalBars: 60,
    melodySeed: 23,
    chords: [
      [43, 50, 55, 57, 59], // Gadd9
      [42, 49, 54, 57, 61], // F#m7
      [40, 47, 52, 55, 59], // Em7
      [50, 54, 57, 61, 64], // Dmaj9
    ],
    chordsB: [
      [48, 55, 59, 62, 64], // Cmaj9
      [47, 54, 59, 62, 66], // Bm7
      [40, 47, 52, 55, 62], // Em7
      [50, 57, 62, 64, 66], // Dadd9
    ],
    chordsC: [
      [45, 52, 57, 59, 64], // Am9
      [47, 54, 57, 62, 64], // Bm11
      [43, 50, 55, 57, 62], // Gsus2
      [50, 54, 57, 62, 64], // Dadd9
    ],
    scale: [71, 74, 76, 78, 81, 83, 86],
  }),
  buildTrack({
    name: '森林八音盒 · 树屋书馆',
    subtitle: '清脆钢片琴 · 森林长笛铺底',
    category: 'oriental',
    style: 'musicbox',
    bpm: 66,
    totalBars: 56,
    melodySeed: 24,
    chords: [
      [50, 54, 57, 61, 64], // Dmaj9
      [47, 54, 57, 61, 62], // Bm9
      [43, 50, 54, 59, 62], // Gmaj7
      [45, 52, 57, 61, 64], // Aadd9
    ],
    chordsB: [
      [43, 50, 54, 59, 66], // Gmaj9
      [45, 52, 57, 61, 64], // Aadd9
      [50, 57, 61, 64, 66], // Dmaj9
      [47, 54, 59, 61, 66], // Bm9
    ],
    chordsC: [
      [40, 47, 52, 55, 59], // Em9
      [42, 49, 54, 57, 61], // F#m7
      [43, 50, 54, 57, 62], // Gmaj9
      [45, 52, 55, 59, 64], // A11
    ],
    scale: [74, 76, 78, 81, 83, 85, 86],
  }),
  buildTrack({
    name: '星海漂流 · 太空舱',
    subtitle: '深空缓释星云 · 晶莹星辰琶音',
    category: 'oriental',
    calm: true,
    style: 'space',
    bpm: 54,
    totalBars: 56,
    melodySeed: 25,
    chords: [
      [48, 55, 60, 62, 67], // Cadd9
      [45, 52, 57, 59, 64], // Am9
      [41, 48, 53, 57, 62], // Fmaj13
      [43, 50, 55, 59, 64], // G6
    ],
    chordsB: [
      [41, 48, 53, 57, 64], // Fmaj9
      [48, 55, 60, 64, 67], // Cmaj7
      [43, 50, 55, 59, 64], // G6
      [45, 52, 57, 60, 67], // Am7
    ],
    chordsC: [
      [50, 57, 62, 64, 69], // Dm9/11
      [40, 47, 52, 59, 62], // Em7
      [41, 48, 53, 55, 60], // Fadd9
      [43, 50, 55, 57, 62], // Gsus2
    ],
    scale: [72, 74, 76, 79, 81, 83, 84, 86],
  }),
];

/** 10 套富有呼吸感与抒情线条的乐句动机（null 代表休止留白，杜绝机械音阶爬行） */
const PHRASE_MOTIFS: (number | null)[][] = [
  [0, 2, 4, null, 3, 2, 1, null],
  [4, null, 3, 2, 0, null, 2, 3],
  [2, 3, 5, 4, null, 2, 1, null],
  [0, null, 2, 4, 5, 4, 2, null],
  [5, 4, 2, null, 3, 1, 0, null],
  [1, 2, null, 4, 3, 2, null, 0],
  [3, 5, 6, 4, null, 2, 4, null],
  [0, 1, 2, null, 4, 3, 2, 1],
  [4, 2, null, 0, 2, 3, 5, null],
  [2, null, 4, 3, 1, 2, 0, null],
];

type SectionKey = 'intro' | 'verseA' | 'chorusB' | 'verseA2' | 'bridgeC' | 'climaxB' | 'outro';

interface MovementInfo {
  key: SectionKey;
  label: string;
  chordBank: 'A' | 'B' | 'C';
  intensity: number;
  octaveLift: number;
  sectionIndex: number;
}

function getMovement(absBar: number, totalBars: number): MovementInfo {
  const ratio = absBar / Math.max(1, totalBars);
  if (ratio < 0.14) {
    return { key: 'intro', label: '前奏 Intro', chordBank: 'A', intensity: 0.56, octaveLift: 0, sectionIndex: 0 };
  }
  if (ratio < 0.30) {
    return { key: 'verseA', label: '主歌 A', chordBank: 'A', intensity: 0.78, octaveLift: 0, sectionIndex: 1 };
  }
  if (ratio < 0.46) {
    return { key: 'chorusB', label: '展开 B', chordBank: 'B', intensity: 0.94, octaveLift: 1, sectionIndex: 2 };
  }
  if (ratio < 0.60) {
    return { key: 'verseA2', label: '变奏 A′', chordBank: 'A', intensity: 0.84, octaveLift: 0, sectionIndex: 3 };
  }
  if (ratio < 0.74) {
    return { key: 'bridgeC', label: '桥段 C', chordBank: 'C', intensity: 0.72, octaveLift: 0, sectionIndex: 4 };
  }
  if (ratio < 0.88) {
    return { key: 'climaxB', label: '高潮 B′', chordBank: 'B', intensity: 1.0, octaveLift: 1, sectionIndex: 5 };
  }
  // 尾声平滑渐弱
  const outroProg = Math.min(1, (ratio - 0.88) / 0.12);
  return {
    key: 'outro',
    label: '尾声 Outro',
    chordBank: 'A',
    intensity: Math.max(0.26, 0.65 * (1 - outroProg * 0.62)),
    octaveLift: 0,
    sectionIndex: 6,
  };
}

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** 确定性伪随机（0~1），确保人性化微起伏同时每个乐段和谐自然 */
function hash01(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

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
  private nextVinylPopTime = 0;
  private vinylCrackleOn = true;
  private vinylLevel = 0.42;
  private onCustomEnded: (() => void) | null = null;
  private onBuiltInEnded: (() => void) | null = null;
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

    // Calm / Headspace 级心理声学母带链：暖低频增益 + 3.3kHz 听觉抗疲劳衰减 + 模拟丝滑低通 + 3.2s 立体声教堂混响
    const lowWarm = ctx.createBiquadFilter();
    lowWarm.type = 'lowshelf';
    lowWarm.frequency.value = 135;
    lowWarm.gain.value = 2.6;

    const antiFatigue = ctx.createBiquadFilter();
    antiFatigue.type = 'peaking';
    antiFatigue.frequency.value = 3300;
    antiFatigue.Q.value = 0.9;
    antiFatigue.gain.value = -3.8;

    const warm = ctx.createBiquadFilter();
    warm.type = 'lowpass';
    warm.frequency.value = 4600;

    const reverb = ctx.createConvolver();
    reverb.buffer = this.makeRoomImpulse(3.2, 2.2);
    const revWet = ctx.createGain();
    revWet.gain.value = 0.44;

    const delayL = ctx.createDelay(1.5);
    delayL.delayTime.value = 0.38;
    const delayR = ctx.createDelay(1.5);
    delayR.delayTime.value = 0.54;
    const fb = ctx.createGain();
    fb.gain.value = 0.24;
    const wet = ctx.createGain();
    wet.gain.value = 0.16;

    this.musicBus.connect(lowWarm).connect(antiFatigue).connect(warm).connect(this.master);
    warm.connect(reverb).connect(revWet).connect(this.master);
    warm.connect(delayL);
    delayL.connect(fb).connect(delayR).connect(wet).connect(this.master);

    this.noise = { white: this.makeNoise('white'), pink: this.makeNoise('pink'), brown: this.makeNoise('brown') };
    this.buildAmbient();

    this.vinylGain = ctx.createGain();
    this.vinylGain.gain.value = 0;
    this.vinylGain.connect(this.master);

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
      const preDelay = Math.floor(ctx.sampleRate * (ch === 0 ? 0.018 : 0.026));
      for (let i = 0; i < len; i++) {
        if (i < preDelay) {
          d[i] = 0;
          continue;
        }
        const env = Math.pow(1 - (i - preDelay) / (len - preDelay), decay);
        const w = (Math.random() * 2 - 1) * env;
        lp = lp * 0.72 + w * 0.28;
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

    // 1. 雨声（Calm 级丝滑双层树叶细雨）
    const rain = mk('rain');
    const rainHp = ctx.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.value = 260;
    const rainLp = ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 2400;
    const rainSilk = ctx.createGain();
    rainSilk.gain.value = 0.78;
    rainHp.connect(rainLp).connect(rainSilk).connect(rain);
    this.loopNoise('pink', rainHp);
    const rumble = ctx.createGain();
    rumble.gain.value = 0.55;
    const rumbleLp = ctx.createBiquadFilter();
    rumbleLp.type = 'lowpass';
    rumbleLp.frequency.value = 320;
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

    // 3. 机械键盘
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

    // 5. 海浪拍岸
    const ocean = mk('ocean');
    const oceanLp = ctx.createBiquadFilter();
    oceanLp.type = 'lowpass';
    oceanLp.frequency.value = 900;
    const oceanAmp = ctx.createGain();
    oceanAmp.gain.value = 0.55;
    oceanLp.connect(oceanAmp).connect(ocean);
    this.loopNoise('pink', oceanLp);
    const waveLfo = ctx.createOscillator();
    waveLfo.frequency.value = 0.12;
    const waveAmpMod = ctx.createGain();
    waveAmpMod.gain.value = 0.35;
    const waveFreqMod = ctx.createGain();
    waveFreqMod.gain.value = 550;
    waveLfo.connect(waveAmpMod).connect(oceanAmp.gain);
    waveLfo.connect(waveFreqMod).connect(oceanLp.frequency);
    waveLfo.start();

    // 6. 列车铁轨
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

    // 9. 雪山微风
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

  setOnCustomEnded(cb: (() => void) | null) {
    this.onCustomEnded = cb;
  }

  setOnBuiltInEnded(cb: (() => void) | null) {
    this.onBuiltInEnded = cb;
  }

  /** 获取当前播放实时进度与乐章名（供黑胶面板进度条与时间展示） */
  getPlaybackProgress(): PlaybackProgress {
    if (this.track.src && this.audioEl) {
      const dur = Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0 ? this.audioEl.duration : 180;
      const elapsed = Math.min(dur, this.audioEl.currentTime || 0);
      return {
        elapsedSec: elapsed,
        durationSec: dur,
        progress: dur > 0 ? elapsed / dur : 0,
        sectionLabel: '本地无损',
        isCustom: true,
      };
    }
    const bpb = this.track.beatsPerBar ?? 4;
    const totalBeats = this.track.totalBars * bpb;
    const clampedBeat = Math.min(totalBeats, this.beat);
    const spb = 60 / this.track.bpm;
    const elapsedSec = clampedBeat * spb;
    const durationSec = totalBeats * spb;
    const absBar = Math.min(this.track.totalBars - 1, Math.floor(clampedBeat / bpb));
    const mv = getMovement(absBar, this.track.totalBars);
    return {
      elapsedSec,
      durationSec,
      progress: totalBeats > 0 ? clampedBeat / totalBeats : 0,
      sectionLabel: mv.label,
      isCustom: false,
    };
  }

  /** 点击进度条跳转曲目位置（0..1） */
  seekProgress(ratio: number) {
    const r = Math.max(0, Math.min(0.99, ratio));
    if (this.track.src && this.audioEl && Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0) {
      this.audioEl.currentTime = this.audioEl.duration * r;
      return;
    }
    const bpb = this.track.beatsPerBar ?? 4;
    const totalBeats = this.track.totalBars * bpb;
    this.beat = Math.floor(totalBeats * r);
    if (this.ctx) this.nextBeatTime = this.ctx.currentTime + 0.05;
  }

  setVinylCrackle(on: boolean, level = 0.42) {
    this.vinylCrackleOn = on;
    this.vinylLevel = level;
    if (!this.ctx) return;
    if (on && level > 0.01) {
      if (!this.vinyl) {
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 3200;
        bp.Q.value = 0.7;
        bp.connect(this.vinylGain);
        this.vinyl = this.loopNoise('pink', bp);
      }
      this.vinylGain.gain.setTargetAtTime(0.032 * level, this.ctx.currentTime, 0.2);
    } else if (this.vinylGain) {
      this.vinylGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
    }
  }

  setMusic(on: boolean, track: MusicTrack, loopSingle = false) {
    const ctx = this.ensure();
    const changed = track.name !== this.track.name || track.src !== this.track.src;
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
        this.audioEl.crossOrigin = 'anonymous';
        this.audioEl.onended = () => {
          if (!this.audioEl?.loop && this.onCustomEnded) this.onCustomEnded();
        };
      }
      this.audioEl.loop = loopSingle;
      void this.audioEl.play().catch(() => undefined);
    } else {
      this.audioEl?.pause();
    }
    this.setVinylCrackle(this.vinylCrackleOn, this.vinylLevel);
  }

  private vinylPop(t: number) {
    if (!this.ctx || !this.vinylCrackleOn || this.vinylLevel <= 0.01) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise.white;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800 + Math.random() * 3400;
    bp.Q.value = 3.2;
    const g = ctx.createGain();
    const peak = (0.018 + Math.random() * 0.032) * this.vinylLevel;
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.014);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t, Math.random() * 2, 0.018);
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const ahead = now + 0.25;

    if (this.musicOn && !this.track.src) {
      const bpb = this.track.beatsPerBar ?? 4;
      const totalBeats = this.track.totalBars * bpb;
      if (this.nextBeatTime < now - 0.5) this.nextBeatTime = now + 0.05;
      while (this.nextBeatTime < ahead) {
        if (this.beat >= totalBeats) {
          this.beat = 0;
          this.nextBeatTime += 0.9; // 曲间 0.9 秒温暖呼吸留白
          if (this.onBuiltInEnded) {
            this.onBuiltInEnded();
            break;
          }
        }
        this.playBeat(this.nextBeatTime, this.beat);
        this.nextBeatTime += 60 / this.track.bpm;
        this.beat++;
      }
    }
    if (this.vinylCrackleOn && this.vinylLevel > 0.01) {
      if (this.nextVinylPopTime < now) this.nextVinylPopTime = now + 0.12;
      while (this.nextVinylPopTime < ahead) {
        this.vinylPop(this.nextVinylPopTime);
        this.nextVinylPopTime += Math.random() < 0.25 ? 0.05 + Math.random() * 0.14 : 0.28 + Math.random() * 0.95;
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
        this.nextRailTime += 1.55;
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
    [0, 0.16, 0.58, 0.74].forEach((offset, idx) => {
      this.tone(t + offset, dest, idx % 2 === 0 ? 78 : 66, 0.11, 0.26, 'triangle', 0.004);
      this.burst(t + offset, dest, 0.06, 480, 1.2, 0.16);
    });
  }

  /** 根据乐章、小节与动机计算当前抒情旋律音高（带休止留白与和弦音落点，彻底告别循环感） */
  private pickPhraseNote(tr: MusicTrack, absBar: number, subStep: number, chord: number[], mv: MovementInfo): number | null {
    const phraseGroup = Math.floor(absBar / 2);
    const motifIdx = (tr.melodySeed * 3 + mv.sectionIndex * 2 + phraseGroup) % PHRASE_MOTIFS.length;
    const motif = PHRASE_MOTIFS[motifIdx];
    const deg = motif[subStep % motif.length];
    if (deg === null) return null;

    // 前奏与尾声增加自然留白，让听感更松弛呼吸
    const r = hash01(tr.melodySeed * 101 + absBar * 17 + subStep * 7);
    if (mv.key === 'intro' && r < 0.42) return null;
    if (mv.key === 'outro' && r < 0.52) return null;

    const scale = tr.scale;
    const baseIdx = (deg + (phraseGroup % 3) + (mv.sectionIndex % 2)) % scale.length;
    let note = scale[baseIdx];

    // 强拍优先向当前和弦三度/五度/九度音贴合，和声协和度极高
    if (subStep % 4 === 0 && chord.length >= 3) {
      const chordTone = chord[(deg + mv.sectionIndex) % chord.length];
      while (note - chordTone > 12) note -= 12;
      if (Math.abs((note % 12) - (chordTone % 12)) > 2) {
        note = chordTone + 12;
      }
    }

    // 副歌与高潮段落适度抬升八度，拉开情感层次
    if (mv.octaveLift > 0 && note < 76 && r > 0.35) note += 12;
    if (note > 88) note -= 12;
    return note;
  }

  private playBeat(t: number, beat: number) {
    const tr = this.track;
    const bus = this.musicBus;
    const bpb = tr.beatsPerBar ?? 4;
    const spb = 60 / tr.bpm;
    const absBar = Math.floor(beat / bpb);
    const inBar = beat % bpb;
    const mv = getMovement(absBar, tr.totalBars);

    // 根据乐章切换 A / B / C 三套独立和声进行 + 每 8 小节做转位变化
    const bank = mv.chordBank === 'B' ? tr.chordsB : mv.chordBank === 'C' ? tr.chordsC : tr.chords;
    const barInBank = absBar % bank.length;
    const rawChord = bank[barInBank];
    const invert = Math.floor(absBar / 4) % 2 === 1 && mv.key !== 'intro';
    const chord = invert ? [...rawChord.slice(1), rawChord[0] + 12] : rawChord;
    const rootNote = rawChord[0];

    const dyn = mv.intensity;
    const human = (hash01(beat * 13 + tr.melodySeed) - 0.5) * 0.016;
    const tH = Math.max(t, t + human);

    // 本拍与后半拍的两个乐句音符（含休止留白）
    const stepA = (absBar % 2) * bpb + inBar;
    const melA = this.pickPhraseNote(tr, absBar, stepA, rawChord, mv);
    const melB = this.pickPhraseNote(tr, absBar, stepA + 1, rawChord, mv);
    const isRich = mv.key === 'chorusB' || mv.key === 'climaxB';
    const isBridge = mv.key === 'bridgeC';
    const panSwing = Math.sin(absBar * 0.65 + inBar * 0.5) * 0.34;

    switch (tr.style) {
      case 'felt_piano': {
        if (inBar === 0) {
          this.feltPiano(t, rootNote - 12, spb * 4.8, 0.092 * dyn, -0.22);
          const notes = mv.key === 'intro' || mv.key === 'outro' ? chord.slice(0, 3) : chord.slice(0, 4);
          notes.forEach((n, i) => {
            this.feltPiano(t + i * 0.06, n, spb * 4.4, 0.048 * dyn, -0.35 + i * 0.24);
          });
          if (isRich || isBridge) {
            this.warmCelloPad(t, rootNote, spb * 4.6, 0.032 * dyn, 0.18);
          }
        }
        if (melA !== null) {
          this.feltPiano(tH, melA, spb * 2.9, 0.048 * dyn, panSwing);
        }
        if (inBar === 2 && melB !== null && mv.key !== 'outro') {
          this.feltPiano(t + spb * 0.52, melB, spb * 2.2, 0.034 * dyn, -panSwing);
        }
        if (inBar === 3 && (isRich || mv.key === 'verseA2')) {
          this.feltPiano(t + spb * 0.45, chord[2] + 12, spb * 2.4, 0.03 * dyn, 0.28);
        }
        break;
      }

      case 'alpha_flow': {
        if (inBar === 0) {
          this.binauralAlpha(t, spb * 4.25, 0.024 * Math.min(1, dyn + 0.15));
          chord.slice(0, 4).forEach((n, i) => {
            this.warmCelloPad(t + i * 0.09, n, spb * 4.7, 0.032 * dyn, -0.42 + i * 0.28);
          });
          this.warmCelloPad(t, rootNote - 12, spb * 4.8, 0.056 * dyn, 0);
        }
        if (melA !== null && (inBar === 0 || inBar === 2 || isRich)) {
          this.feltPiano(tH + spb * 0.18, melA, spb * 3.4, 0.034 * dyn, panSwing);
        }
        if (isBridge && inBar === 2) {
          this.templeBowl(t, chord[1] + 12, spb * 4.0, 0.032 * dyn, -0.25);
        }
        break;
      }

      case 'theta_drift': {
        if (inBar === 0) {
          this.binauralTheta(t, spb * 4.25, 0.026 * Math.min(1, dyn + 0.12));
          this.warmCelloPad(t, rootNote - 12, spb * 4.9, 0.06 * dyn, 0);
          chord.slice(0, 3).forEach((n, i) => {
            this.warmCelloPad(t + i * 0.14, n, spb * 4.6, 0.028 * dyn, -0.38 + i * 0.38);
          });
        }
        if (melA !== null && inBar % 2 === 0) {
          this.celticHarp(tH + spb * 0.25, melA, spb * 3.2, 0.034 * dyn, panSwing);
        }
        if ((isRich || isBridge) && inBar === 3) {
          this.templeBowl(t, chord[2] + 12, spb * 3.8, 0.028 * dyn, -panSwing);
        }
        break;
      }

      case 'bowl_meditation': {
        if (inBar === 0) {
          this.warmCelloPad(t, rootNote - 12, spb * 4.9, 0.058 * dyn, 0);
          this.templeBowl(t + 0.05, rootNote + 12, spb * 4.5, 0.062 * dyn, -0.32);
        }
        if (inBar === 2) {
          this.templeBowl(t, chord[2] + 12, spb * 3.9, 0.048 * dyn, 0.34);
        }
        if (melA !== null && (inBar === 1 || inBar === 3)) {
          if (isBridge) {
            this.woodenFlute(tH, melA, spb * 2.8, 0.032 * dyn, panSwing);
          } else {
            this.templeBowl(tH + spb * 0.3, melA, spb * 3.2, 0.028 * dyn, panSwing);
          }
        }
        break;
      }

      case 'aurora_cello': {
        if (inBar === 0) {
          this.warmCelloPad(t, rootNote - 12, spb * 4.7, 0.068 * dyn, -0.18);
          this.warmCelloPad(t + 0.12, chord[1], spb * 4.5, 0.044 * dyn, 0.24);
          this.warmCelloPad(t + 0.26, chord[3], spb * 4.4, 0.034 * dyn, -0.32);
          if (isRich) this.warmCelloPad(t + 0.35, chord[4] ?? chord[2] + 12, spb * 4.2, 0.026 * dyn, 0.38);
        }
        if (melA !== null && (inBar === 1 || inBar === 3 || isRich)) {
          this.feltPiano(tH + spb * 0.2, melA, spb * 3.0, 0.038 * dyn, panSwing);
        }
        break;
      }

      case 'nordic_harp': {
        const arp = [0, 2, 1, 3, 4, 2, 3, 1];
        if (inBar === 0) {
          this.warmCelloPad(t, rootNote - 12, spb * 4.7, 0.052 * dyn, 0);
          if (isRich) this.warmCelloPad(t + 0.15, chord[2], spb * 4.4, 0.028 * dyn, -0.25);
        }
        for (let k = 0; k < 2; k++) {
          if (mv.key === 'outro' && k === 1) continue;
          const idx = arp[(inBar * 2 + k + absBar) % arp.length] % chord.length;
          this.celticHarp(t + k * spb * 0.5, chord[idx] + (k === 1 && isRich ? 12 : 0), spb * 2.8, 0.048 * dyn, -0.35 + k * 0.7);
        }
        if (melA !== null && inBar % 2 === 0) {
          this.woodenFlute(tH + spb * 0.1, melA, spb * 2.6, 0.032 * dyn, panSwing);
        }
        break;
      }

      case 'alpine_flute': {
        if (inBar === 0) {
          this.warmCelloPad(t, rootNote - 12, spb * 4.6, 0.054 * dyn, -0.15);
          chord.slice(0, 3).forEach((n, i) => {
            this.celticHarp(t + i * 0.08, n, spb * 3.4, 0.038 * dyn, -0.3 + i * 0.3);
          });
        }
        if (melA !== null) {
          this.woodenFlute(tH, melA, spb * 2.4, 0.046 * dyn, panSwing * 0.7);
        }
        if (inBar === 2 && melB !== null && mv.key !== 'intro') {
          this.celticHarp(t + spb * 0.5, melB, spb * 2.2, 0.034 * dyn, -panSwing);
        }
        break;
      }

      case 'ghibli_waltz': {
        // 3/4 暖心圆舞曲：1 拍低音 + 2、3 拍轻盈和弦 + 久石让式抒情主旋律与弦乐呼应
        if (inBar === 0) {
          this.feltPiano(t, rootNote - 12, spb * 3.2, 0.085 * dyn, -0.2);
          if (isRich || isBridge) {
            this.warmCelloPad(t, rootNote, spb * 3.4, 0.044 * dyn, 0.18);
          }
        } else {
          chord.slice(1, 4).forEach((n, i) => {
            this.feltPiano(t + i * 0.015, n, spb * 1.4, 0.034 * dyn, -0.25 + i * 0.25);
          });
        }
        if (melA !== null) {
          this.feltPiano(tH, melA, spb * 2.2, 0.054 * dyn, panSwing);
        }
        if (inBar === 2 && melB !== null && isRich) {
          this.feltPiano(t + spb * 0.5, melB, spb * 1.5, 0.038 * dyn, -panSwing);
        }
        break;
      }

      case 'impressionist': {
        // 德彪西印象派流水九和弦琶音 + 柔焦钟琴泛音
        if (inBar === 0) {
          this.feltPiano(t, rootNote - 12, spb * 4.8, 0.075 * dyn, -0.28);
        }
        const steps = mv.key === 'outro' ? 2 : 3;
        for (let k = 0; k < steps; k++) {
          const n = chord[(inBar * 2 + k + mv.sectionIndex) % chord.length] + (k === 2 ? 12 : 0);
          this.feltPiano(t + (k * spb) / steps, n, spb * 2.9, 0.038 * dyn, -0.35 + k * 0.35);
        }
        if (melA !== null && (inBar === 0 || inBar === 2)) {
          this.bell(tH + spb * 0.15, melA, spb * 3.2, 0.026 * dyn, panSwing);
        }
        if (isRich && inBar === 0) {
          this.warmCelloPad(t, chord[2], spb * 4.6, 0.026 * dyn, 0.2);
        }
        break;
      }

      case 'piano': {
        const pattern = mv.key === 'chorusB' || mv.key === 'climaxB' ? [0, 2, 4, 3, 2, 4, 1, 3] : [0, 1, 2, 4, 3, 2, 1, 3];
        const count = mv.key === 'intro' || mv.key === 'outro' ? 1 : 2;
        for (let k = 0; k < count; k++) {
          const idx = pattern[(inBar * 2 + k) % pattern.length] % chord.length;
          this.feltPiano(t + k * spb * 0.5, chord[idx] + 12, spb * 2.5, 0.048 * dyn, -0.25 + k * 0.5);
        }
        if (inBar === 0) {
          this.feltPiano(t, rootNote - 12, spb * 4.3, 0.072 * dyn, -0.2);
          if (isRich) this.warmCelloPad(t, chord[1], spb * 4.4, 0.03 * dyn, 0.15);
        }
        if (melA !== null) {
          this.feltPiano(tH + spb * 0.25, melA, spb * 2.4, 0.046 * dyn, panSwing);
        }
        break;
      }

      case 'guitar':
      case 'fingerstyle': {
        const isFolk = tr.style === 'fingerstyle';
        const pickOrder = isFolk ? [0, 2, 4, 1, 3, 2, 4, 3] : [0, 2, 3, 4, 2, 3, 1, 4];
        for (let k = 0; k < 2; k++) {
          if (mv.key === 'outro' && k === 1) continue;
          const n = chord[pickOrder[(inBar * 2 + k + mv.sectionIndex) % pickOrder.length] % chord.length];
          this.guitar(t + k * spb * 0.5, n + 12, spb * 1.9, 0.056 * dyn, -0.22 + k * 0.44);
        }
        if (inBar === 0) {
          this.guitar(t, rootNote, spb * 3.8, 0.075 * dyn, -0.15);
          if (isFolk && (isRich || isBridge)) {
            this.warmCelloPad(t, rootNote - 12, spb * 4.3, 0.045 * dyn, 0.12);
          } else {
            this.pad(t, chord[2] + 12, spb * 4.2, 0.024 * dyn);
          }
        }
        if (melA !== null && (inBar === 1 || inBar === 3 || isRich)) {
          this.guitar(tH + spb * 0.5, melA, spb * 1.9, 0.046 * dyn, panSwing);
        }
        break;
      }

      case 'alpine': {
        if (inBar === 0) {
          this.warmCelloPad(t, rootNote - 12, spb * 4.5, 0.068 * dyn, -0.18);
          this.warmCelloPad(t + 0.1, chord[2], spb * 4.2, 0.032 * dyn, 0.25);
        }
        const n = chord[(inBar * 2 + mv.sectionIndex) % chord.length] + 12;
        this.celticHarp(t, n, spb * 2.4, 0.044 * dyn, -0.25);
        if (melA !== null) {
          this.feltPiano(tH + spb * 0.5, melA, spb * 2.4, 0.042 * dyn, panSwing);
        }
        break;
      }

      case 'lofi':
      case 'shibuya_lofi':
      case 'vinyl_chill': {
        const playDrums = mv.key !== 'intro' && mv.key !== 'outro' && !(isBridge && absBar % 2 === 0);
        if (inBar === 0) {
          chord.forEach((n, i) => {
            if (tr.style === 'vinyl_chill') {
              this.guitar(t + i * 0.024, n, spb * 3.8, 0.048 * dyn, -0.3 + i * 0.15);
            } else {
              this.epiano(t + i * 0.022, n, spb * 4.0, 0.052 * dyn, -0.28 + i * 0.14);
            }
          });
          this.tone(t, bus, midiToFreq(rootNote - 12), spb * 3.6, 0.11 * dyn, 'sine', 0.03);
          if (isRich) this.pad(t, chord[2] + 12, spb * 4.2, 0.022 * dyn);
        }
        if (tr.style === 'shibuya_lofi' && inBar === 2 && (isRich || mv.key === 'verseA2')) {
          chord.slice(1, 4).forEach((n, i) => this.epiano(t + spb * 0.5 + i * 0.018, n, spb * 1.6, 0.034 * dyn, 0.2));
        }
        if (melA !== null) {
          if (tr.style === 'vinyl_chill') {
            this.guitar(tH + spb * 0.5, melA, spb * 1.8, 0.044 * dyn, panSwing);
          } else {
            this.epiano(tH + spb * 0.5, melA, spb * 1.9, 0.044 * dyn, panSwing);
          }
        }
        if (playDrums) {
          if (inBar === 0 || (inBar === 2 && absBar % 2 === 1)) this.kick(t, 0.28 * dyn);
          if (inBar === 1 || inBar === 3) this.burst(t, bus, 0.16, 1750, 0.7, 0.12 * dyn);
          this.burst(t, bus, 0.032, 7600, 0.5, 0.032 * dyn, 'highpass');
          this.burst(t + spb * 0.55, bus, 0.028, 7600, 0.5, 0.022 * dyn, 'highpass');
        }
        break;
      }

      case 'jazz':
      case 'midnight_jazz': {
        const playBrushes = mv.key !== 'intro' && mv.key !== 'outro';
        if (inBar === 0 || (inBar === 2 && mv.key !== 'outro')) {
          const offset = inBar === 2 ? spb * 0.66 : 0;
          chord.slice(0, 4).forEach((n, i) => {
            this.epiano(t + offset + i * 0.014, n + (tr.style === 'jazz' ? 12 : 0), spb * 2.1, 0.042 * dyn, -0.25 + i * 0.18);
          });
        }
        if (melA !== null) {
          if (tr.style === 'midnight_jazz' && (mv.key === 'chorusB' || mv.key === 'bridgeC' || mv.key === 'climaxB')) {
            this.warmSax(tH + spb * 0.2, melA - 12, spb * 2.4, 0.048 * dyn, panSwing);
          } else {
            this.feltPiano(tH + spb * 0.33, melA, spb * 1.9, 0.042 * dyn, panSwing);
          }
        }
        // 行走贝斯（Walking Bass）
        const walk = [rootNote, chord[1], chord[2], rootNote + (barInBank % 2 === 0 ? 2 : -1)][inBar] - 12;
        this.tone(t, bus, midiToFreq(walk), spb * 0.95, 0.125 * dyn, 'triangle', 0.015);
        if (playBrushes) {
          this.burst(t, bus, 0.14, 4800, 0.4, 0.032 * dyn);
          this.burst(t + spb * 0.66, bus, 0.07, 6800, 0.5, 0.02 * dyn, 'highpass');
        }
        break;
      }

      case 'bossa': {
        const playPerc = mv.key !== 'intro' && mv.key !== 'outro';
        if (inBar === 0 || inBar === 2) {
          this.tone(t, bus, midiToFreq(rootNote - 12 + (inBar === 2 ? 7 : 0)), spb * 1.5, 0.12 * dyn, 'sine', 0.012);
        }
        if (inBar === 0 || inBar === 1 || inBar === 3) {
          chord.slice(1, 4).forEach((n, i) => {
            this.guitar(t + (inBar === 1 ? spb * 0.5 : 0) + i * 0.012, n + 12, spb * 1.0, 0.036 * dyn, -0.2 + i * 0.2);
          });
        }
        if (melA !== null && (inBar === 0 || inBar === 2 || isRich)) {
          this.epiano(tH + spb * 0.5, melA, spb * 1.8, 0.042 * dyn, panSwing);
        }
        if (playPerc) this.burst(t, bus, 0.04, 6200, 0.6, 0.022 * dyn, 'highpass');
        break;
      }

      case 'guqin_tea': {
        // 江南古琴滑音拨弦 + 烟雨竹笛长音呼应
        if (inBar === 0) {
          this.guqinPluck(t, rootNote, spb * 4.4, 0.076 * dyn, -0.2);
          this.warmCelloPad(t + 0.1, rootNote - 12, spb * 4.8, 0.038 * dyn, 0);
        }
        if (inBar === 2) {
          this.guqinPluck(t + spb * 0.15, chord[2], spb * 3.2, 0.056 * dyn, 0.25);
        }
        if (melA !== null) {
          if (isRich || isBridge) {
            this.woodenFlute(tH + spb * 0.12, melA, spb * 2.8, 0.044 * dyn, panSwing);
          } else {
            this.guqinPluck(tH + spb * 0.25, melA, spb * 2.9, 0.048 * dyn, panSwing);
          }
        }
        break;
      }

      case 'guzheng_autumn': {
        // 古筝流水琶音 + 温润洞箫
        if (inBar === 0) {
          this.warmCelloPad(t, rootNote - 12, spb * 4.6, 0.044 * dyn, 0);
          chord.forEach((n, i) => {
            this.guqinPluck(t + i * 0.075, n + 12, spb * 3.0, 0.036 * dyn, -0.35 + i * 0.18);
          });
        }
        if (inBar === 2 && mv.key !== 'outro') {
          this.guqinPluck(t, chord[1] + 12, spb * 2.5, 0.042 * dyn, 0.22);
          this.guqinPluck(t + spb * 0.5, chord[3] + 12, spb * 2.4, 0.038 * dyn, -0.22);
        }
        if (melA !== null && (inBar === 1 || inBar === 3 || isRich)) {
          this.woodenFlute(tH + spb * 0.15, melA, spb * 2.6, 0.038 * dyn, panSwing);
        }
        break;
      }

      case 'koto': {
        const idx = (inBar * 2 + absBar) % chord.length;
        this.guitar(t, chord[idx] + 12, spb * 1.8, 0.052 * dyn, panSwing);
        if (inBar === 0) {
          this.guitar(t, rootNote, spb * 3.8, 0.068 * dyn, -0.2);
          if (isRich) this.pad(t, chord[2] + 12, spb * 4.2, 0.025 * dyn);
        }
        if (melA !== null && (inBar === 1 || inBar === 3)) {
          this.bell(tH + spb * 0.5, melA + 12, spb * 2.2, 0.026 * dyn, -panSwing);
        }
        break;
      }

      case 'musicbox': {
        if (inBar === 0) {
          this.pad(t, rootNote + 12, spb * 4.2, 0.028 * dyn);
          this.pad(t, chord[2] + 12, spb * 4.2, 0.022 * dyn);
        }
        const n1 = chord[(inBar * 2 + mv.sectionIndex) % chord.length] + 24;
        this.bell(t, n1, spb * 2.4, 0.032 * dyn, -0.25);
        if (melA !== null && inBar % 2 === 1) {
          this.bell(tH + spb * 0.5, melA + 12, spb * 2.2, 0.028 * dyn, 0.25);
        }
        if (isRich && inBar === 2 && melB !== null) {
          this.woodenFlute(t, melB, spb * 2.4, 0.026 * dyn, 0);
        }
        break;
      }

      case 'space': {
        if (inBar === 0) {
          chord.slice(0, 4).forEach((n, i) => this.warmCelloPad(t + i * 0.12, n + 12, spb * 4.8, 0.024 * dyn, -0.4 + i * 0.27));
          this.tone(t, bus, midiToFreq(rootNote - 12), spb * 4.6, 0.088 * dyn, 'sine', 0.35);
        }
        if (melA !== null) {
          this.bell(tH + spb * 0.25, melA + 12, spb * 2.8, 0.024 * dyn, panSwing);
        }
        if (isBridge && inBar === 2) {
          this.celticHarp(t, chord[3] + 12, spb * 3.4, 0.032 * dyn, -panSwing);
        }
        break;
      }

      default: {
        // 深夜模拟暖合成器
        if (inBar === 0) {
          chord.slice(0, 4).forEach((n, i) => this.warmCelloPad(t + i * 0.08, n + 12, spb * 4.4, 0.026 * dyn, -0.35 + i * 0.24));
          this.tone(t, bus, midiToFreq(rootNote - 12), spb * 4.0, 0.095 * dyn, 'sine', 0.15);
        }
        if (melA !== null && (inBar === 1 || inBar === 2 || isRich)) {
          this.epiano(tH, melA, spb * 2.5, 0.038 * dyn, panSwing);
        }
        break;
      }
    }
  }

  private harborAccent(t: number) {
    const dest = this.ambientGains.harbor;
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

  private epiano(t: number, midi: number, dur: number, gain: number, pan = 0) {
    const f = midiToFreq(midi);
    const out = this.withPan(pan, this.musicBus);
    this.tone(t, out, f, dur, gain, 'sine', 0.015);
    this.tone(t, out, f * 2.001, dur * 0.35, gain * 0.22, 'triangle', 0.005);
  }

  private guitar(t: number, midi: number, dur: number, gain: number, pan = 0) {
    const f = midiToFreq(midi);
    const out = this.withPan(pan, this.musicBus);
    this.tone(t, out, f, dur, gain, 'triangle', 0.004);
    this.tone(t, out, f * 2.998, dur * 0.18, gain * 0.11, 'sine', 0.003);
  }

  private bell(t: number, midi: number, dur: number, gain: number, pan = 0) {
    const f = midiToFreq(midi);
    const out = this.withPan(pan, this.musicBus);
    this.tone(t, out, f, dur, gain, 'sine', 0.003);
    this.tone(t, out, f * 2.756, dur * 0.35, gain * 0.2, 'sine', 0.003);
  }

  private pad(t: number, midi: number, dur: number, gain: number) {
    const f = midiToFreq(midi);
    this.tone(t, this.musicBus, f, dur, gain, 'sine', 0.45);
    this.tone(t, this.musicBus, f * 1.003, dur, gain * 0.7, 'triangle', 0.55);
  }

  /** Calm 级近麦毛毡钢琴（柔锤动态低通包络 + 轻微双弦失谐 + 立体声定位） */
  private feltPiano(t: number, midi: number, dur: number, gain: number, pan = 0) {
    const ctx = this.ctx!;
    const f = midiToFreq(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2200, f * 4.5), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(380, f * 1.5), t + Math.min(1.6, dur * 0.7));
    filter.Q.value = 0.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.022);
    g.gain.exponentialRampToValueAtTime(gain * 0.38, t + Math.min(0.65, dur * 0.35));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const out = this.withPan(pan, this.musicBus);
    filter.connect(g).connect(out);

    const o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = f * 1.0018;
    const oSub = ctx.createOscillator();
    oSub.type = 'sine';
    oSub.frequency.value = f * 2;
    const subG = ctx.createGain();
    subG.gain.value = 0.14;

    o1.connect(filter);
    o2.connect(filter);
    oSub.connect(subG).connect(filter);

    o1.start(t);
    o2.start(t);
    oSub.start(t);
    o1.stop(t + dur + 0.08);
    o2.stop(t + dur + 0.08);
    oSub.stop(t + dur + 0.08);
  }

  /** Headspace 级极光呼吸感大提琴 / 弦乐垫 */
  private warmCelloPad(t: number, midi: number, dur: number, gain: number, pan = 0) {
    const ctx = this.ctx!;
    const f = midiToFreq(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(260, f * 1.4), t);
    filter.frequency.linearRampToValueAtTime(Math.min(1800, f * 3.2), t + dur * 0.45);
    filter.frequency.exponentialRampToValueAtTime(Math.max(240, f * 1.3), t + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(1.4, dur * 0.35));
    g.gain.linearRampToValueAtTime(gain * 0.78, t + dur * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const out = this.withPan(pan, this.musicBus);
    filter.connect(g).connect(out);

    [-0.0035, 0.0035].forEach((detuneRatio, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 0 ? 'sawtooth' : 'triangle';
      o.frequency.value = f * (1 + detuneRatio);
      const og = ctx.createGain();
      og.gain.value = idx === 0 ? 0.38 : 0.65;
      o.connect(og).connect(filter);
      o.start(t);
      o.stop(t + dur + 0.1);
    });
  }

  /** Calm 级立体声凯尔特竖琴（温润拨弦低通包络 + 晶莹二次泛音） */
  private celticHarp(t: number, midi: number, dur: number, gain: number, pan = 0) {
    const ctx = this.ctx!;
    const f = midiToFreq(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3400, f * 5.2), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(460, f * 1.7), t + Math.min(1.4, dur * 0.6));

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(gain * 0.32, t + Math.min(0.5, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    filter.connect(g).connect(this.withPan(pan, this.musicBus));
    const o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.value = f;
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = f * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.22;
    o1.connect(filter);
    o2.connect(g2).connect(filter);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.06);
    o2.stop(t + dur + 0.06);
  }

  /** 东方古琴 / 古筝拨弦（细腻滑音吟揉 + 桐木共鸣体） */
  private guqinPluck(t: number, midi: number, dur: number, gain: number, pan = 0) {
    const ctx = this.ctx!;
    const f = midiToFreq(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2600, f * 4.2), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, f * 1.35), t + Math.min(1.8, dur * 0.75));
    filter.Q.value = 1.1;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    filter.connect(g).connect(this.withPan(pan, this.musicBus));
    const o = ctx.createOscillator();
    o.type = 'triangle';
    // 微妙起音滑音（吟揉古韵）
    o.frequency.setValueAtTime(f * 0.985, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.085);
    const oHarm = ctx.createOscillator();
    oHarm.type = 'sine';
    oHarm.frequency.value = f * 2.002;
    const hg = ctx.createGain();
    hg.gain.value = 0.2;

    o.connect(filter);
    oHarm.connect(hg).connect(filter);
    o.start(t);
    oHarm.start(t);
    o.stop(t + dur + 0.08);
    oHarm.stop(t + dur + 0.08);
  }

  /** 气声木笛 / 江南竹笛（柔起音 + 温和自然颤音 + 轻柔气声） */
  private woodenFlute(t: number, midi: number, dur: number, gain: number, pan = 0) {
    const ctx = this.ctx!;
    const f = midiToFreq(midi);
    const out = this.withPan(pan, this.musicBus);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.28, dur * 0.25));
    g.gain.linearRampToValueAtTime(gain * 0.8, t + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(out);

    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;

    // 4.8Hz 自然演奏颤音
    const vib = ctx.createOscillator();
    vib.frequency.value = 4.8;
    const vibG = ctx.createGain();
    vibG.gain.value = f * 0.006;
    vib.connect(vibG).connect(o.frequency);

    // 轻柔气声层
    const breath = ctx.createBufferSource();
    breath.buffer = this.noise.pink;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = Math.min(3200, f * 2.2);
    bp.Q.value = 4.5;
    const bg = ctx.createGain();
    bg.gain.value = 0.08;
    breath.connect(bp).connect(bg).connect(g);

    o.connect(g);
    o.start(t);
    vib.start(t);
    breath.start(t, Math.random() * 2, dur + 0.05);
    o.stop(t + dur + 0.08);
    vib.stop(t + dur + 0.08);
  }

  /** 深夜蓝调柔光萨克斯风 / 柔音号 */
  private warmSax(t: number, midi: number, dur: number, gain: number, pan = 0) {
    const ctx = this.ctx!;
    const f = midiToFreq(midi);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(400, f * 1.6), t);
    filter.frequency.linearRampToValueAtTime(Math.min(2000, f * 3.4), t + dur * 0.35);
    filter.frequency.exponentialRampToValueAtTime(Math.max(360, f * 1.5), t + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.24, dur * 0.2));
    g.gain.linearRampToValueAtTime(gain * 0.78, t + dur * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    filter.connect(g).connect(this.withPan(pan, this.musicBus));

    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.985, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.09);

    const vib = ctx.createOscillator();
    vib.frequency.value = 5.1;
    const vg = ctx.createGain();
    vg.gain.value = f * 0.007;
    vib.connect(vg).connect(o.frequency);

    o.connect(filter);
    o.start(t);
    vib.start(t);
    o.stop(t + dur + 0.08);
    vib.stop(t + dur + 0.08);
  }

  /** Headspace 级真实 10Hz 立体声双耳α脑波（左耳 174Hz / 右耳 184Hz） */
  private binauralAlpha(t: number, dur: number, gain: number) {
    this.binauralPair(t, dur, gain, 174, 184);
  }

  /** Headspace 级真实 6Hz 立体声双耳θ深度潜航波（左耳 136.1Hz / 右耳 142.1Hz） */
  private binauralTheta(t: number, dur: number, gain: number) {
    this.binauralPair(t, dur, gain, 136.1, 142.1);
  }

  private binauralPair(t: number, dur: number, gain: number, freqL: number, freqR: number) {
    const ctx = this.ctx!;
    const pairs: [number, number][] = [
      [freqL, -0.85],
      [freqR, 0.85],
    ];
    pairs.forEach(([freq, pan]) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(gain, t + 1.1);
      g.gain.linearRampToValueAtTime(gain, t + Math.max(1.2, dur - 1.1));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.withPan(pan, this.musicBus));
      o.start(t);
      o.stop(t + dur + 0.08);
    });
  }

  /** Calm 级立体声喜马拉雅颂钵 */
  private templeBowl(t: number, midi: number, dur: number, gain: number, pan = 0) {
    const f = midiToFreq(midi);
    const out = this.withPan(pan, this.musicBus);
    this.tone(t, out, f, dur, gain, 'sine', 0.08);
    this.tone(t, out, f + 1.6, dur * 0.92, gain * 0.52, 'sine', 0.12);
    this.tone(t, out, f * 2.756, dur * 0.55, gain * 0.22, 'sine', 0.05);
    this.tone(t, out, f * 5.404, dur * 0.28, gain * 0.06, 'sine', 0.03);
  }

  private withPan(pan: number, dest: AudioNode): AudioNode {
    const ctx = this.ctx!;
    if (typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      p.connect(dest);
      return p;
    }
    return dest;
  }

  private kick(t: number, peak = 0.28) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(112, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
    g.gain.setValueAtTime(peak, t);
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

  /** 空灵治愈西藏颂钵余韵 */
  singingBowl() {
    const ctx = this.ensure();
    const t = ctx.currentTime + 0.02;
    const partials: [number, number, number][] = [
      [256, 3.8, 0.11],
      [258.5, 3.6, 0.055],
      [718, 2.8, 0.04],
      [1340, 2.1, 0.018],
    ];
    partials.forEach(([f, dur, gain]) => {
      this.tone(t, this.master, f, dur, gain, 'sine', 0.03);
    });
  }

  /** 海港黄铜船钟 */
  shipBell() {
    const ctx = this.ensure();
    const t = ctx.currentTime + 0.02;
    [0, 0.34].forEach((offset) => {
      this.tone(t + offset, this.master, 880, 1.5, 0.085, 'sine', 0.004);
      this.tone(t + offset, this.master, 1765, 1.1, 0.032, 'sine', 0.004);
      this.tone(t + offset, this.master, 2610, 0.7, 0.018, 'triangle', 0.004);
    });
  }

  /** 雪山木屋添柴旺火音效 */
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

  /** 可爱宠物互动声效 */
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

export function formatTrackDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
