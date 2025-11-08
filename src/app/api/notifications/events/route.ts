import { NextRequest } from 'next/server';

// SSE endpoint para notificações em tempo real
export async function GET(req: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: any) => {
        controller.enqueue(encoder.encode(`event: ${event}\n`));
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      // Ping inicial
      send('ready', { ok: true, ts: Date.now() });

      // Exemplo: heartbeat para manter conexão
      const interval = setInterval(() => {
        send('heartbeat', { ts: Date.now() });
      }, 25000);

      // Encerrar ao fechar
      const close = () => {
        clearInterval(interval);
        controller.close();
      };

      // Não há como detectar diretamente req close aqui; rely on GC
      // Em rotas mais avançadas, usar Aborts e signals
    },
    cancel() {
      // noop
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    }
  });
}