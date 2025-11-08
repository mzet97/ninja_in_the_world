/**
 * Notification Service
 * Serviço para gerenciar notificações e broadcast via SSE
 */

import { createClient } from '@/lib/supabase';
import { sseManager, NotificationPayload } from '@/lib/sse-manager';

export interface CreateNotificationData {
  titulo: string;
  mensagem: string;
  tipo: 'info' | 'warning' | 'error' | 'success';
  dados?: any;
  usuario_id?: string; // Opcional - se não fornecido, é global
}

export interface NotificationResponse {
  id: string;
  success: boolean;
  message: string;
}

/**
 * Cria uma nova notificação global ou específica
 */
export async function createNotification(
  data: CreateNotificationData
): Promise<NotificationResponse> {
  try {
    const supabase = createClient();
    
    // Criar notificação no banco
    const { data: notificacao, error } = await supabase
      .from('notificacoes_globais')
      .insert([
        {
          titulo: data.titulo,
          mensagem: data.mensagem,
          tipo: data.tipo,
          dados: data.dados || null,
          usuario_id: data.usuario_id || null,
          criado_em: new Date().toISOString()
        }
      ])
      .select()
      .single();

    if (error) {
      console.error('[NotificationService] Erro ao criar notificação:', error);
      return {
        id: '',
        success: false,
        message: 'Erro ao criar notificação'
      };
    }

    // Preparar payload para SSE
    const payload: NotificationPayload = {
      id: notificacao.id,
      type: notificacao.tipo,
      title: notificacao.titulo,
      message: notificacao.mensagem,
      data: notificacao.dados,
      createdAt: notificacao.criado_em
    };

    // Enviar via SSE
    if (data.usuario_id) {
      // Notificação específica para um usuário
      sseManager.sendToUser(data.usuario_id, payload);
    } else {
      // Broadcast global para todos os usuários conectados
      sseManager.broadcast(payload);
    }

    console.log(`[NotificationService] Notificação criada e enviada: ${notificacao.id}`);

    return {
      id: notificacao.id,
      success: true,
      message: 'Notificação criada com sucesso'
    };

  } catch (error) {
    console.error('[NotificationService] Erro inesperado:', error);
    return {
      id: '',
      success: false,
      message: 'Erro ao processar notificação'
    };
  }
}

/**
 * Marca notificação como lida
 */
export async function markAsRead(
  notificationId: string, 
  userId: string
): Promise<boolean> {
  try {
    const supabase = createClient();
    
    const { error } = await supabase
      .from('notificacoes_lidas')
      .insert([
        {
          notificacao_id: notificationId,
          usuario_id: userId,
          lido_em: new Date().toISOString()
        }
      ]);

    if (error) {
      console.error('[NotificationService] Erro ao marcar como lida:', error);
      return false;
    }

    console.log(`[NotificationService] Notificação ${notificationId} marcada como lida por ${userId}`);
    return true;

  } catch (error) {
    console.error('[NotificationService] Erro ao marcar como lida:', error);
    return false;
  }
}

/**
 * Obtém notificações para um usuário
 */
export async function getNotificationsForUser(
  userId: string,
  limit: number = 20,
  offset: number = 0
) {
  try {
    const supabase = createClient();
    
    // Buscar notificações globais e específicas do usuário
    const { data: notificacoes, error } = await supabase
      .from('notificacoes_globais')
      .select(`
        *,
        notificacoes_lidas!inner(
          lido_em
        )
      `)
      .or(`usuario_id.is.null,usuario_id.eq.${userId}`)
      .order('criado_em', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('[NotificationService] Erro ao buscar notificações:', error);
      return [];
    }

    return notificacoes || [];

  } catch (error) {
    console.error('[NotificationService] Erro ao buscar notificações:', error);
    return [];
  }
}

/**
 * Obtém estatísticas de notificações
 */
export async function getNotificationStats(userId: string) {
  try {
    const supabase = createClient();
    
    // Total de notificações
    const { count: total } = await supabase
      .from('notificacoes_globais')
      .select('*', { count: 'exact', head: true })
      .or(`usuario_id.is.null,usuario_id.eq.${userId}`);

    // Notificações lidas
    const { count: lidas } = await supabase
      .from('notificacoes_globais')
      .select(`
        notificacoes_lidas!inner(
          lido_em
        )
      `)
      .or(`usuario_id.is.null,usuario_id.eq.${userId}`)
      .not('notificacoes_lidas.lido_em', 'is', null);

    return {
      total: total || 0,
      lidas: lidas || 0,
      pendentes: (total || 0) - (lidas || 0)
    };

  } catch (error) {
    console.error('[NotificationService] Erro ao buscar estatísticas:', error);
    return { total: 0, lidas: 0, pendentes: 0 };
  }
}