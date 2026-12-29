'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Command, CornerDownLeft, X } from 'lucide-react';
import { useRoomStore, type WeatherFx } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useTimerStore } from '@/stores/useTimerStore';
import { useAudioStore, SOUND_PRESETS } from '@/stores/useAudioStore';
import { useTodoStore } from '@/stores/useTodoStore';
import { getAudioEngine, MUSIC_TRACKS } from '@/lib/audioEngine';
import { toggleDocumentPiP } from '@/lib/pipController';
import { SEATS } from '@/constants/seats';
import type { LightingMood, ThemeId } from '@/types';

type CmdCat = 'all' | 'action' | 'scene' | 'weather' | 'music';

interface CommandItem {
  id: string;
  cat: Exclude<CmdCat, 'all'>;
  emoji: string;
  title: string;
  subtitle: string;
  badge?: string;
  keywords: string;
  run: () => void;
}

const SCENE_LIST: { id: ThemeId; name: string; emoji: string; desc: string; kw: string }[] = [
  { id: 'jiangnan_teahouse', name: '江南烟雨茶舍', emoji: '🏮', desc: '小桥乌篷 · 粉墙黛瓦烟雨', kw: 'jiangnan china tea rain guofeng 中国 国风 茶馆' },
  { id: 'shanghai_bund', name: '上海外滩陆家嘴', emoji: '🌆', desc: '东方明珠 · 黄浦江夜游船', kw: 'shanghai bund china city night 魔都 外滩 国风' },
  { id: 'beijing_siheyuan', name: '故宫秋韵红墙书院', emoji: '🍂', desc: '红墙金瓦 · 百年银杏落叶', kw: 'beijing forbidden city autumn ginkgo 北京 故宫 国风' },
  { id: 'nyc_winter', name: '纽约第五大道雪夜', emoji: '🎄', desc: '实景雪街 · 圣诞树与暖炉', kw: 'nyc new york fifth avenue snow christmas 纽约 雪景' },
  { id: 'manhattan_park', name: '曼哈顿中央公园雨夜', emoji: '🌃', desc: '高空俯瞰 · 树海与湿润大道', kw: 'manhattan central park rain city 纽约 曼哈顿' },
  { id: 'snow_chalet', name: '金色晨曦雪林木屋', emoji: '🏔️', desc: '晨光光柱 · 炊烟童话雪屋', kw: 'snow chalet mountain cabin fire 雪山 木屋' },
  { id: 'harbor_cafe', name: '港口灯塔咖啡馆', emoji: '⚓', desc: '旋转灯塔 · 港湾帆船船钟', kw: 'harbor lighthouse sea cafe ocean 港口 灯塔 海边' },
  { id: 'rainy_cafe', name: '雨夜 24H 便利店', emoji: '🌧️', desc: '窗外细雨 · 雨夜高楼', kw: 'rainy cafe tokyo city rain 雨夜 咖啡馆 便利店' },
  { id: 'night_study', name: '深夜亮灯书房', emoji: '📚', desc: '观星长桌 · 睡觉橘猫', kw: 'night study starry library cat 书房 星空' },
  { id: 'coastal_train', name: '海边慢车', emoji: '🚃', desc: '黄昏海浪 · 复古车厢', kw: 'coastal train sea sunset wave 列车 海边' },
  { id: 'forest_lib', name: '森林图书馆', emoji: '🌲', desc: '雾林青山 · 飘浮萤火', kw: 'forest library nature mist fireflies 森林 图书馆' },
  { id: 'sakura_rooftop', name: '樱花天台', emoji: '🌸', desc: '远眺富士 · 暮色花瓣', kw: 'sakura rooftop fuji japan petals 樱花 富士山' },
  { id: 'space_pod', name: '星际观测舱', emoji: '🚀', desc: '蔚蓝地球 · 轨道星海', kw: 'space pod earth galaxy stars 太空 地球 宇宙' },
];

const WEATHER_LIST: { id: WeatherFx; emoji: string; name: string; desc: string; kw: string }[] = [
  { id: 'auto', emoji: '🧭', name: '天气特效：随场景自动', desc: '保留当前 3D 房间原生天气效果', kw: 'weather auto clear 默认 自动 清除' },
  { id: 'rain', emoji: '🌧️', name: '全场景 3D 细雨叠加', desc: '在任意自习室开启绵密斜落细雨粒子 + 雨声', kw: 'weather rain 下雨 细雨 雨滴' },
  { id: 'snow', emoji: '❄️', name: '全场景 3D 飘雪叠加', desc: '在任意自习室开启轻柔 3D 雪花飘落', kw: 'weather snow 下雪 飘雪 雪花' },
  { id: 'fireflies', emoji: '✨', name: '室内萤火虫光点叠加', desc: '治愈金色微光在房间中缓缓飘浮', kw: 'weather fireflies glow 萤火虫 微光 星光' },
  { id: 'petals', emoji: '🌸', name: '樱花花瓣雨叠加', desc: '粉色樱瓣随微风轻柔旋落', kw: 'weather petals sakura 樱花 花瓣' },
];

const MOOD_LIST: { id: LightingMood; emoji: string; name: string; desc: string; kw: string }[] = [
  { id: 'warm', emoji: '☀️', name: '光影模式：暖灯治愈', desc: '温暖柔和的桌灯与室内色温', kw: 'light warm 暖灯 灯光' },
  { id: 'dusk', emoji: '🌇', name: '光影模式：暮色余晖', desc: '黄金时刻夕阳斜照氛围', kw: 'light dusk sunset 暮色 黄昏' },
  { id: 'moonlight', emoji: '🌙', name: '光影模式：静谧月光', desc: '深夜清冷月色沉浸感', kw: 'light moon night 月光 深夜' },
  { id: 'auto', emoji: '🕒', name: '光影模式：随真实时间流转', desc: '根据你当前当地时间自动调节色温', kw: 'light auto time 自动 时间' },
];

const CAT_TABS: { id: CmdCat; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'action', label: '⚡ 快捷指令' },
  { id: 'scene', label: '🌍 13 场景' },
  { id: 'weather', label: '🌦️ 光影天气' },
  { id: 'music', label: '🎵 25 曲库' },
];

/** 全局 ⌘K / Ctrl+K 旗舰快捷指令面板（模糊搜索 13 场景 / 25 曲库 / 3D 天气 / 全部功能） */
export function CommandPalette() {
  const open = useRoomStore((s) => s.commandOpen);
  const setOpen = useRoomStore((s) => s.setCommandOpen);
  const currentTheme = useRoomStore((s) => s.theme);
  const currentWeather = useRoomStore((s) => s.weatherFx);
  const currentMood = useRoomStore((s) => s.lightingMood);
  const trackIndex = useAudioStore((s) => s.trackIndex);
  const timerPhase = useTimerStore((s) => s.phase);
  const timerPaused = useTimerStore((s) => s.paused);

  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<CmdCat>('all');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setCat('all');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const allItems = useMemo<CommandItem[]>(() => {
    const close = () => useRoomStore.getState().setCommandOpen(false);
    const items: CommandItem[] = [
      {
        id: 'act-timer',
        cat: 'action',
        emoji: timerPhase === 'idle' || timerPaused ? '▶️' : '⏸️',
        title: timerPhase === 'idle' ? '开始专注番茄钟' : timerPaused ? '继续当前专注' : '暂停当前专注',
        subtitle: '快捷开关番茄钟计时器',
        badge: 'Space',
        keywords: 'timer focus pomodoro start pause 番茄钟 开始 暂停 专注',
        run: () => {
          const room = useRoomStore.getState();
          const timer = useTimerStore.getState();
          if (room.mySeat === null) room.sitAt(4);
          if (timer.phase === 'idle') timer.start();
          else if (timer.paused) timer.resume();
          else timer.pause();
          close();
        },
      },
      {
        id: 'act-ai-plan',
        cat: 'action',
        emoji: '🤖',
        title: 'AI 学习规划师 & 任务清单',
        subtitle: '输入考试/项目目标，一键生成分阶段番茄钟计划',
        badge: 'AI',
        keywords: 'ai plan todo study schedule 学习计划 待办 规划',
        run: () => {
          useTodoStore.getState().setOpen(true);
          close();
        },
      },
      {
        id: 'act-leaderboard',
        cat: 'action',
        emoji: '🏆',
        title: '今日小镇专注榜单',
        subtitle: '查看同房真人排行、设置每日目标、送咖啡鼓励',
        badge: '榜单',
        keywords: 'leaderboard rank top daily goal 排行榜 榜单 目标',
        run: () => {
          useRoomStore.getState().setPanel('leaderboard');
          close();
        },
      },
      {
        id: 'act-breathing',
        cat: 'action',
        emoji: '🍃',
        title: '4-7-8 深呼吸冥想放松',
        subtitle: '课间缓解眼睛与肩颈疲劳，配空间音频引导',
        badge: 'Calm',
        keywords: 'breath relax meditation calm 深呼吸 放松 冥想',
        run: () => {
          useRoomStore.getState().setBreathingOpen(true);
          close();
        },
      },
      {
        id: 'act-vista',
        cat: 'action',
        emoji: '🪟',
        title: '切换窗景远眺 / 全景视角',
        subtitle: '拉近欣赏窗外高清实景风光或回到全景视野',
        badge: 'W',
        keywords: 'camera vista window overview 窗景 视角 远眺',
        run: () => {
          const room = useRoomStore.getState();
          room.setCamera(room.cameraMode === 'vista' ? 'overview' : 'vista');
          close();
        },
      },
      {
        id: 'act-desk-pov',
        cat: 'action',
        emoji: '🪑',
        title: '书桌第一人称视角（Desk POV）',
        subtitle: '贴近你的书桌咖啡与桌宠，正望大片落地窗高清实景',
        badge: 'D',
        keywords: 'desk pov first person camera 桌前 第一人称 书桌 视角',
        run: () => {
          const room = useRoomStore.getState();
          const user = useUserStore.getState();
          if (room.mySeat === null) room.sitAt(4);
          room.setCamera(room.cameraMode === 'desk_pov' ? 'overview' : 'desk_pov', user.userId);
          close();
        },
      },
      {
        id: 'act-skin-celadon',
        cat: 'action',
        emoji: '🏺',
        title: '界面皮肤：宋瓷青绿（HUD Theme）',
        subtitle: '清雅宋韵青瓷毛玻璃配色，绝配江南烟雨与故宫秋韵',
        badge: '皮肤',
        keywords: 'skin theme hud celadon green 皮肤 主题 宋瓷 青绿',
        run: () => {
          useUserStore.getState().updateSettings({ hudSkin: 'celadon' });
          useRoomStore.getState().toast('已切换「宋瓷青绿」界面皮肤 🏺', '🏺');
          close();
        },
      },
      {
        id: 'act-skin-frost',
        cat: 'action',
        emoji: '❄️',
        title: '界面皮肤：雪夜冰蓝（HUD Theme）',
        subtitle: '清冽极夜蓝调毛玻璃配色，绝配纽约雪夜与星际观测舱',
        badge: '皮肤',
        keywords: 'skin theme hud frost blue 皮肤 主题 雪夜 冰蓝',
        run: () => {
          useUserStore.getState().updateSettings({ hudSkin: 'frost_blue' });
          useRoomStore.getState().toast('已切换「雪夜冰蓝」界面皮肤 ❄️', '❄️');
          close();
        },
      },
      {
        id: 'act-skin-rose',
        cat: 'action',
        emoji: '🌸',
        title: '界面皮肤：暮光绯樱（HUD Theme）',
        subtitle: '温柔暮色樱粉毛玻璃配色，绝配樱花天台与海边慢车',
        badge: '皮肤',
        keywords: 'skin theme hud rose sakura 皮肤 主题 暮光 绯樱',
        run: () => {
          useUserStore.getState().updateSettings({ hudSkin: 'rose_dusk' });
          useRoomStore.getState().toast('已切换「暮光绯樱」界面皮肤 🌸', '🌸');
          close();
        },
      },
      {
        id: 'act-sofa',
        cat: 'action',
        emoji: '🛋️',
        title: '移步休闲沙发区落座',
        subtitle: '换个慵懒姿势，靠在暖炉旁沙发里阅读放松',
        keywords: 'sofa couch lounge sit 沙发 休息 换座',
        run: () => {
          const room = useRoomStore.getState();
          const seats = SEATS[room.theme] ?? [];
          const sofaIndices = seats
            .map((s, idx) => (s.chair === 'sofa' ? idx : -1))
            .filter((idx) => idx >= 0);
          if (sofaIndices.length > 0) {
            const pickIdx = sofaIndices[Math.floor(Math.random() * sofaIndices.length)];
            room.sitAt(pickIdx);
            room.toast('已移步暖炉休闲沙发区落座 🛋️', '🛋️');
          } else {
            room.toast('当前场景暂无独立沙发位，已保留书桌位', '🪑');
          }
          close();
        },
      },
      {
        id: 'act-polaroid',
        cat: 'action',
        emoji: '📸',
        title: '拍摄 3D 同屏拍立得纪念照',
        subtitle: '截取当前 3D 房间与专注时长，一键导出高清拍立得',
        keywords: 'polaroid photo screenshot camera 拍立得 拍照 截图 分享',
        run: () => {
          useRoomStore.getState().setPolaroidOpen(true);
          close();
        },
      },
      {
        id: 'act-sticky',
        cat: 'action',
        emoji: '📝',
        title: '打开 3D 软木便签墙',
        subtitle: '贴一张彩色鼓励便签，与全房自习伙伴分享心情',
        keywords: 'sticky note board wall 便签墙 留言',
        run: () => {
          useRoomStore.getState().setStickyBoardOpen(true);
          close();
        },
      },
      {
        id: 'act-pip',
        cat: 'action',
        emoji: '🪟',
        title: '置顶画中画悬浮小窗 (PiP)',
        subtitle: '写代码或看文档时，跨软件置顶看番茄钟与切歌',
        keywords: 'pip float window mini 悬浮窗 画中画 置顶',
        run: async () => {
          close();
          const res = await toggleDocumentPiP();
          const room = useRoomStore.getState();
          if (res === 'opened') {
            room.setMiniPiPOpen(false);
            room.toast('已弹出桌面置顶悬浮小窗 🪟', '🪟');
          } else if (res === 'closed') {
            room.toast('已收起置顶悬浮小窗', '🪟');
          } else {
            room.setMiniPiPOpen(!room.miniPiPOpen);
          }
        },
      },
      {
        id: 'act-pure',
        cat: 'action',
        emoji: '👁️',
        title: '纯净沉浸挂机模式',
        subtitle: '隐藏所有界面按钮，只保留纯粹 3D 治愈画面',
        badge: 'P',
        keywords: 'pure zen hide ui clean 纯净 沉浸 挂机 隐藏',
        run: () => {
          const room = useRoomStore.getState();
          room.setPureMode(!room.pureMode);
          close();
        },
      },
      {
        id: 'act-wardrobe',
        cat: 'action',
        emoji: '👕',
        title: '角色衣橱与桌搭商店',
        subtitle: '用咖啡豆解锁发型、穿搭、桌面好物与可爱桌宠',
        keywords: 'wardrobe shop avatar pet desk 衣橱 装扮 桌宠 商店',
        run: () => {
          useRoomStore.getState().setWardrobeOpen(true);
          close();
        },
      },
      {
        id: 'act-stats',
        cat: 'action',
        emoji: '📊',
        title: '专注数据统计与年度热力图',
        subtitle: '查看 365 天打卡热力图、每日手账与云端备份',
        keywords: 'stats heatmap chart journal 统计 热力图 数据 手账',
        run: () => {
          useRoomStore.getState().setPanel('stats');
          close();
        },
      },
      {
        id: 'act-weekly-report',
        cat: 'action',
        emoji: '🖼️',
        title: '生成 3:4 专注周报 / 月报海报',
        subtitle: '暖木胶片 / 星河蓝调 / 宋韵宣纸 3 款画风，一键导出高清图与小红书文案',
        badge: 'NEW',
        keywords: 'weekly monthly report poster share 周报 月报 海报 复盘 分享 小红书',
        run: () => {
          useRoomStore.getState().setWeeklyReportOpen(true);
          close();
        },
      },
      {
        id: 'act-scene-audio-lock',
        cat: 'action',
        emoji: '🎧',
        title: '切换「场景音乐联动 / 锁歌漫游」',
        subtitle: '决定切换 13 个 3D 场景时是否自动切换该场景专属配乐',
        keywords: 'audio lock scene sync music 锁歌 联动 音乐 场景',
        run: () => {
          const audio = useAudioStore.getState();
          const next = !(audio.autoSceneAudio ?? true);
          audio.setAutoSceneAudio(next);
          useRoomStore
            .getState()
            .toast(next ? '已开启「场景音乐联动」🎧' : '已切换「锁歌漫游」🔒', next ? '🎧' : '🔒');
          close();
        },
      },
      {
        id: 'act-wechat',
        cat: 'action',
        emoji: '💬',
        title: '微信扫码登录 / 云端同步账号',
        subtitle: '绑定账号并自动同步咖啡豆、签到与学习计划到 GCP',
        keywords: 'wechat login qr account sync 微信 登录 扫码 账号',
        run: () => {
          useRoomStore.getState().setAuthOpen(true);
          close();
        },
      },
    ];

    // 5 种 3D 天气特效
    WEATHER_LIST.forEach((w) => {
      items.push({
        id: `wx-${w.id}`,
        cat: 'weather',
        emoji: w.emoji,
        title: w.name,
        subtitle: w.desc,
        badge: currentWeather === w.id ? '当前' : undefined,
        keywords: `${w.name} ${w.desc} ${w.kw}`,
        run: () => {
          const room = useRoomStore.getState();
          const audio = useAudioStore.getState();
          room.setWeatherFx(w.id);
          if (w.id === 'rain' && audio.enabled && audio.ambient.rain < 0.15) {
            audio.setAmbient('rain', 0.45);
          } else if (w.id === 'snow' && audio.enabled && audio.ambient.snowwind < 0.15) {
            audio.setAmbient('snowwind', 0.35);
          }
          room.toast(`已切换：${w.name}`, w.emoji);
          close();
        },
      });
    });

    // 4 种光影氛围
    MOOD_LIST.forEach((m) => {
      items.push({
        id: `mood-${m.id}`,
        cat: 'weather',
        emoji: m.emoji,
        title: m.name,
        subtitle: m.desc,
        badge: currentMood === m.id ? '当前' : undefined,
        keywords: `${m.name} ${m.desc} ${m.kw}`,
        run: () => {
          const room = useRoomStore.getState();
          room.setLightingMood(m.id);
          room.toast(`已切换：${m.name}`, m.emoji);
          close();
        },
      });
    });

    // 13 大 3D 场景
    SCENE_LIST.forEach((s) => {
      items.push({
        id: `scene-${s.id}`,
        cat: 'scene',
        emoji: s.emoji,
        title: s.name,
        subtitle: s.desc,
        badge: currentTheme === s.id ? '当前场景' : '切换场景',
        keywords: `${s.name} ${s.desc} ${s.kw}`,
        run: () => {
          const room = useRoomStore.getState();
          const user = useUserStore.getState();
          const audio = useAudioStore.getState();
          room.setTheme(s.id);
          user.setPreferredTheme(s.id);
          if (audio.enabled && (audio.autoSceneAudio ?? true)) {
            const p = SOUND_PRESETS.find((x) => x.id === s.id);
            if (p) audio.applyPreset(p);
          }
          room.toast(`已抵达「${s.name}」`, s.emoji);
          close();
        },
      });
    });

    // 25 首长篇疗愈曲库
    MUSIC_TRACKS.forEach((t, idx) => {
      const durMin = `${Math.floor(t.durationSec / 60)}:${String(t.durationSec % 60).padStart(2, '0')}`;
      items.push({
        id: `music-${idx}`,
        cat: 'music',
        emoji: '🎵',
        title: t.name,
        subtitle: `${t.subtitle} · ${t.bpm} BPM · ${durMin}`,
        badge: trackIndex === idx ? '正在播放' : durMin,
        keywords: `music song track 音乐 歌曲 ${t.name} ${t.subtitle} ${t.category}`,
        run: () => {
          const audio = useAudioStore.getState();
          getAudioEngine()?.ensure();
          audio.setEnabled(true);
          audio.setMusicOn(true);
          audio.setTrack(idx);
          useRoomStore.getState().toast(`开始播放：${t.name}`, '💿');
          close();
        },
      });
    });

    return items;
  }, [currentTheme, currentWeather, currentMood, trackIndex, timerPhase, timerPaused]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allItems.filter((item) => {
      if (cat !== 'all' && item.cat !== cat) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
      return q.split(/\s+/).every((part) => hay.includes(part));
    });
  }, [allItems, cat, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, cat]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        filtered[activeIdx].run();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, activeIdx, setOpen]);

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>(`[data-cmd-idx="${activeIdx}"]`);
    if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
  }, [activeIdx]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="command-palette-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
          className="pointer-events-auto fixed inset-0 z-[60] flex items-start justify-center bg-black/55 px-4 pt-[11vh] backdrop-blur-sm"
        >
          <motion.div
            initial={{ y: -14, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -10, scale: 0.97, opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-[580px] overflow-hidden rounded-2xl border border-amber-300/25 text-cream-50 shadow-2xl"
          >
            {/* 搜索输入框 */}
            <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-amber-300" />
              <input
                ref={inputRef}
                id="input-command-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索 13 大场景、25 首疗愈音乐、3D 天气或快捷指令…"
                className="w-full bg-transparent text-sm text-cream-50 placeholder:text-cream-200/45 outline-none"
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="rounded-md p-1 text-cream-200/60 hover:bg-white/10 hover:text-cream-50"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <kbd className="hidden rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-cream-200/70 sm:inline">
                ESC
              </kbd>
            </div>

            {/* 分类过滤胶囊 */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-3 py-2 text-[11px]">
              {CAT_TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setCat(tab.id)}
                  className={`shrink-0 rounded-lg px-2.5 py-1 font-medium transition ${
                    cat === tab.id
                      ? 'bg-amber-400/25 text-amber-200 ring-1 ring-amber-300/40'
                      : 'bg-white/5 text-cream-200/75 hover:bg-white/12'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <span className="ml-auto shrink-0 font-mono text-[10px] text-cream-200/50">{filtered.length} 项</span>
            </div>

            {/* 指令列表 */}
            <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-xs text-cream-200/60">
                  没有找到匹配的指令，试试搜索「江南」「飘雪」「古琴」或「榜单」
                </div>
              ) : (
                <div className="space-y-1">
                  {filtered.map((item, idx) => {
                    const active = idx === activeIdx;
                    return (
                      <button
                        key={item.id}
                        data-cmd-idx={idx}
                        onMouseEnter={() => setActiveIdx(idx)}
                        onClick={() => item.run()}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                          active
                            ? 'bg-amber-400/20 text-cream-50 ring-1 ring-amber-300/35'
                            : 'text-cream-100 hover:bg-white/8'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-base">
                            {item.emoji}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-cream-50">{item.title}</div>
                            <div className="truncate text-[11px] text-cream-200/65">{item.subtitle}</div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {item.badge && (
                            <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-200/90">
                              {item.badge}
                            </span>
                          )}
                          {active && <CornerDownLeft className="h-3.5 w-3.5 text-amber-300" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 底部快捷键提示 */}
            <div className="flex items-center justify-between border-t border-white/10 bg-black/20 px-4 py-2 text-[10px] text-cream-200/60">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <Command className="h-3 w-3 text-amber-300" />K 随时呼出
                </span>
                <span>↑↓ 选择</span>
                <span>↵ 执行</span>
              </div>
              <span>FocusTown 3D PC 旗舰指挥台</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
