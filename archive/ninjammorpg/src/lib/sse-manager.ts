/**
 * SSE Connection Manager
 * Gerencia conexões SSE ativas e broadcast de notificações
 */

export interface SSEConnection {
  id: string;
  userId: string;
  response: Response;
  createdAt: Date;
  lastActivity: Date;
}

export interface NotificationPayload {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  data?: any;
  createdAt: string;
}

class SSEManager {
  private connections: Map<string, SSEConnection> = new Map();
  private userConnections: Map<string, Set<string>> = new Map();

  /**
   * Adiciona uma nova conexão SSE
   */
  addConnection(connection: SSEConnection): void {
    this.connections.set(connection.id, connection);
    
    // Mapear conexões por usuário
    if (!this.userConnections.has(connection.userId)) {
      this.userConnections.set(connection.userId, new Set());
    }
    this.userConnections.get(connection.userId)!.add(connection.id);

    console.log(`[SSE] Conexão adicionada: ${connection.id} para usuário ${connection.userId}`);
  }

  /**
   * Remove uma conexão SSE
   */
  removeConnection(connectionId: string): void {
    const connection = this.connections.get(connectionId);
    if (!connection) return;

    // Remover do mapeamento por usuário
    const userConnections = this.userConnections.get(connection.userId);
    if (userConnections) {
      userConnections.delete(connectionId);
      if (userConnections.size === 0) {
        this.userConnections.delete(connection.userId);
      }
    }

    this.connections.delete(connectionId);
    console.log(`[SSE] Conexão removida: ${connectionId}`);
  }

  /**
   * Envia notificação para um usuário específico
   */
  sendToUser(userId: string, notification: NotificationPayload): void {
    const userConnections = this.userConnections.get(userId);
    if (!userConnections || userConnections.size === 0) {
      console.log(`[SSE] Nenhuma conexão ativa para usuário ${userId}`);
      return;
    }

    const message = this.formatSSEMessage('notification', notification);
    
    userConnections.forEach(connectionId => {
      const connection = this.connections.get(connectionId);
      if (connection) {
        this.sendMessage(connection, message);
      }
    });
  }

  /**
   * Envia notificação para todos os usuários conectados
   */
  broadcast(notification: NotificationPayload): void {
    const message = this.formatSSEMessage('notification', notification);
    
    this.connections.forEach(connection => {
      this.sendMessage(connection, message);
    });
  }

  /**
   * Envia mensagem para uma conexão específica
   */
  private sendMessage(connection: SSEConnection, message: string): void {
    try {
      connection.response.write(message);
      connection.lastActivity = new Date();
    } catch (error) {
      console.error(`[SSE] Erro ao enviar mensagem para conexão ${connection.id}:`, error);
      this.removeConnection(connection.id);
    }
  }

  /**
   * Formata mensagem no formato SSE
   */
  private formatSSEMessage(event: string, data: any): string {
    return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  }

  /**
   * Envia heartbeat para manter conexões ativas
   */
  sendHeartbeat(): void {
    const message = this.formatSSEMessage('heartbeat', { timestamp: new Date().toISOString() });
    
    this.connections.forEach(connection => {
      this.sendMessage(connection, message);
    });
  }

  /**
   * Remove conexões inativas (timeout de 5 minutos)
   */
  cleanupInactiveConnections(): void {
    const now = new Date();
    const timeout = 5 * 60 * 1000; // 5 minutos

    this.connections.forEach((connection, connectionId) => {
      if (now.getTime() - connection.lastActivity.getTime() > timeout) {
        console.log(`[SSE] Removendo conexão inativa: ${connectionId}`);
        this.removeConnection(connectionId);
      }
    });
  }

  /**
   * Obtém estatísticas das conexões
   */
  getStats(): {
    totalConnections: number;
    activeUsers: number;
    connectionsByUser: Record<string, number>;
  } {
    const connectionsByUser: Record<string, number> = {};
    
    this.userConnections.forEach((connections, userId) => {
      connectionsByUser[userId] = connections.size;
    });

    return {
      totalConnections: this.connections.size,
      activeUsers: this.userConnections.size,
      connectionsByUser
    };
  }
}

// Exportar singleton
export const sseManager = new SSEManager();

// Configurar cleanup periódico
setInterval(() => {
  sseManager.cleanupInactiveConnections();
}, 60000); // Verificar a cada minuto

// Configurar heartbeat
setInterval(() => {
  sseManager.sendHeartbeat();
}, 30000); // Heartbeat a cada 30 segundos