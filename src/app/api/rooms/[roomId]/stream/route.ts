import { getRoomHub, sanitizeRoomId } from '@/lib/roomHub';
import { firestoreListOccupants, firestoreListRecentReactions } from '@/lib/roomFirestore';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * 实时多人联机 SSE 订阅流（本地内存零延迟 + GCP Cloud Firestore 跨实例全球同步）：
 * - 连接后立即推送房间在线座位快照（自动合并 Firestore 跨容器真人）
 * - 实时广播成员入座、换装、切沙发、专注计时变化、送咖啡/加油与静音传纸条
 * - 每 4 秒同步一次 Firestore 跨实例状态（无 GCP 凭据时自动跳过、零开销）
 */
export async function GET(request: Request, context: { params: { roomId: string } }) {
  const roomId = sanitizeRoomId(context.params.roomId);
  const hub = getRoomHub();
  const encoder = new TextEncoder();

  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const seenReactionIds = new Set<string>();
      let lastReactionAt = Date.now() - 2_000;
      let lastHash = '';

      const sendLine = (text: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          // stream already closed
        }
      };

      const pushSync = (occupants: Record<string, unknown>) => {
        const hash = JSON.stringify(occupants);
        if (hash === lastHash) return;
        lastHash = hash;
        sendLine(`data: ${JSON.stringify({ type: 'sync', occupants, serverTime: Date.now() })}\n\n`);
      };

      // 首次连接立刻下发本地快照，并异步拉取 Firestore 跨实例快照
      pushSync(hub.getSnapshot(roomId));
      void firestoreListOccupants(roomId).then((cloudOcc) => {
        if (!closed && cloudOcc) {
          pushSync({ ...cloudOcc, ...hub.getSnapshot(roomId) });
        }
      });

      const unsub = hub.subscribe(roomId, (ev) => {
        if (ev.type === 'reaction') {
          seenReactionIds.add(ev.event.id);
          lastReactionAt = Math.max(lastReactionAt, ev.event.at || Date.now());
          sendLine(`data: ${JSON.stringify(ev)}\n\n`);
        } else {
          pushSync(ev.occupants);
        }
      });

      // 每 4 秒自动拉取 Firestore 跨实例真人成员与静音纸条/互动（无 GCP 凭据时瞬间返回 null）
      const cloudPoll = setInterval(() => {
        if (closed) return;
        void firestoreListOccupants(roomId).then((cloudOcc) => {
          if (!closed && cloudOcc) {
            pushSync({ ...cloudOcc, ...hub.getSnapshot(roomId) });
          }
        });
        void firestoreListRecentReactions(roomId, lastReactionAt).then((events) => {
          if (closed || !events.length) return;
          for (const ev of events) {
            if (seenReactionIds.has(ev.id)) continue;
            seenReactionIds.add(ev.id);
            lastReactionAt = Math.max(lastReactionAt, ev.at || Date.now());
            sendLine(`data: ${JSON.stringify({ type: 'reaction', event: ev })}\n\n`);
          }
          if (seenReactionIds.size > 120) seenReactionIds.clear();
        });
      }, 4_000);

      const keepAlive = setInterval(() => {
        sendLine(`: ping ${Date.now()}\n\n`);
      }, 15_000);

      const close = () => {
        if (closed) return;
        closed = true;
        clearInterval(cloudPoll);
        clearInterval(keepAlive);
        unsub();
        try {
          controller.close();
        } catch {
          // ignore
        }
      };

      cleanup = close;
      request.signal.addEventListener('abort', close);
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
