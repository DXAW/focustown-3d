'use client';
import { useEffect, useRef } from 'react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useTimerStore } from '@/stores/useTimerStore';
import { useAudioStore, type AmbientTrack } from '@/stores/useAudioStore';
import { useTodoStore } from '@/stores/useTodoStore';
import { buildSelf } from '@/stores/selectors';
import { connectRoom, type RealtimeAdapter } from '@/lib/supabase';
import { createBot, stepBots, targetBotCount } from '@/lib/botSimulator';
import { getAudioEngine, MUSIC_TRACKS, playChime } from '@/lib/audioEngine';
import { syncAccountSnapshot } from '@/lib/auth';
import { SEAT_COUNT } from '@/constants/seats';
import type { ReactionEvent, ReactionType } from '@/types';
import { uid } from '@/lib/utils';

let activeAdapter: RealtimeAdapter | null = null;

const BOT_NOTE_REPLIES = [
  '收到你的小纸条啦！这轮一起稳稳冲刺 ✨',
  '谢谢你～窗外风景真好，我们继续加油 ☕',
  '同频收到！写完这节一起休息喝口水 🌿',
  '被你鼓励到了，感觉专注力瞬间拉满 💪',
];

/** 发送轻互动或静音小纸条给指定角色（真人经由 Realtime/Firestore 跨实例广播，Bot 本地温柔回信） */
export function sendReaction(toId: string, type: ReactionType, note?: string) {
  const user = useUserStore.getState();
  const room = useRoomStore.getState();
  const cleanNote = note ? note.trim().slice(0, 20) : undefined;
  const ev: ReactionEvent = {
    id: uid('rx'),
    type,
    fromId: user.userId,
    fromName: user.nickname,
    toId,
    at: Date.now(),
    note: cleanNote,
  };
  room.pushReaction(ev);
  playChime(type === 'note' ? 'soft' : 'pop');

  const isBot = room.bots.some((b) => b.userId === toId);
  if (isBot) {
    const bot = room.bots.find((b) => b.userId === toId);
    if (type === 'coffee') room.toast(`给 ${bot?.nickname} 送了一杯冰美式 ☕`, '☕');
    else if (type === 'cheer') room.toast(`拍了拍 ${bot?.nickname} 加油 ✨`, '✨');
    else if (type === 'note') {
      room.toast(`悄悄递给 ${bot?.nickname} 一张纸条：「${cleanNote || '一起加油！'}」`, '💌');
    } else if (type === 'team') {
      const tid = room.teamId ?? uid('team');
      room.setTeamId(tid);
      room.setBots((prev) => prev.map((b) => (b.userId === toId ? { ...b, teamGroupId: tid } : b)));
      room.toast(`已与 ${bot?.nickname} 组队同频！专注享 1.5x 咖啡豆加成`, '🌈');
    }
    // Bot 2 秒后温柔回礼 / 回传纸条
    if (type === 'note') {
      setTimeout(() => {
        if (useUserStore.getState().settings.dndNotes) return;
        const reply = BOT_NOTE_REPLIES[Math.floor(Math.random() * BOT_NOTE_REPLIES.length)];
        const back: ReactionEvent = {
          id: uid('rx'),
          type: 'note',
          fromId: toId,
          fromName: bot?.nickname ?? '同桌',
          toId: user.userId,
          at: Date.now(),
          note: reply,
        };
        useRoomStore.getState().pushReaction(back);
        useRoomStore.getState().toast(`${bot?.nickname} 回传纸条：「${reply}」`, '💌');
        playChime('soft');
      }, 2200);
    } else if (type !== 'team' && Math.random() < 0.65) {
      setTimeout(() => {
        const back: ReactionEvent = {
          id: uid('rx'),
          type: 'cheer',
          fromId: toId,
          fromName: bot?.nickname ?? '搭子',
          toId: user.userId,
          at: Date.now(),
        };
        useRoomStore.getState().pushReaction(back);
        useRoomStore.getState().toast(`${bot?.nickname} 回了你一个加油 ✨`, '💛');
        playChime('pop');
      }, 1800);
    }
  } else {
    activeAdapter?.send(ev);
    if (type === 'coffee') room.toast('已送出一杯冰美式 ☕', '☕');
    else if (type === 'cheer') room.toast('已拍一拍加油 ✨', '✨');
    else if (type === 'note') room.toast(`已递出静音小纸条：「${cleanNote || '一起加油！'}」`, '💌');
  }
}

/** 挂载在房间页面顶层：统一驱动计时器、防分心监听、联机同步、Bot 模拟与音频引擎 */
export function useRoomRuntime(roomId: string) {
  const userId = useUserStore((s) => s.userId);
  const ambientBots = useUserStore((s) => s.settings.ambientBots);
  const preferredTheme = useUserStore((s) => s.preferredTheme);
  const remote = useRoomStore((s) => s.remote);
  const mySeat = useRoomStore((s) => s.mySeat);

  // 初始化房间 ID（仅在切换房间路由时重置座位）与主题同步（切换主题保持已落座状态）
  const registered = useUserStore((s) => s.registered);
  useEffect(() => {
    const r = useRoomStore.getState();
    r.setRoom(roomId);
    r.setTheme(useUserStore.getState().preferredTheme);
  }, [roomId]);

  useEffect(() => {
    useRoomStore.getState().setTheme(preferredTheme);
  }, [preferredTheme]);

  useEffect(() => {
    if (!registered) return;
    const r = useRoomStore.getState();
    if (r.mySeat === null) {
      const taken = new Set<number>();
      Object.values(r.remote).forEach((o) => o.seatIndex >= 0 && taken.add(o.seatIndex));
      r.bots.forEach((b) => taken.add(b.seatIndex));
      const free = Array.from({ length: SEAT_COUNT }, (_, i) => i).filter((i) => !taken.has(i));
      const picked = free.length ? free[Math.floor(Math.random() * free.length)] : 4;
      r.sitAt(picked);
    }
  }, [registered, roomId]);

  // 1. 计时器每秒 tick
  useEffect(() => {
    const id = setInterval(() => useTimerStore.getState().tick(), 500);
    return () => clearInterval(id);
  }, []);

  // 2. 温和防分心监听（SPEC §4.2）：严格模式下切出标签页超过 15 秒提示
  const hiddenAt = useRef<number | null>(null);
  useEffect(() => {
    const onVis = () => {
      const strict = useUserStore.getState().settings.strictMode;
      const timer = useTimerStore.getState();
      if (document.hidden) {
        if (strict && timer.phase === 'focus' && !timer.paused) hiddenAt.current = Date.now();
      } else if (hiddenAt.current) {
        const awaySec = (Date.now() - hiddenAt.current) / 1000;
        hiddenAt.current = null;
        if (awaySec >= 15 && timer.phase === 'focus' && !timer.paused) {
          timer.addDistraction();
          useRoomStore.getState().toast(`刚才离开页面 ${Math.round(awaySec)} 秒，已温和记录，继续加油～`, '🌿');
        }
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // 3. Realtime 联机连接（Supabase 或内置服务端实时联机枢纽）
  useEffect(() => {
    let seenPeerIds = new Set<string>();
    let firstSync = true;

    const adapter = connectRoom(roomId, userId, {
      onSync: (occ) => {
        const store = useRoomStore.getState();
        store.setRemote(occ);

        // 实时新朋友入室提醒
        const incomingIds = new Set(Object.keys(occ));
        if (!firstSync) {
          Object.values(occ).forEach((peer) => {
            if (!seenPeerIds.has(peer.userId) && peer.seatIndex >= 0) {
              store.toast(`${peer.nickname} 悄悄走进了自习室，正在${peer.statusTag} 👋`, '✨');
            }
          });
        }
        firstSync = false;
        seenPeerIds = incomingIds;

        // 真人座位冲突自动礼让（若两位真人恰好落到同一座位，ID 较大者自动换到最近空座）
        if (store.mySeat !== null) {
          const conflict = Object.values(occ).find((p) => p.seatIndex === store.mySeat);
          if (conflict && userId > conflict.userId) {
            const occupied = new Set<number>(Object.values(occ).map((p) => p.seatIndex));
            const free = Array.from({ length: SEAT_COUNT }, (_, i) => i).find((i) => !occupied.has(i));
            if (free !== undefined) store.sitAt(free);
          }
        }
      },
      onReaction: (ev) => {
        const store = useRoomStore.getState();
        store.pushReaction(ev);
        const me = useUserStore.getState();
        if (ev.toId === me.userId) {
          if (ev.type === 'note') {
            if (me.settings.dndNotes) return;
            store.toast(`${ev.fromName} 递来静音纸条：「${ev.note || '一起加油！'}」`, '💌');
            playChime('soft');
            return;
          }
          const msg = ev.type === 'coffee' ? `${ev.fromName} 送了你一杯冰美式` : `${ev.fromName} 拍了拍你加油`;
          store.toast(msg, ev.type === 'coffee' ? '☕' : '✨');
          playChime('pop');
        }
      },
    });
    activeAdapter = adapter;
    useRoomStore.getState().setConnection(adapter.kind);

    const pushSelf = () => adapter.track(buildSelf(useRoomStore.getState()));
    pushSelf();
    const u1 = useRoomStore.subscribe(pushSelf);
    const u2 = useUserStore.subscribe(pushSelf);
    const u3 = useTimerStore.subscribe(pushSelf);

    return () => {
      u1();
      u2();
      u3();
      adapter.disconnect();
      if (activeAdapter === adapter) activeAdapter = null;
    };
  }, [roomId, userId]);

  // 4. 默认一半座位（4/8）已有 NPC（Ambient Bots）
  useEffect(() => {
    if (!ambientBots) {
      useRoomStore.getState().setBots([]);
      return;
    }
    const reconcile = () => {
      const r = useRoomStore.getState();
      const taken = new Set<number>();
      if (r.mySeat !== null) taken.add(r.mySeat);
      Object.values(r.remote).forEach((o) => o.seatIndex >= 0 && taken.add(o.seatIndex));

      const realSeatedCount = (r.mySeat !== null ? 1 : 0) + Object.values(r.remote).filter((o) => o.seatIndex >= 0).length;
      const freeSeats = SEAT_COUNT - taken.size;
      const want = targetBotCount(realSeatedCount, freeSeats, r.mySeat !== null);

      const kept = r.bots.filter((b) => !taken.has(b.seatIndex));
      kept.forEach((b) => taken.add(b.seatIndex));

      if (kept.length === want && kept.length === r.bots.length) return;
      const next = kept.slice(0, want);
      const usedNames = new Set(next.map((b) => b.nickname));
      // 交错选座让画面更自然均匀
      const preferredOrder = [0, 3, 5, 7, 1, 2, 4, 6];
      for (const s of preferredOrder) {
        if (next.length >= want) break;
        if (!taken.has(s)) {
          next.push(createBot(s, usedNames));
          taken.add(s);
        }
      }
      r.setBots(next);
    };
    reconcile();
    const id = setInterval(() => {
      const stepped = stepBots(useRoomStore.getState().bots);
      if (stepped) useRoomStore.getState().setBots(stepped);
    }, 3000);
    return () => clearInterval(id);
  }, [ambientBots, remote, mySeat, roomId]);

  // 5. 音频引擎与 useAudioStore 同步（10 轨白噪音 + 10 首音乐 + 独立黑胶底噪 + 多文件本地歌单连播）
  const audio = useAudioStore();
  useEffect(() => {
    const eng = getAudioEngine();
    if (!eng) return;
    if (!audio.enabled) {
      eng.setMaster(0);
      eng.setMusic(false, MUSIC_TRACKS[audio.trackIndex] ?? MUSIC_TRACKS[0]);
      eng.setVinylCrackle(false, 0);
      return;
    }
    eng.ensure();
    eng.setMaster(audio.masterVolume);
    eng.setMusicVolume(audio.musicVolume);
    eng.setVinylCrackle(audio.vinylCrackle, audio.vinylLevel);
    eng.setOnCustomEnded(() => {
      const cur = useAudioStore.getState();
      if (cur.localPlaylist.length > 1) {
        cur.stepLocalTrack(1);
      }
    });
    eng.setOnBuiltInEnded(() => {
      const cur = useAudioStore.getState();
      if (cur.playMode === 'single') return;
      const nextIdx = cur.advanceTrack(MUSIC_TRACKS.length, 1);
      const nextTrack = MUSIC_TRACKS[nextIdx];
      if (nextTrack) {
        useRoomStore.getState().toast(`自动连播下一首：${nextTrack.name}`, '🎵');
      }
    });
    const track = MUSIC_TRACKS[audio.trackIndex] ?? MUSIC_TRACKS[0];
    const loopSingle = audio.playMode === 'single' || (!!audio.customUrl && audio.localPlaylist.length <= 1);
    eng.setMusic(audio.musicOn, audio.customUrl ? { ...track, src: audio.customUrl } : track, loopSingle);
    (['rain', 'cafe', 'keyboard', 'fire', 'ocean', 'train', 'crickets', 'chimes', 'snowwind', 'harbor'] as AmbientTrack[]).forEach((t) =>
      eng.setAmbient(t, audio.ambient[t] ?? 0),
    );
  }, [
    audio.enabled,
    audio.masterVolume,
    audio.musicVolume,
    audio.musicOn,
    audio.trackIndex,
    audio.playMode,
    audio.customUrl,
    audio.localPlaylist.length,
    audio.vinylCrackle,
    audio.vinylLevel,
    audio.ambient,
  ]);

  // 6. 已登录正式账号（微信 / 邮箱）全量防抖持久化同步（Supabase Postgres / 服务端持久库 + 本地兜底）
  const accountEmail = useUserStore((s) => s.accountEmail);
  const nickname = useUserStore((s) => s.nickname);
  const beans = useUserStore((s) => s.beans);
  const unlockedLen = useUserStore((s) => s.unlocked.length);
  const sessionsLen = useUserStore((s) => s.sessions.length);
  const booksLen = useUserStore((s) => s.books.length);
  const checkInLen = useUserStore((s) => s.checkInDates.length);
  const lastCheckInDate = useUserStore((s) => s.lastCheckInDate);
  const journalLen = useUserStore((s) => Object.keys(s.journalEntries ?? {}).length);
  const claimedLen = useUserStore((s) => s.claimedQuests.length);
  const petBond = useUserStore((s) => s.petBond);
  const dailyGoalMinutes = useUserStore((s) => s.dailyGoalMinutes);
  const todoItems = useTodoStore((s) => s.items);
  const activePlan = useTodoStore((s) => s.activePlan);
  const todoDoneCount = todoItems.filter((t) => t.done).length;
  useEffect(() => {
    if (!accountEmail) return;
    const t = setTimeout(() => {
      const u = useUserStore.getState();
      const td = useTodoStore.getState();
      void syncAccountSnapshot(u.accountEmail, u.userId, {
        nickname: u.nickname,
        region: u.region,
        statusTag: u.statusTag,
        avatar: u.avatar,
        beans: u.beans,
        totalBeansEarned: u.totalBeansEarned,
        unlocked: u.unlocked,
        sessions: u.sessions,
        books: u.books,
        preferredTheme: u.preferredTheme,
        petBond: u.petBond,
        petName: u.petName,
        checkInDates: u.checkInDates,
        lastCheckInDate: u.lastCheckInDate,
        claimedQuests: u.claimedQuests,
        visitedThemes: u.visitedThemes,
        journalEntries: u.journalEntries,
        todos: td.items,
        activePlan: td.activePlan,
        dailyGoalMinutes: u.dailyGoalMinutes,
      }).then((res) => {
        if (res.ok) {
          useUserStore.getState().setSyncMeta({
            lastSyncedAt: res.updatedAt ?? new Date().toISOString(),
            storageBackend: res.persistedTo ?? 'server_file',
          });
        }
      });
    }, 700);
    return () => clearTimeout(t);
  }, [
    accountEmail,
    nickname,
    beans,
    unlockedLen,
    sessionsLen,
    booksLen,
    checkInLen,
    lastCheckInDate,
    journalLen,
    claimedLen,
    petBond,
    dailyGoalMinutes,
    preferredTheme,
    todoItems.length,
    todoDoneCount,
    activePlan?.createdAt,
  ]);
}
