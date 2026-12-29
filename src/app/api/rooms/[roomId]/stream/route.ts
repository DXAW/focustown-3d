import { getRoomHub, sanitizeRoomId } from '@/lib/roomHub';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * 实时多人联机 SSE 订阅流（跨设备、跨浏览器零配置开箱即用）：
 * - 连接后立即推送当前房间所有真人在线座位快照
 * - 实时广播成员入座、换装、切沙发、专注计时变化与送咖啡/加油互动
 * - 每 15 秒发送保活心跳，兼容 Cloud Run / 反向代理长连接
 */
export async function GET(request: Request, context: { params: { roomId: string } }) {
  const roomId = sanitizeRoomId(context.params.roomId);
  const hub = getRoomHub();
  const encoder = new TextEncoder();

  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const sendLine = (text: string) => {
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          // stream already closed
        }
      };

      // 首次连接立刻下发房间快照
      const initial = {
        type: 'sync',
        occupants: hub.getSnapshot(roomId),
        serverTime: Date.now(),
      };
      sendLine(`data: ${JSON.stringify(initial)}\n\n`);

      const unsub = hub.subscribe(roomId, (ev) => {
        sendLine(`data: ${JSON.stringify(ev)}\n\n`);
      });

      const keepAlive = setInterval(() => {
        sendLine(`: ping ${Date.now()}\n\n`);
      }, 15_000);

      const close = () => {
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
