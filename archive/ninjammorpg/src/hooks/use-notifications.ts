import { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/stores/auth-store';

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  data?: any;
  createdAt: string;
  readAt: string | null;
  isRead: boolean;
}

export interface UseNotificationsReturn {
  notifications: Notification[];
  unreadCount: number;
  isConnected: boolean;
  error: string | null;
  markAsRead: (notificationId: string) => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

/**
 * Hook para gerenciar notificações em tempo real via SSE
 */
export function useNotifications(): UseNotificationsReturn {
  const { user, token } = useAuthStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Calcular contador de não lidas
  const unreadCount = notifications.filter(n => !n.isRead).length;

  /**
   * Buscar notificações existentes via REST
   */
  const fetchNotifications = async () => {
    if (!token) return;

    try {
      const response = await fetch('/api/notifications', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Erro ao buscar notificações');
      }

      const data = await response.json();
      if (data.success) {
        setNotifications(data.data);
      }
    } catch (err) {
      console.error('[useNotifications] Erro ao buscar notificações:', err);
      setError('Erro ao carregar notificações');
    }
  };

  /**
   * Marcar notificação como lida
   */
  const markAsRead = async (notificationId: string) => {
    if (!token) return;

    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Erro ao marcar como lida');
      }

      // Atualizar estado local
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId 
            ? { ...n, isRead: true, readAt: new Date().toISOString() }
            : n
        )
      );
    } catch (err) {
      console.error('[useNotifications] Erro ao marcar como lida:', err);
      setError('Erro ao marcar notificação como lida');
    }
  };

  /**
   * Conectar ao SSE
   */
  const connectSSE = () => {
    if (!token || !user) return;

    // Limpar conexão existente
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    // Limpar timeout de reconexão
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }

    try {
      const eventSource = new EventSource('/api/notifications/sse');
      eventSourceRef.current = eventSource;

      // Evento de conexão estabelecida
      eventSource.addEventListener('connected', (event) => {
        console.log('[useNotifications] Conectado ao SSE');
        setIsConnected(true);
        setError(null);
        
        // Buscar notificações existentes
        fetchNotifications();
      });

      // Nova notificação
      eventSource.addEventListener('notification', (event) => {
        try {
          const notification = JSON.parse(event.data);
          console.log('[useNotifications] Nova notificação recebida:', notification);
          
          // Adicionar ao início da lista
          setNotifications(prev => [notification, ...prev]);
        } catch (err) {
          console.error('[useNotifications] Erro ao processar notificação:', err);
        }
      });

      // Notificação marcada como lida
      eventSource.addEventListener('notification_read', (event) => {
        try {
          const { notificationId } = JSON.parse(event.data);
          
          // Atualizar estado local
          setNotifications(prev => 
            prev.map(n => 
              n.id === notificationId 
                ? { ...n, isRead: true, readAt: new Date().toISOString() }
                : n
            )
          );
        } catch (err) {
          console.error('[useNotifications] Erro ao processar leitura:', err);
        }
      });

      // Erro na conexão
      eventSource.onerror = (event) => {
        console.error('[useNotifications] Erro na conexão SSE:', event);
        setIsConnected(false);
        setError('Erro na conexão com servidor');
        
        // Fechar conexão atual
        eventSource.close();
        
        // Tentar reconectar após 5 segundos
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('[useNotifications] Tentando reconectar...');
          connectSSE();
        }, 5000);
      };

      // Conexão fechada
      eventSource.onclose = () => {
        console.log('[useNotifications] Conexão SSE fechada');
        setIsConnected(false);
      };

    } catch (err) {
      console.error('[useNotifications] Erro ao conectar ao SSE:', err);
      setError('Erro ao conectar ao servidor');
      setIsConnected(false);
    }
  };

  /**
   * Desconectar do SSE
   */
  const disconnectSSE = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    setIsConnected(false);
  };

  // Efeito para conectar/desconectar baseado no estado de autenticação
  useEffect(() => {
    if (user && token) {
      connectSSE();
    } else {
      disconnectSSE();
      setNotifications([]);
    }

    return () => {
      disconnectSSE();
    };
  }, [user, token]);

  // Limpar ao desmontar
  useEffect(() => {
    return () => {
      disconnectSSE();
    };
  }, []);

  return {
    notifications,
    unreadCount,
    isConnected,
    error,
    markAsRead,
    refreshNotifications: fetchNotifications
  };
}