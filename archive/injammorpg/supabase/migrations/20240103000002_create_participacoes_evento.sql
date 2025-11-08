-- Tabela: participacoes_evento
-- Descrição: Registra participações de usuários em eventos globais

CREATE TABLE IF NOT EXISTS public.participacoes_evento (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    usuario_id UUID NOT NULL,
    evento_id UUID NOT NULL,
    data_participacao TIMESTAMP DEFAULT now(),
    status VARCHAR(50) DEFAULT 'participando',
    pontos_ganhos INTEGER DEFAULT 0,
    recompensas_recebidas JSONB DEFAULT '{}',
    metadados JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_participacoes_evento_usuario_id ON public.participacoes_evento(usuario_id);
CREATE INDEX IF NOT EXISTS idx_participacoes_evento_evento_id ON public.participacoes_evento(evento_id);
CREATE INDEX IF NOT EXISTS idx_participacoes_evento_status ON public.participacoes_evento(status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_participacoes_evento_unico ON public.participacoes_evento(usuario_id, evento_id);

-- Chaves estrangeiras (referências às tabelas que devem existir)
ALTER TABLE public.participacoes_evento 
    ADD CONSTRAINT fk_participacoes_evento_usuario 
    FOREIGN KEY (usuario_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Verificar se a tabela eventos_globais existe antes de criar a FK
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_schema = 'public' 
               AND table_name = 'eventos_globais') THEN
        ALTER TABLE public.participacoes_evento 
            ADD CONSTRAINT fk_participacoes_evento_evento 
            FOREIGN KEY (evento_id) REFERENCES public.eventos_globais(id) ON DELETE CASCADE;
    END IF;
END $$;

-- RLS (Row Level Security) - Habilitar
ALTER TABLE public.participacoes_evento ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Usuários podem ver suas próprias participações" ON public.participacoes_evento
    FOR SELECT USING (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem criar suas próprias participações" ON public.participacoes_evento
    FOR INSERT WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuários podem atualizar suas próprias participações" ON public.participacoes_evento
    FOR UPDATE USING (auth.uid() = usuario_id);

-- Política para leitura pública de participações (sem dados sensíveis)
CREATE POLICY "Participações públicas visíveis" ON public.participacoes_evento
    FOR SELECT USING (true);

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.atualizar_updated_at_participacoes_evento()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para updated_at
CREATE TRIGGER trigger_atualizar_updated_at_participacoes_evento
    BEFORE UPDATE ON public.participacoes_evento
    FOR EACH ROW
    EXECUTE FUNCTION public.atualizar_updated_at_participacoes_evento();

-- Grant permissions
GRANT SELECT ON public.participacoes_evento TO anon, authenticated;
GRANT INSERT, UPDATE ON public.participacoes_evento TO authenticated;