'use client';
import { useEffect, useState } from 'react';
import {
  Camera,
  User,
  Shirt,
  Volume2,
  VolumeX,
  BarChart3,
  BookOpen,
  Users,
  Eye,
  EyeOff,
  Settings,
  Coffee,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  Trophy,
  ChevronDown,
  CheckSquare,
  Clock,
  Cat,
  Wind,
  Mountain,
  Armchair,
  StickyNote,
  Aperture,
  MonitorDown,
  Monitor,
  LogOut,
} from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useAudioStore, SOUND_PRESETS } from '@/stores/useAudioStore';
import { useTodoStore } from '@/stores/useTodoStore';
import { useSeatedOccupants } from '@/stores/selectors';
import { SEATS } from '@/constants/seats';
import { playChime } from '@/lib/audioEngine';
import { signOutAccount } from '@/lib/auth';
import { dayKey } from '@/lib/utils';
import { subscribePWAInstall, triggerPWAInstall } from '@/components/hud/MiniPiPOverlay';
import type { LightingMood, PetKind, ThemeId } from '@/types';

type ThemeCategory = 'all' | 'china' | 'city' | 'nature';

const THEMES: { id: ThemeId; name: string; emoji: string; desc: string; cat: Exclude<ThemeCategory, 'all'> }[] = [
  { id: 'jiangnan_teahouse', name: '江南烟雨茶舍', emoji: '🏮', desc: '小桥乌篷 · 粉墙黛瓦烟雨', cat: 'china' },
  { id: 'shanghai_bund', name: '上海外滩陆家嘴', emoji: '🌆', desc: '东方明珠 · 黄浦江夜游船', cat: 'china' },
  { id: 'beijing_siheyuan', name: '故宫秋韵红墙书院', emoji: '🍂', desc: '红墙金瓦 · 百年银杏落叶', cat: 'china' },
  { id: 'nyc_winter', name: '纽约第五大道雪夜', emoji: '🎄', desc: '实景雪街 · 圣诞树与暖炉', cat: 'city' },
  { id: 'manhattan_park', name: '曼哈顿中央公园雨夜', emoji: '🌃', desc: '高空俯瞰 · 树海与湿润大道', cat: 'city' },
  { id: 'snow_chalet', name: '金色晨曦雪林木屋', emoji: '🏔️', desc: '晨光光柱 · 炊烟童话雪屋', cat: 'nature' },
  { id: 'harbor_cafe', name: '港口灯塔咖啡馆', emoji: '⚓', desc: '旋转灯塔 · 港湾帆船船钟', cat: 'nature' },
  { id: 'rainy_cafe', name: '雨夜 24H 便利店', emoji: '🌧️', desc: '窗外细雨 · 雨夜高楼', cat: 'city' },
  { id: 'night_study', name: '深夜亮灯书房', emoji: '📚', desc: '观星长桌 · 睡觉橘猫', cat: 'city' },
  { id: 'coastal_train', name: '海边慢车', emoji: '🚃', desc: '黄昏海浪 · 复古车厢', cat: 'nature' },
  { id: 'forest_lib', name: '森林图书馆', emoji: '🌲', desc: '雾林青山 · 飘浮萤火', cat: 'nature' },
  { id: 'sakura_rooftop', name: '樱花天台', emoji: '🌸', desc: '远眺富士 · 暮色花瓣', cat: 'nature' },
  { id: 'space_pod', name: '星际观测舱', emoji: '🚀', desc: '蔚蓝地球 · 轨道星海', cat: 'nature' },
];

const THEME_TABS: { id: ThemeCategory; label: string }[] = [
  { id: 'all', label: '全部 13 景' },
  { id: 'china', label: '🇨🇳 国风' },
  { id: 'city', label: '🏙️ 都市' },
  { id: 'nature', label: '🏔️ 自然' },
];

const MOODS: { id: LightingMood; label: string; icon: typeof Sun }[] = [
  { id: 'warm', label: '暖灯', icon: Sun },
  { id: 'dusk', label: '暮色', icon: Sunset },
  { id: 'moonlight', label: '月光', icon: Moon },
  { id: 'auto', label: '随时间', icon: Clock },
];

/** 顶部三段式对称毛玻璃 HUD 工具栏（左：场景/灯光/联机 · 中：机位/沙发 · 右：衣橱/账号/工具） */
export function TopBar() {
  const room = useRoomStore();
  const beans = useUserStore((s) => s.beans);
  const accountEmail = useUserStore((s) => s.accountEmail);
  const nickname = useUserStore((s) => s.nickname);
  const lastCheckInDate = useUserStore((s) => s.lastCheckInDate);
  const setPreferredTheme = useUserStore((s) => s.setPreferredTheme);
  const audioEnabled = useAudioStore((s) => s.enabled);
  const todoOpen = useTodoStore((s) => s.open);
  const setTodoOpen = useTodoStore((s) => s.setOpen);
  const todoRemaining = useTodoStore((s) => s.items.filter((i) => !i.done).length);
  const occupants = useSeatedOccupants();
  const [themeOpen, setThemeOpen] = useState(false);
  const [atmosOpen, setAtmosOpen] = useState(false);
  const [themeCat, setThemeCat] = useState<ThemeCategory>('all');
  const [pwaReady, setPwaReady] = useState(false);

  useEffect(() => subscribePWAInstall(setPwaReady), []);

  if (room.pureMode) return null;

  const currentTheme = THEMES.find((t) => t.id === room.theme) ?? THEMES[0];
  const filteredThemes = themeCat === 'all' ? THEMES : THEMES.filter((t) => t.cat === themeCat);
  const currentMoodIdx = MOODS.findIndex((m) => m.id === room.lightingMood);
  const currentMood = MOODS[currentMoodIdx] ?? MOODS[0];
  const MoodIcon = currentMood.icon;
  const canCheckIn = lastCheckInDate !== dayKey(new Date());

  const selectTheme = (t: (typeof THEMES)[number]) => {
    room.setTheme(t.id);
    setPreferredTheme(t.id);
    setThemeOpen(false);
    const audio = useAudioStore.getState();
    if (audio.enabled && (audio.autoSceneAudio ?? true)) {
      const preset = SOUND_PRESETS.find((p) => p.id === t.id);
      if (preset) audio.applyPreset(preset);
    }
    room.toast(`已切换至「${t.name}」`, t.emoji);
  };

  const selectWeatherFx = (fx: 'auto' | 'rain' | 'snow' | 'fireflies' | 'petals', label: string, emoji: string) => {
    room.setWeatherFx(fx);
    const audio = useAudioStore.getState();
    if (audio.enabled) {
      if (fx === 'rain') audio.setAmbient('rain', Math.max(audio.ambient.rain, 0.5));
      else if (fx === 'snow') audio.setAmbient('snowwind', Math.max(audio.ambient.snowwind, 0.42));
      else if (fx === 'fireflies') audio.setAmbient('crickets', Math.max(audio.ambient.crickets, 0.35));
      else if (fx === 'petals') audio.setAmbient('chimes', Math.max(audio.ambient.chimes, 0.38));
    }
    room.toast(`3D 氛围特效：${label}`, emoji);
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex flex-wrap items-center justify-between gap-1.5 p-2.5 md:flex-nowrap md:gap-2 md:px-4 md:py-3.5">
      <div className="pointer-events-auto relative flex shrink-0 items-center gap-1.5">
        <div className="glass-panel flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-cream-50 md:px-3">
          <Sparkles className="h-3.5 w-3.5 text-amber-300 md:h-4 md:w-4" />
          <span className="hidden py-0.5 font-display text-sm leading-normal tracking-wide sm:inline">FocusTown</span>
          <span className="hidden h-3 w-px bg-white/15 sm:inline-block" />
          <button
            id="btn-switch-theme"
            onClick={() => setThemeOpen((o) => !o)}
            title="选择 3D 场景主题（13 套可选，快捷键 1-9/0）"
            className="flex items-center gap-1 text-xs font-semibold text-amber-200 transition hover:text-amber-100"
          >
            <span className="max-w-[116px] truncate xl:max-w-[132px]">
              {currentTheme.emoji} {currentTheme.name}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" />
          </button>
        </div>

        {themeOpen && (
          <div className="glass-panel absolute left-0 top-12 z-50 max-h-[72vh] w-[290px] overflow-y-auto rounded-2xl p-2.5 text-cream-50 sm:w-[480px]">
            <div className="flex flex-wrap items-center justify-between gap-1.5 px-1 pb-2 border-b border-white/10">
              <span className="text-[11px] font-semibold text-cream-200/80">沉浸 3D 窗景自习室</span>
              <div className="flex items-center gap-1">
                {THEME_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setThemeCat(tab.id)}
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium transition ${
                      themeCat === tab.id ? 'bg-amber-400 text-night-900 font-bold' : 'bg-white/8 text-cream-200/75 hover:bg-white/15'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {filteredThemes.map((t) => (
                <button
                  key={t.id}
                  id={`btn-theme-${t.id}`}
                  onClick={() => selectTheme(t)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                    room.theme === t.id ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/50' : 'bg-white/[0.03] hover:bg-white/10'
                  }`}
                >
                  <span className="text-lg">{t.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold">{t.name}</div>
                    <div className="truncate text-[10px] text-cream-200/70">{t.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          id="btn-atmosphere-menu"
          onClick={() => {
            setThemeOpen(false);
            setAtmosOpen((v) => !v);
          }}
          title="光影氛围与全场景 3D 天气粒子（细雨 / 飘雪 / 萤火虫 / 樱花瓣）"
          aria-label="光影与天气"
          className={`glass-panel flex items-center gap-1 rounded-full px-2 py-1.5 text-xs transition hover:bg-white/15 md:px-3 ${
            atmosOpen || room.weatherFx !== 'auto' ? 'text-amber-100 ring-1 ring-amber-300/45' : 'text-amber-200'
          }`}
        >
          <MoodIcon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{currentMood.label}</span>
        </button>

        {atmosOpen && (
          <div className="glass-panel absolute left-28 top-12 z-50 w-[268px] rounded-2xl p-3 text-cream-50">
            <div className="text-[11px] font-bold text-amber-200">室内光影氛围</div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {MOODS.map((m) => {
                const Icon = m.icon;
                const active = room.lightingMood === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      room.setLightingMood(m.id);
                      room.toast(`光影已切换为：${m.label}`, '✨');
                    }}
                    className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                      active ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/50' : 'bg-white/8 text-cream-200/80 hover:bg-white/15'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 text-[11px] font-bold text-amber-200">全场景 3D 天气叠加</div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {(
                [
                  ['auto', '场景默认', '🌿'],
                  ['rain', '浪漫细雨', '🌧️'],
                  ['snow', '静谧飘雪', '❄️'],
                  ['fireflies', '金色萤火', '✨'],
                  ['petals', '樱花花瓣', '🌸'],
                ] as const
              ).map(([fx, label, emoji]) => (
                <button
                  key={fx}
                  id={`btn-weather-${fx}`}
                  onClick={() => selectWeatherFx(fx, label, emoji)}
                  className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition ${
                    room.weatherFx === fx
                      ? 'bg-emerald-400/25 text-emerald-100 ring-1 ring-emerald-300/50'
                      : 'bg-white/8 text-cream-200/80 hover:bg-white/15'
                  }`}
                >
                  <span>{emoji}</span>
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={() => room.setPanel('room')}
          className="glass-panel hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-cream-100 transition hover:bg-white/15 sm:flex"
          title="实时跨设备联机 · 点击创建或加入好友密码房"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              room.connection === 'supabase' || room.connection === 'server' ? 'bg-emerald-400' : 'bg-amber-300'
            }`}
          />
          <Users className="h-3.5 w-3.5" />
          <span>
            {occupants.length} 人在座
            {Object.keys(room.remote).length > 0 ? `（${Object.keys(room.remote).length + 1} 真人）` : ''}
          </span>
          {room.roomId !== 'public' && (
            <span className="rounded bg-amber-400/25 px-1.5 py-0.5 font-mono text-[11px] text-amber-200">#{room.roomId}</span>
          )}
        </button>
      </div>

      {/* 中段：视角与沙发位快捷切换（自适应弹性居中，永不与左右栏重叠） */}
      <div className="pointer-events-auto flex shrink-0 items-center gap-1">
        <div className="glass-panel flex items-center gap-0.5 rounded-full p-1 text-xs">
          <button
            id="btn-cam-overview"
            aria-label="全景视角"
            title="全景视角"
            onClick={() => {
              room.setWardrobeOpen(false);
              room.setCamera('overview');
            }}
            className={`flex items-center gap-1 rounded-full px-2 py-1 font-medium transition ${
              room.cameraMode === 'overview' ? 'bg-cream-100 text-night-900' : 'text-cream-100/80 hover:bg-white/10'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">全景</span>
          </button>
          <button
            id="btn-cam-vista"
            aria-label="窗景视角"
            title="沉浸窗景视角 (快捷键 W)：直面窗外 3D 远景与天际线"
            onClick={() => {
              room.setWardrobeOpen(false);
              room.setCamera('vista');
            }}
            className={`flex items-center gap-1 rounded-full px-2 py-1 font-medium transition ${
              room.cameraMode === 'vista' ? 'bg-amber-300 text-night-900' : 'text-cream-100/80 hover:bg-white/10'
            }`}
          >
            <Mountain className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">窗景</span>
          </button>
          <button
            id="btn-cam-desk"
            aria-label="桌前视角"
            title="书桌第一人称视角 (快捷键 D)：贴近书桌咖啡与桌宠，远眺窗外实景"
            onClick={() => {
              room.setWardrobeOpen(false);
              if (room.mySeat === null) room.sitAt(4);
              room.setCamera('desk_pov', useUserStore.getState().userId);
            }}
            className={`flex items-center gap-1 rounded-full px-2 py-1 font-medium transition ${
              room.cameraMode === 'desk_pov' ? 'bg-amber-300 text-night-900' : 'text-cream-100/80 hover:bg-white/10'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">桌前</span>
          </button>
          <button
            id="btn-cam-me"
            aria-label="拉近看我"
            onClick={() => {
              room.setWardrobeOpen(false);
              if (room.mySeat === null) room.sitAt(4);
              room.setCamera('focus_character', useUserStore.getState().userId);
            }}
            title="拉近看我 (快捷键 V)"
            className={`flex items-center gap-1 rounded-full px-2 py-1 font-medium transition ${
              room.cameraMode === 'focus_character' ? 'bg-cream-100 text-night-900' : 'text-cream-100/80 hover:bg-white/10'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">看我</span>
          </button>
          {SEATS[room.theme].some((s) => s.chair === 'sofa') && (
            <button
              id="btn-toggle-sofa"
              aria-label="坐沙发或回书桌"
              title="一键坐进壁炉旁柔软沙发（也可以直接点击 3D 沙发坐垫）"
              onClick={() => {
                const seats = SEATS[room.theme];
                const selfId = useUserStore.getState().userId;
                const taken = new Set(occupants.filter((o) => o.userId !== selfId).map((o) => o.seatIndex));
                const onSofa = room.mySeat !== null && seats[room.mySeat]?.chair === 'sofa';
                if (onSofa) {
                  const deskIdx = seats.findIndex((s, i) => s.chair !== 'sofa' && !taken.has(i));
                  if (deskIdx >= 0) {
                    room.sitAt(deskIdx);
                    playChime('pop');
                    room.toast('回到大长桌继续专注啦 🪑', '🪑');
                  }
                } else {
                  const sofaIdx = seats.findIndex((s, i) => s.chair === 'sofa' && !taken.has(i));
                  if (sofaIdx >= 0) {
                    room.sitAt(sofaIdx);
                    playChime('pop');
                    room.toast('坐进柔软沙发啦，窝在壁炉旁悠闲专注 🛋️', '🛋️');
                  } else {
                    room.toast('沙发位暂时满员啦，稍等片刻～', '🛋️');
                  }
                }
              }}
              className={`flex items-center gap-1 rounded-full px-2 py-1 font-medium transition ${
                room.mySeat !== null && SEATS[room.theme][room.mySeat]?.chair === 'sofa'
                  ? 'bg-emerald-300 text-night-900'
                  : 'text-cream-100/80 hover:bg-white/10'
              }`}
            >
              <Armchair className="h-3.5 w-3.5" />
              <span className="hidden md:inline">
                {room.mySeat !== null && SEATS[room.theme][room.mySeat]?.chair === 'sofa' ? '在沙发' : '沙发'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 右段：咖啡豆衣橱 + 账号 + 工具条 */}
      <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
        <button
          id="btn-open-wardrobe"
          onClick={() => room.setWardrobeOpen(!room.wardrobeOpen)}
          className={`glass-panel flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition md:px-3 ${
            room.wardrobeOpen ? 'bg-amber-400/30 text-amber-100 ring-1 ring-amber-300/60' : 'text-amber-200 hover:bg-white/15'
          }`}
          title="衣橱与装扮商店"
        >
          <Coffee className="h-3.5 w-3.5" />
          <span className="font-mono">{beans}</span>
          <span className="hidden h-3 w-px bg-white/15 md:inline-block" />
          <Shirt className="hidden h-3.5 w-3.5 md:inline" />
          <span className="hidden md:inline">衣橱</span>
        </button>

        <div className="glass-panel flex items-center rounded-full text-xs font-semibold text-cream-100">
          <button
            id="btn-open-auth"
            onClick={() => room.setAuthOpen(true)}
            className="flex items-center gap-1.5 rounded-l-full px-2.5 py-1.5 transition hover:bg-white/15"
            title={accountEmail ? `账号中心（${accountEmail}）· 点击查看档案或切换账号` : '注册或登录账号，永久保存专注档案'}
          >
            <span className={`h-2 w-2 rounded-full ${accountEmail ? 'bg-emerald-400' : 'bg-amber-300'}`} />
            <span className="max-w-[68px] truncate">{accountEmail ? nickname : '登录/注册'}</span>
          </button>
          {accountEmail && (
            <button
              id="btn-topbar-logout"
              onClick={async () => {
                await signOutAccount();
                room.sitAt(null);
                useUserStore.getState().logoutToGuest();
                useTodoStore.getState().resetTodos();
                room.setAuthOpen(true);
                room.toast('已安全退出登录，可切换账号或微信重新登录 👋', '👋');
              }}
              title="退出登录"
              aria-label="退出登录"
              className="rounded-r-full border-l border-white/15 px-2 py-1.5 text-rose-200/85 transition hover:bg-rose-500/25 hover:text-rose-100"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* 桌面端工具图标组（移动端收至底部 MobileNavBar） */}
        <div className="glass-panel hidden items-center gap-0.5 rounded-full p-1 text-cream-100 md:flex">
          <IconBtn
            active={!!room.petChat}
            onClick={() => {
              const prop = useUserStore.getState().avatar.deskProp;
              const petKind: PetKind =
                prop === 'shiba' || prop === 'bunny' || prop === 'cat_figurine' || prop === 'orange_cat' ? prop : 'orange_cat';
              room.openPetChat(room.petChat ? null : petKind);
            }}
            title="和我的 3D 宠物互动聊天"
          >
            <Cat className="h-4 w-4 text-amber-200" />
          </IconBtn>
          <IconBtn
            active={room.breathingOpen}
            onClick={() => room.setBreathingOpen(!room.breathingOpen)}
            title="4-7-8 舒缓呼吸引导放松"
          >
            <Wind className="h-4 w-4 text-emerald-200" />
          </IconBtn>
          <IconBtn
            active={todoOpen}
            onClick={() => {
              room.setAudioOpen(false);
              setTodoOpen(!todoOpen);
            }}
            title="今日专注待办清单"
            dot={todoRemaining > 0}
          >
            <CheckSquare className="h-4 w-4" />
          </IconBtn>
          <IconBtn
            active={room.audioOpen}
            onClick={() => {
              setTodoOpen(false);
              room.setAudioOpen(!room.audioOpen);
            }}
            title="治愈音乐与白噪音混音台 (静音快捷键 M)"
          >
            {audioEnabled ? (
              <span className="relative flex items-center justify-center">
                <Volume2 className="h-4 w-4 text-amber-300" />
                <span className="absolute -bottom-0.5 -right-0.5 h-1.5 w-1.5 animate-ping rounded-full bg-amber-300/80" />
              </span>
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </IconBtn>
          <IconBtn
            active={room.stickyBoardOpen}
            onClick={() => room.setStickyBoardOpen(!room.stickyBoardOpen)}
            title="3D 墙面软木心愿便利贴墙（也可直接点击墙上软木板）"
          >
            <StickyNote className="h-4 w-4 text-amber-200" />
          </IconBtn>
          <IconBtn
            active={room.polaroidOpen}
            onClick={() => room.setPolaroidOpen(true)}
            title="好友同屏合拍拍立得（一键导出高清小红书纪念照）"
          >
            <Aperture className="h-4 w-4 text-rose-200" />
          </IconBtn>
          <IconBtn active={room.panel === 'quests'} onClick={() => room.setPanel('quests')} title="每日签到与成就领豆" dot={canCheckIn}>
            <Trophy className="h-4 w-4" />
          </IconBtn>
          <IconBtn active={room.panel === 'stats'} onClick={() => room.setPanel('stats')} title="年度专注热力图、手账与统计">
            <BarChart3 className="h-4 w-4" />
          </IconBtn>
          <IconBtn active={room.panel === 'bookshelf'} onClick={() => room.setPanel('bookshelf')} title="个人虚拟书架">
            <BookOpen className="h-4 w-4" />
          </IconBtn>
          <IconBtn active={room.panel === 'settings'} onClick={() => room.setPanel('settings')} title="个性化设置与快捷键">
            <Settings className="h-4 w-4" />
          </IconBtn>
          <IconBtn
            active={pwaReady}
            onClick={async () => {
              const res = await triggerPWAInstall();
              if (res === 'accepted') {
                room.toast('正在安装 FocusTown 3D 桌面独立应用 🖥️', '🎉');
              } else if (res === 'manual') {
                room.toast('点击浏览器地址栏右侧「安装应用」图标，即可把 FocusTown 固定到 Mac/Win 桌面程序坞 🖥️', '🖥️');
              }
            }}
            title="安装为 Mac / Windows 桌面独立应用（PWA 无地址栏沉浸运行）"
          >
            <MonitorDown className="h-4 w-4 text-sky-200" />
          </IconBtn>
          <IconBtn onClick={() => room.setPureMode(true)} title="一键收起 UI 进入纯净挂机模式 (快捷键 P)">
            <EyeOff className="h-4 w-4" />
          </IconBtn>
        </div>
      </div>
    </header>
  );
}

function IconBtn({
  children,
  onClick,
  title,
  active,
  dot,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  active?: boolean;
  dot?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`relative rounded-full p-1.5 transition ${active ? 'bg-white/20 text-amber-200' : 'hover:bg-white/15'}`}
    >
      {children}
      {dot && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-400" />}
    </button>
  );
}
