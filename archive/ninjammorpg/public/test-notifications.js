/**
 * Script de teste para criar notificações
 * Execute no console do navegador ou use curl
 */

// Método 1: Usando fetch no console (quando logado)
async function criarNotificacaoDeTeste() {
  try {
    // Obter token do localStorage ou cookies
    const token = localStorage.getItem('sb-token') || document.cookie.match(/sb-token=([^;]+)/)?.[1];
    
    if (!token) {
      console.error('Token não encontrado. Faça login primeiro.');
      return;
    }

    const response = await fetch('/api/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        titulo: 'Notificação de Teste',
        mensagem: 'Esta é uma notificação de teste do sistema SSE!',
        tipo: 'info',
        dados: {
          test: true,
          timestamp: new Date().toISOString()
        }
      })
    });

    const data = await response.json();
    console.log('Notificação criada:', data);
  } catch (error) {
    console.error('Erro ao criar notificação:', error);
  }
}

// Método 2: Script para criar notificação global (admin)
async function criarNotificacaoGlobal() {
  const token = 'seu-token-admin-aqui'; // Substitua por um token válido
  
  try {
    const response = await fetch('/api/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        titulo: '🎉 Evento Global!',
        mensagem: 'Um novo torneio está começando! Participe e ganhe recompensas épicas!',
        tipo: 'success',
        dados: {
          eventType: 'tournament',
          eventId: 'tournament-123',
          rewards: ['1000 moedas', 'Item raro', 'XP bônus']
        }
      })
    });

    const data = await response.json();
    console.log('Notificação global criada:', data);
  } catch (error) {
    console.error('Erro:', error);
  }
}

// Método 3: Testar SSE manualmente
function testarSSE() {
  console.log('Testando conexão SSE...');
  
  const eventSource = new EventSource('/api/notifications/sse');
  
  eventSource.addEventListener('connected', (event) => {
    console.log('✅ Conectado ao SSE:', event.data);
  });
  
  eventSource.addEventListener('notification', (event) => {
    console.log('📢 Nova notificação:', JSON.parse(event.data));
  });
  
  eventSource.addEventListener('notification_read', (event) => {
    console.log('👁️ Notificação marcada como lida:', JSON.parse(event.data));
  });
  
  eventSource.onerror = (error) => {
    console.error('❌ Erro na conexão SSE:', error);
  };
  
  eventSource.onclose = () => {
    console.log('🔌 Conexão SSE fechada');
  };
  
  // Fechar após 30 segundos
  setTimeout(() => {
    eventSource.close();
    console.log('Conexão fechada após teste');
  }, 30000);
}

// Exportar funções para uso global
window.testeNotificacoes = {
  criarNotificacaoDeTeste,
  criarNotificacaoGlobal,
  testarSSE
};