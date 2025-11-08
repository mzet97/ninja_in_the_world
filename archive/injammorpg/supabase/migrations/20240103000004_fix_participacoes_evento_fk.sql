-- Correção da tabela participacoes_evento - adicionando FK para eventos_globais
-- Como a tabela eventos_globais agora existe, podemos adicionar a chave estrangeira

-- Primeiro, remover a constraint existente se houver
ALTER TABLE public.participacoes_evento 
DROP CONSTRAINT IF EXISTS fk_participacoes_evento_evento;

-- Adicionar a chave estrangeira correta
ALTER TABLE public.participacoes_evento 
ADD CONSTRAINT fk_participacoes_evento_evento 
FOREIGN KEY (evento_id) REFERENCES public.eventos_globais(id) ON DELETE CASCADE;

-- Atualizar a política RLS para usar a estrutura correta
DROP POLICY IF EXISTS "Participações públicas visíveis" ON public.participacoes_evento;

-- Criar política melhorada
CREATE POLICY "Participações visíveis por contexto" ON public.participacoes_evento
    FOR SELECT USING (
        auth.uid() = usuario_id 
        OR EXISTS (
            SELECT 1 FROM public.eventos_globais 
            WHERE id = evento_id 
            AND status = 'publico'
        )
    );