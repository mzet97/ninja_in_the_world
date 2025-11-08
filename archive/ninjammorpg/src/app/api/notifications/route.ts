import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase';
import { createNotification } from '@/lib/notification-service';

/**
 * POST /api/notifications
 * Cria uma nova notificação (global ou específica)
 */
export async function POST(request: NextRequest) {
  try {
    // Verificar autenticação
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

    // Verificar usuário autenticado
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

    // Parse do body
    const body = await request.json();
    const { titulo, mensagem, tipo = 'info', dados, usuario_id } = body;

    // Validações
    if (!titulo || !mensagem) {
      return new Response(
        JSON.stringify({ 
          error: 'Bad Request',
          message: 'Título e mensagem são obrigatórios',
          traceId: crypto.randomUUID()
        }),
        { 
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Validar tipo
    const validTypes = ['info', 'warning', 'error', 'success'];
    if (!validTypes.includes(tipo)) {
      return new Response(
        JSON.stringify({ 
          error: 'Bad Request',
          message: 'Tipo inválido. Use: info, warning, error, success',
          traceId: crypto.randomUUID()
        }),
        { 
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Criar notificação
    const result = await createNotification({
      titulo,
      mensagem,
      tipo,
      dados,
      usuario_id
    });

    if (!result.success) {
      return new Response(
        JSON.stringify({ 
          error: 'Internal Server Error',
          message: result.message,
          traceId: crypto.randomUUID()
        }),
        { 
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          id: result.id,
          titulo,
          mensagem,
          tipo,
          usuario_id
        },
        message: result.message,
        traceId: crypto.randomUUID()
      }),
      { 
        status: 201,
        headers: { 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('[Notifications API] Erro ao criar notificação:', error);
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal Server Error',
        message: 'Erro ao processar solicitação',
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
 * GET /api/notifications
 * Obtém notificações do usuário autenticado
 */
export async function GET(request: NextRequest) {
  try {
    // Verificar autenticação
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

    // Verificar usuário autenticado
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

    // Parâmetros de paginação
    const searchParams = request.nextUrl.searchParams;
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Buscar notificações do usuário
    const { data: notificacoes, error } = await supabase
      .from('notificacoes_globais')
      .select(`
        *,
        notificacoes_lidas!inner(
          lido_em
        )
      `)
      .or(`usuario_id.is.null,usuario_id.eq.${user.id}`)
      .order('criado_em', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('[Notifications API] Erro ao buscar notificações:', error);
      return new Response(
        JSON.stringify({ 
          error: 'Internal Server Error',
          message: 'Erro ao buscar notificações',
          traceId: crypto.randomUUID()
        }),
        { 
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Transformar dados para o frontend
    const transformedNotifications = (notificacoes || []).map((notif: any) => ({
      id: notif.id,
      title: notif.titulo,
      message: notif.mensagem,
      type: notif.tipo,
      data: notif.dados,
      createdAt: notif.criado_em,
      readAt: notif.notificacoes_lidas?.[0]?.lido_em || null,
      isRead: !!notif.notificacoes_lidas?.[0]?.lido_em
    }));

    return new Response(
      JSON.stringify({
        success: true,
        data: transformedNotifications,
        pagination: {
          limit,
          offset,
          total: transformedNotifications.length
        },
        traceId: crypto.randomUUID()
      }),
      { 
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('[Notifications API] Erro ao buscar notificações:', error);
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal Server Error',
        message: 'Erro ao processar solicitação',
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
 * PATCH /api/notifications/:id/read
 * Marca notificação como lida
 */
export async function PATCH(request: NextRequest) {
  try {
    // Verificar autenticação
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

    // Verificar usuário autenticado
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

    // Extrair ID da notificação da URL
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/');
    const notificationId = pathParts[pathParts.length - 2];

    if (!notificationId) {
      return new Response(
        JSON.stringify({ 
          error: 'Bad Request',
          message: 'ID da notificação é obrigatório',
          traceId: crypto.randomUUID()
        }),
        { 
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Marcar como lida
    const { error } = await supabase
      .from('notificacoes_lidas')
      .insert([
        {
          notificacao_id: notificationId,
          usuario_id: user.id,
          lido_em: new Date().toISOString()
        }
      ]);

    if (error) {
      console.error('[Notifications API] Erro ao marcar como lida:', error);
      return new Response(
        JSON.stringify({ 
          error: 'Internal Server Error',
          message: 'Erro ao marcar notificação como lida',
          traceId: crypto.randomUUID()
        }),
        { 
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Notificação marcada como lida',
        traceId: crypto.randomUUID()
      }),
      { 
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('[Notifications API] Erro ao marcar como lida:', error);
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal Server Error',
        message: 'Erro ao processar solicitação',
        traceId: crypto.randomUUID()
      }),
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}