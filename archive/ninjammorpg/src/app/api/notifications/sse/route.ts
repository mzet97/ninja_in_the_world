import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase';
import { sseManager } from '@/lib/sse-manager';

// Desabilitar cache e timeout padrão
export const dynamic = 'force-dynamic';
export const maxDuration = 0; // Sem limite de duração

/**
 * SSE Endpoint para notificações em tempo real
 * Mantém conexão aberta e envia notificações para o usuário autenticado
 */
export async function GET(request: NextRequest) {
  try {
    // Obter token de autenticação
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ 
          error: 'Unauthorized',
          message: 'Token de autenticação necessário',
          traceId: crypto.randomUUID()
        }),
        { 
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    const token = authHeader.split(' ')[1];
    const supabase = createClient();

    // Verificar autenticação
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ 
          error: 'Unauthorized',
          message: 'Token inválido ou expirado',
          traceId: crypto.randomUUID()
        }),
        { 
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Buscar informações do personagem do usuário
    const { data: personagem, error: personagemError } = await supabase
      .from('personagens')
      .select('id')
      .eq('usuario_id', user.id)
      .single();

    if (personagemError || !personagem) {
      return new Response(
        JSON.stringify({ 
          error: 'Not Found',
          message: 'Personagem não encontrado',
          traceId: crypto.randomUUID()
        }),
        { 
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Criar stream SSE
    const encoder = new TextEncoder();
    const connectionId = crypto.randomUUID();
    
    // Headers necessários para SSE
    const headers = new Headers({
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, content-type',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
    });

    // Criar ReadableStream para SSE
    const stream = new ReadableStream({
      start(controller) {
        // Criar objeto de conexão
        const connection = {
          id: connectionId,
          userId: user.id,
          response: {
            write: (data: string) => {
              try {
                controller.enqueue(encoder.encode(data));
              } catch (error) {
                console.error(`[SSE] Erro ao escrever dados:`, error);
                controller.error(error);
              }
            }
          },
          createdAt: new Date(),
          lastActivity: new Date()
        };

        // Adicionar conexão ao gerenciador
        sseManager.addConnection(connection);

        // Enviar evento inicial de conexão
        const initialEvent = `event: connected\ndata: ${JSON.stringify({
          connectionId,
          userId: user.id,
          personagemId: personagem.id,
          timestamp: new Date().toISOString()
        })}\n\n`;
        
        connection.response.write(initialEvent);

        // Enviar notificações pendentes
        sendPendingNotifications(user.id, connection);

        // Handle cleanup quando a conexão for fechada
        request.signal.addEventListener('abort', () => {
          console.log(`[SSE] Conexão fechada pelo cliente: ${connectionId}`);
          sseManager.removeConnection(connectionId);
          controller.close();
        });

        // Cleanup em caso de erro
        controller.signal?.addEventListener('abort', () => {
          console.log(`[SSE] Stream fechado: ${connectionId}`);
          sseManager.removeConnection(connectionId);
        });
      },
      cancel() {
        console.log(`[SSE] Stream cancelado: ${connectionId}`);
        sseManager.removeConnection(connectionId);
      }
    });

    return new Response(stream, { headers });

  } catch (error) {
    console.error('[SSE] Erro no endpoint SSE:', error);
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal Server Error',
        message: 'Erro ao estabelecer conexão SSE',
        traceId: crypto.randomUUID()
      }),
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

/**
 * Envia notificações pendentes para o usuário
 */
async function sendPendingNotifications(userId: string, connection: any) {
  try {
    const supabase = createClient();
    
    // Buscar notificações globais não lidas
    const { data: notificacoes, error } = await supabase
      .from('notificacoes_globais')
      .select(`
        *,
        notificacoes_lidas!inner(
          lido_em
        )
      `)
      .is('notificacoes_lidas.lido_em', null)
      .order('criado_em', { ascending: false })
      .limit(10);

    if (error) {
      console.error('[SSE] Erro ao buscar notificações:', error);
      return;
    }

    // Enviar notificações pendentes
    if (notificacoes && notificacoes.length > 0) {
      notificacoes.forEach((notificacao: any) => {
        const payload = {
          id: notificacao.id,
          type: notificacao.tipo || 'info',
          title: notificacao.titulo,
          message: notificacao.mensagem,
          data: notificacao.dados,
          createdAt: notificacao.criado_em
        };

        const message = `event: notification\ndata: ${JSON.stringify(payload)}\n\n`;
        connection.response.write(message);
      });
    }

  } catch (error) {
    console.error('[SSE] Erro ao enviar notificações pendentes:', error);
  }
}

/**
 * Handle OPTIONS para CORS
 */
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, content-type',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
    }
  });
}