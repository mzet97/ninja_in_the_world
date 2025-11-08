-- Migration: Add performance indexes for pagination and sorting
-- Created at: 2024-01-03
-- Description: Add indexes to improve query performance on main API endpoints

-- Índices para tabela de missões (missions)
CREATE INDEX IF NOT EXISTS idx_missoes_nivel_minimo ON missoes(nivel_minimo);
CREATE INDEX IF NOT EXISTS idx_missoes_nivel_maximo ON missoes(nivel_maximo);
CREATE INDEX IF NOT EXISTS idx_missoes_tipo ON missoes(tipo);
CREATE INDEX IF NOT EXISTS idx_missoes_dificuldade ON missoes(dificuldade);
CREATE INDEX IF NOT EXISTS idx_missoes_created_at ON missoes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_missoes_nivel_range ON missoes(nivel_minimo, nivel_maximo);

-- Índices para tabela de eventos
CREATE INDEX IF NOT EXISTS idx_eventos_data_inicio ON eventos(data_inicio DESC);
CREATE INDEX IF NOT EXISTS idx_eventos_data_fim ON eventos(data_fim);
CREATE INDEX IF NOT EXISTS idx_eventos_tipo ON eventos(tipo);
CREATE INDEX IF NOT EXISTS idx_eventos_status ON eventos(status);
CREATE INDEX IF NOT EXISTS idx_eventos_created_at ON eventos(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_eventos_periodo ON eventos(data_inicio, data_fim);

-- Índices para tabela de torneios
CREATE INDEX IF NOT EXISTS idx_torneios_inscricoes_inicio ON torneios(inscricoes_inicio DESC);
CREATE INDEX IF NOT EXISTS idx_torneios_inscricoes_fim ON torneios(inscricoes_fim);
CREATE INDEX IF NOT EXISTS idx_torneios_torneio_inicio ON torneios(torneio_inicio);
CREATE INDEX IF NOT EXISTS idx_torneios_tipo ON torneios(tipo);
CREATE INDEX IF NOT EXISTS idx_torneios_status ON torneios(status);
CREATE INDEX IF NOT EXISTS idx_torneios_nivel_minimo ON torneios(nivel_minimo);
CREATE INDEX IF NOT EXISTS idx_torneios_nivel_maximo ON torneios(nivel_maximo);
CREATE INDEX IF NOT EXISTS idx_torneios_vilarejo_id ON torneios(vilarejo_id);
CREATE INDEX IF NOT EXISTS idx_torneios_periodo_inscricoes ON torneios(inscricoes_inicio, inscricoes_fim);
CREATE INDEX IF NOT EXISTS idx_torneios_periodo_torneio ON torneios(torneio_inicio, torneio_fim);

-- Índices para tabela de leilões
CREATE INDEX IF NOT EXISTS idx_leiloes_data_fim ON leiloes(data_fim ASC);
CREATE INDEX IF NOT EXISTS idx_leiloes_data_inicio ON leiloes(data_inicio);
CREATE INDEX IF NOT EXISTS idx_leiloes_status ON leiloes(status);
CREATE INDEX IF NOT EXISTS idx_leiloes_tipo_leilao ON leiloes(tipo_leilao);
CREATE INDEX IF NOT EXISTS idx_leiloes_lance_atual ON leiloes(lance_atual DESC);
CREATE INDEX IF NOT EXISTS idx_leiloes_vendedor_id ON leiloes(vendedor_id);
CREATE INDEX IF NOT EXISTS idx_leiloes_item_id ON leiloes(item_id);
CREATE INDEX IF NOT EXISTS idx_leiloes_periodo ON leiloes(data_inicio, data_fim);

-- Índices para tabela de notificações
CREATE INDEX IF NOT EXISTS idx_notificacoes_globais_created_at ON notificacoes_globais(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notificacoes_globais_tipo ON notificacoes_globais(tipo);
CREATE INDEX IF NOT EXISTS idx_notificacoes_globais_prioridade ON notificacoes_globais(prioridade);
CREATE INDEX IF NOT EXISTS idx_notificacoes_lidas_usuario_id ON notificacoes_lidas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_notificacoes_lidas_notificacao_id ON notificacoes_lidas(notificacao_id);
CREATE INDEX IF NOT EXISTS idx_notificacoes_lidas_created_at ON notificacoes_lidas(created_at);

-- Índices para tabela de participações em eventos
CREATE INDEX IF NOT EXISTS idx_participacoes_evento_evento_id ON participacoes_evento(evento_id);
CREATE INDEX IF NOT EXISTS idx_participacoes_evento_usuario_id ON participacoes_evento(usuario_id);
CREATE INDEX IF NOT EXISTS idx_participacoes_evento_status ON participacoes_evento(status);
CREATE INDEX IF NOT EXISTS idx_participacoes_evento_created_at ON participacoes_evento(created_at DESC);

-- Índices para tabela de transformações
CREATE INDEX IF NOT EXISTS idx_transformacoes_nome ON transformacoes(nome);
CREATE INDEX IF NOT EXISTS idx_transformacoes_tipo ON transformacoes(tipo);
CREATE INDEX IF NOT EXISTS idx_transformacoes_nivel_minimo ON transformacoes(nivel_minimo);
CREATE INDEX IF NOT EXISTS idx_transformacoes_created_at ON transformacoes(created_at DESC);

-- Índices para tabela de transformações desbloqueadas
CREATE INDEX IF NOT EXISTS idx_transformacoes_desbloqueadas_usuario_id ON transformacoes_desbloqueadas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_transformacoes_desbloqueadas_transformacao_id ON transformacoes_desbloqueadas(transformacao_id);
CREATE INDEX IF NOT EXISTS idx_transformacoes_desbloqueadas_created_at ON transformacoes_desbloqueadas(created_at DESC);

-- Índices para tabela de fragmentos de essência
CREATE INDEX IF NOT EXISTS idx_fragmentos_essencia_usuario_id ON fragmentos_essencia(usuario_id);
CREATE INDEX IF NOT EXISTS idx_fragmentos_essencia_tipo ON fragmentos_essencia(tipo);
CREATE INDEX IF NOT EXISTS idx_fragmentos_essencia_created_at ON fragmentos_essencia(created_at DESC);

-- Índices para tabela de auditoria de transformações
CREATE INDEX IF NOT EXISTS idx_auditoria_transformacoes_usuario_id ON auditoria_transformacoes(usuario_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_transformacoes_tipo ON auditoria_transformacoes(tipo);
CREATE INDEX IF NOT EXISTS idx_auditoria_transformacoes_created_at ON auditoria_transformacoes(created_at DESC);

-- Índices compostos para queries complexas
CREATE INDEX IF NOT EXISTS idx_missoes_nivel_tipo ON missoes(nivel_minimo, nivel_maximo, tipo);
CREATE INDEX IF NOT EXISTS idx_eventos_tipo_periodo ON eventos(tipo, data_inicio, data_fim);
CREATE INDEX IF NOT EXISTS idx_torneios_status_nivel ON torneios(status, nivel_minimo, nivel_maximo);
CREATE INDEX IF NOT EXISTS idx_leiloes_status_data_fim ON leiloes(status, data_fim);

-- Comentários sobre as otimizações
COMMENT ON INDEX idx_missoes_nivel_range IS 'Otimiza queries de missões por faixa de nível';
COMMENT ON INDEX idx_eventos_periodo IS 'Otimiza queries de eventos por período';
COMMENT ON INDEX idx_torneios_periodo_inscricoes IS 'Otimiza queries de torneios por período de inscrições';
COMMENT ON INDEX idx_leiloes_data_fim IS 'Otimiza queries de leilões ativos ordenados por término';
COMMENT ON INDEX idx_notificacoes_globais_created_at IS 'Otimiza queries de notificações mais recentes';

-- Analisar estatísticas para otimizador de queries
ANALYZE missoes;
ANALYZE eventos;
ANALYZE torneios;
ANALYZE leiloes;
ANALYZE notificacoes_globais;
ANALYZE notificacoes_lidas;