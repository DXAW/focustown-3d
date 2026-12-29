'use client';
import { useTimerStore } from '@/stores/useTimerStore';
import { useAudioStore } from '@/stores/useAudioStore';
import { useRoomStore } from '@/stores/useRoomStore';
import { MUSIC_TRACKS, getAudioEngine } from '@/lib/audioEngine';
import { THEME_NAMES } from '@/constants/shopItems';
import { formatClock } from '@/lib/utils';

type DocPiPAPI = {
  requestWindow: (opts?: { width?: number; height?: number }) => Promise<Window>;
  window: Window | null;
};

function getDocPiP(): DocPiPAPI | null {
  if (typeof window === 'undefined') return null;
  const api = (window as unknown as { documentPictureInPicture?: DocPiPAPI }).documentPictureInPicture;
  return api && typeof api.requestWindow === 'function' ? api : null;
}

let pipWindow: Window | null = null;
let pipInterval: number | null = null;

function getTimerDisplay() {
  const t = useTimerStore.getState();
  let ms = 0;
  if (t.phase === 'idle') {
    ms = t.mode === 'stopwatch' ? 0 : t.demo ? 5000 : t.focusMin * 60000;
  } else if (t.mode === 'stopwatch' && t.phase === 'focus') {
    ms = t.getFocusElapsed();
  } else if (t.paused) {
    ms = t.remainingMs;
  } else {
    ms = t.endsAt ? Math.max(0, t.endsAt - Date.now()) : 0;
  }
  const total =
    t.phase === 'break' ? (t.demo ? 3000 : t.breakMin * 60000) : t.demo ? 5000 : t.focusMin * 60000;
  const pct =
    t.phase !== 'idle' && t.mode !== 'stopwatch' && total > 0
      ? Math.max(0, Math.min(100, ((total - ms) / total) * 100))
      : 0;
  const statusText =
    t.phase === 'focus'
      ? t.paused
        ? '已暂停'
        : '专注进行中'
      : t.phase === 'break'
        ? '茶歇休息中'
        : '准备开始专注';
  return { clock: formatClock(ms), pct, statusText, phase: t.phase, paused: t.paused };
}

function renderPiP(doc: Document) {
  const { clock, pct, statusText, phase, paused } = getTimerDisplay();
  const audio = useAudioStore.getState();
  const room = useRoomStore.getState();
  const track = MUSIC_TRACKS[audio.trackIndex] ?? MUSIC_TRACKS[0];
  const isPlaying = audio.enabled && audio.musicOn;

  const elClock = doc.getElementById('pip-clock');
  const elStatus = doc.getElementById('pip-status');
  const elProg = doc.getElementById('pip-prog');
  const elTrack = doc.getElementById('pip-track');
  const elScene = doc.getElementById('pip-scene');
  const elTimerBtn = doc.getElementById('pip-timer-btn');
  const elMusicBtn = doc.getElementById('pip-music-btn');

  if (elClock) elClock.textContent = clock;
  if (elStatus) elStatus.textContent = statusText;
  if (elProg) elProg.style.width = `${pct}%`;
  if (elTrack) elTrack.textContent = audio.customUrl ? '本地音乐 · Playlist' : track.name;
  if (elScene) elScene.textContent = THEME_NAMES[room.theme] ?? 'FocusTown 3D';
  if (elTimerBtn) elTimerBtn.textContent = phase === 'idle' ? '▶ 开始' : paused ? '▶ 继续' : '⏸ 暂停';
  if (elMusicBtn) elMusicBtn.textContent = isPlaying ? '⏸' : '▶';
}

export function isDocumentPiPOpen() {
  return !!(pipWindow && !pipWindow.closed);
}

/**
 * 打开或关闭跨应用置顶画中画（Document Picture-in-Picture）悬浮迷你窗
 * - 支持 Chrome/Edge 原生全局置顶小窗（即使切去 Word / VSCode / 论文 PDF 也始终置顶显示番茄钟与音乐播控）
 * - 不支持的浏览器自动返回 'fallback'，由页面内可拖动悬浮迷你窗接管，保证 100% 可用
 */
export async function toggleDocumentPiP(): Promise<'opened' | 'closed' | 'fallback'> {
  if (pipWindow && !pipWindow.closed) {
    pipWindow.close();
    pipWindow = null;
    if (pipInterval) {
      clearInterval(pipInterval);
      pipInterval = null;
    }
    return 'closed';
  }

  const api = getDocPiP();
  if (!api) return 'fallback';

  try {
    const win = await api.requestWindow({ width: 326, height: 178 });
    pipWindow = win;
    const doc = win.document;
    doc.title = 'FocusTown 3D · 悬浮专注窗';
    doc.body.style.cssText =
      'margin:0;background:radial-gradient(circle at top left,#1b2440,#0c1020);color:#fff8ec;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;user-select:none;overflow:hidden;';

    doc.body.innerHTML = `
      <div style="position:relative;padding:14px 16px;height:100vh;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;">
        <div style="position:absolute;top:0;left:0;right:0;height:3px;background:rgba(255,255,255,0.1);">
          <div id="pip-prog" style="height:100%;width:0%;background:linear-gradient(90deg,#6ee7b7,#fbbf24);transition:width 0.3s;"></div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:rgba(255,235,205,0.75);">
          <span id="pip-status">专注进行中</span>
          <span id="pip-scene" style="opacity:0.8;">FocusTown 3D</span>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:4px 0;">
          <div id="pip-clock" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:36px;font-weight:800;letter-spacing:-0.02em;color:#fff8ec;">25:00</div>
          <button id="pip-timer-btn" style="border:none;border-radius:10px;background:#fbbf24;color:#111827;font-weight:700;font-size:12px;padding:8px 13px;cursor:pointer;">▶ 开始</button>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.1);">
          <div id="pip-track" style="font-size:11px;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;">Lo-Fi · 雨夜便利店</div>
          <div style="display:flex;gap:4px;">
            <button id="pip-music-btn" style="border:none;border-radius:8px;background:rgba(255,255,255,0.14);color:#fff8ec;font-size:11px;padding:4px 9px;cursor:pointer;">▶</button>
            <button id="pip-next-btn" style="border:none;border-radius:8px;background:rgba(255,255,255,0.14);color:#fff8ec;font-size:11px;padding:4px 9px;cursor:pointer;">⏭</button>
          </div>
        </div>
      </div>
    `;

    doc.getElementById('pip-timer-btn')?.addEventListener('click', () => {
      const t = useTimerStore.getState();
      if (t.phase === 'idle') {
        if (useRoomStore.getState().mySeat === null) useRoomStore.getState().sitAt(4);
        t.start();
      } else if (t.paused) {
        t.resume();
      } else {
        t.pause();
      }
      renderPiP(doc);
    });

    doc.getElementById('pip-music-btn')?.addEventListener('click', () => {
      const a = useAudioStore.getState();
      getAudioEngine()?.ensure();
      if (!a.enabled) {
        a.setEnabled(true);
        a.setMusicOn(true);
      } else {
        a.setMusicOn(!a.musicOn);
      }
      renderPiP(doc);
    });

    doc.getElementById('pip-next-btn')?.addEventListener('click', () => {
      const a = useAudioStore.getState();
      getAudioEngine()?.ensure();
      a.setEnabled(true);
      a.setMusicOn(true);
      a.setTrack((a.trackIndex + 1) % MUSIC_TRACKS.length);
      renderPiP(doc);
    });

    renderPiP(doc);
    pipInterval = window.setInterval(() => {
      if (!pipWindow || pipWindow.closed) {
        if (pipInterval) clearInterval(pipInterval);
        pipInterval = null;
        pipWindow = null;
        return;
      }
      renderPiP(doc);
    }, 300);

    win.addEventListener('pagehide', () => {
      if (pipInterval) clearInterval(pipInterval);
      pipInterval = null;
      pipWindow = null;
    });

    return 'opened';
  } catch {
    return 'fallback';
  }
}
