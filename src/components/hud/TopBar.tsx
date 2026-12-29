'use client';
import { useState } from 'react';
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
} from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useAudioStore, SOUND_PRESETS } from '@/stores/useAudioStore';
import { useTodoStore } from '@/stores/useTodoStore';
import { useSeatedOccupants } from '@/stores/selectors';
import { dayKey } from '@/lib/utils';
import type { LightingMood, PetKind, ThemeId } from '@/types';

const THEMES: { id: ThemeId; name: string; emoji: string; desc: string }[] = [
  { id: 'manhattan_park', name: '曼哈顿中央公园雨夜', emoji: '🌃', desc: '高空俯瞰 · 树海与湿润大道' },
  { id: 'nyc_winter', name: '纽约第五大道雪夜', emoji: '🎄', desc: '帝国大厦 · 飘雪圣诞树街景' },
  { id: 'snow_chalet', name: '金色晨曦雪林木屋', emoji: '🏔️', desc: '晨光光柱 · 炊烟童话雪屋' },
  { id: 'harbor_cafe', name: '港口灯塔咖啡馆', emoji: '⚓', desc: '旋转灯塔 · 港湾帆船船钟' },
  { id: 'rainy_cafe', name: '雨夜 24H 便利店', emoji: '🌧️', desc: '窗外细雨 · 雨夜高楼' },
  { id: 'night_study', name: '深夜亮灯书房', emoji: '📚', desc: '观星长桌 · 睡觉橘猫' },
  { id: 'coastal_train', name: '海边慢车', emoji: '🚃', desc: '黄昏海浪 · 复古车厢' },
  { id: 'forest_lib', name: '森林图书馆', emoji: '🌲', desc: '雾林青山 · 飘浮萤火' },
  { id: 'sakura_rooftop', name: '樱花天台', emoji: '🌸', desc: '远眺富士 · 暮色花瓣' },
  { id: 'space_pod', name: '星际观测舱', emoji: '🚀', desc: '蔚蓝地球 · 轨道星海' },
];

const MOODS: { id: LightingMood; label: string; icon: typeof Sun }[] = [
  { id: 'warm', label: '暖灯', icon: Sun },
  { id: 'dusk', label: '暮色', icon: Sunset },
  { id: 'moonlight', label: '月光', icon: Moon },
  { id: 'auto', label: '随时间', icon: Clock },
];

/** 顶部极简毛玻璃 HUD 工具栏（桌面完整 / 移动极简） */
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

  if (room.pureMode) {
    return (
      <div className="pointer-events-auto fixed right-4 top-4 z-30">
        <button
          onClick={() => room.setPureMode(false)}
          className="glass-panel flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-cream-50 hover:bg-white/15"
        >
          <Eye className="h-3.5 w-3.5" />
          退出纯净挂机 (P)
        </button>
      </div>
    );
  }

  const currentTheme = THEMES.find((t) => t.id === room.theme) ?? THEMES[0];
  const currentMoodIdx = MOODS.findIndex((m) => m.id === room.lightingMood);
  const currentMood = MOODS[currentMoodIdx] ?? MOODS[0];
  const MoodIcon = currentMood.icon;
  const canCheckIn = lastCheckInDate !== dayKey(new Date());

  const selectTheme = (t: (typeof THEMES)[number]) => {
    room.setTheme(t.id);
    setPreferredTheme(t.id);
    setThemeOpen(false);
    const audio = useAudioStore.getState();
    if (audio.enabled) {
      const preset = SOUND_PRESETS.find((p) => p.id === t.id);
      if (preset) audio.applyPreset(preset);
    }
    room.toast(`已切换至「${t.name}」`, t.emoji);
  };

  const cycleMood = () => {
    const next = MOODS[(currentMoodIdx + 1) % MOODS.length];
    room.setLightingMood(next.id);
    room.toast(`灯光氛围已切换为：${next.label}`, '✨');
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex flex-wrap items-center justify-between gap-1.5 p-2.5 md:gap-2 md:p-4">
      <div className="pointer-events-auto relative flex items-center gap-1.5 md:gap-2">
        <div className="glass-panel flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-cream-50 md:gap-2 md:px-3.5">
          <Sparkles className="h-3.5 w-3.5 text-amber-300 md:h-4 md:w-4" />
          <span className="hidden py-0.5 font-display text-sm leading-normal tracking-wide sm:inline">FocusTown</span>
          <span className="hidden h-3 w-px bg-white/15 sm:inline-block" />
          <button
            id="btn-switch-theme"
            onClick={() => setThemeOpen((o) => !o)}
            title="选择 3D 场景主题（10 套可选，快捷键 1-9/0）"
            className="flex items-center gap-1 text-xs font-medium text-amber-200 transition hover:text-amber-100"
          >
            <span className="max-w-[130px] truncate sm:max-w-none">
              {currentTheme.emoji} {currentTheme.name}
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" />
          </button>
        </div>

        {themeOpen && (
          <div className="glass-panel absolute left-0 top-11 z-50 max-h-[72vh] w-[280px] overflow-y-auto rounded-2xl p-2 text-cream-50 sm:w-[460px]">
            <div className="px-2 py-1 text-[11px] font-semibold text-cream-200/70">选择 3D 沉浸远景场景（10 套 · 点右上「窗景」直面窗外风光）</div>
            <div className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  id={`btn-theme-${t.id}`}
                  onClick={() => selectTheme(t)}
                  className={`flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left transition ${
                    room.theme === t.id ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/40' : 'hover:bg-white/10'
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
          onClick={cycleMood}
          title="切换室内灯光氛围（暖灯 / 暮色 / 月光 / 随时间）"
          aria-label="切换灯光氛围"
          className="glass-panel flex items-center gap-1 rounded-full px-2 py-1.5 text-xs text-amber-200 hover:bg-white/15 md:px-2.5"
        >
          <MoodIcon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{currentMood.label}</span>
        </button>

        <button
          onClick={() => room.setPanel('room')}
          className="glass-panel hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-cream-100 hover:bg-white/15 sm:flex"
          title="创建或加入好友密码房"
        >
          <span className={`h-2 w-2 rounded-full ${room.connection === 'supabase' ? 'bg-emerald-400' : 'bg-amber-300'}`} />
          <Users className="h-3.5 w-3.5" />
          <span>{occupants.length} 人在座</span>
          {room.roomId !== 'public' && (
            <span className="rounded bg-amber-400/25 px-1.5 py-0.5 font-mono text-[11px] text-amber-200">#{room.roomId}</span>
          )}
        </button>
      </div>

      <div className="pointer-events-auto flex items-center gap-1.5">
        <div className="glass-panel flex items-center gap-0.5 rounded-full p-1 text-xs md:gap-1">
          <button
            id="btn-cam-overview"
            aria-label="全景视角"
            title="全景视角"
            onClick={() => {
              room.setWardrobeOpen(false);
              room.setCamera('overview');
            }}
            className={`flex items-center gap-1 rounded-full px-2 py-1 font-medium transition md:px-2.5 ${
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
            className={`flex items-center gap-1 rounded-full px-2 py-1 font-medium transition md:px-2.5 ${
              room.cameraMode === 'vista' ? 'bg-amber-300 text-night-900' : 'text-cream-100/80 hover:bg-white/10'
            }`}
          >
            <Mountain className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">窗景</span>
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
            className={`flex items-center gap-1 rounded-full px-2 py-1 font-medium transition md:px-2.5 ${
              room.cameraMode === 'focus_character' ? 'bg-cream-100 text-night-900' : 'text-cream-100/80 hover:bg-white/10'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">看我</span>
          </button>
        </div>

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

        <button
          id="btn-open-auth"
          onClick={() => room.setAuthOpen(true)}
          className="glass-panel flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold text-cream-100 transition hover:bg-white/15"
          title={accountEmail ? `已登录：${accountEmail}` : '注册或登录账号，永久保存专注档案'}
        >
          <span className={`h-2 w-2 rounded-full ${accountEmail ? 'bg-emerald-400' : 'bg-amber-300'}`} />
          <span className="max-w-[72px] truncate">{accountEmail ? nickname : '登录/注册'}</span>
        </button>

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
          <IconBtn active={room.panel === 'quests'} onClick={() => room.setPanel('quests')} title="每日签到与成就领豆" dot={canCheckIn}>
            <Trophy className="h-4 w-4" />
          </IconBtn>
          <IconBtn active={room.panel === 'stats'} onClick={() => room.setPanel('stats')} title="专注数据统计">
            <BarChart3 className="h-4 w-4" />
          </IconBtn>
          <IconBtn active={room.panel === 'bookshelf'} onClick={() => room.setPanel('bookshelf')} title="个人虚拟书架">
            <BookOpen className="h-4 w-4" />
          </IconBtn>
          <IconBtn active={room.panel === 'settings'} onClick={() => room.setPanel('settings')} title="个性化设置与快捷键">
            <Settings className="h-4 w-4" />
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
