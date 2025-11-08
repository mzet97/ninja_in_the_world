# Plano de Ação — RPG de Navegador por Turnos (Next.js + Supabase)

> **Nota legal**: não posso ajudar a clonar conteúdo, marcas, artes ou mecânicas proprietárias de terceiros. O plano abaixo orienta a criação **de um jogo original**, apenas **inspirado** em RPGs de turno de navegador. Renomeie termos, crie seu próprio lore, arte e assets. Se desejar usar avatares/licenças oficiais, será necessário **acordo formal** com os detentores de direitos.

---

## 1) Objetivo e Escopo
**Objetivo**: lançar um RPG de navegador por turnos, com PvE, PvP assíncrono/síncrono, progressão de personagens, missões, itens e ranking, usando **Next.js** (frontend + server actions) e **Supabase** (Auth, Postgres, RLS, Realtime, Functions, Storage). 

**Escopo MVP (8–12 semanas)**
- Cadastro/login, recuperação de senha, perfil.
- Criação de 1 personagem por conta (nome, afinidade, aparência).
- PvE básico: mapa de regiões, 10 missões, 3 níveis de dificuldade.
- Sistema de combate em turnos (1×1) com 10 habilidades e 4 status (HP, Energia/CH, ATK, DEF).
- Inventário simples, moedas (soft e premium), loja com itens consumíveis/cosméticos.
- Ranking semanal e quadro de missões diárias.
- Painel admin (CRUD de habilidades/itens/missões) com RBAC.

**Pós-MVP**: clãs/guildas, PvP ranqueado, eventos sazonais, temporadas, crafting, leilão, modo cooperativo, mobile PWA.

---

## 2) Stack Técnica
- **Frontend/SSR**: Next.js (App Router), TypeScript, Tailwind, Radix UI, Zustand e/ou TanStack Query.
- **Backend**: Server Actions/Route Handlers do Next.js + **Supabase** (Postgres + RLS, Realtime, Edge Functions em Deno), Drizzle ORM (ou Prisma).
- **Auth**: Supabase Auth (email + provedor social opcional); MFA opcional.
- **Banco**: Postgres (JSONB para efeitos/config), Partições por período para logs/eventos.
- **Realtime**: Supabase Realtime (combate/salas/chat), canais por batalha.
- **Storage**: Supabase Storage (avatars, ícones, artes), CDN configurada.
- **CI/CD**: Vercel (Next) + Supabase CLI (migrations/seed). 
- **Observabilidade**: Logflare/ClickHouse + OpenTelemetry no Next, métricas básicas (RPS, TTFB, p95), Sentry para erros.

---

## 3) Arquitetura (visão rápida)
- **Next.js**: UI + server actions autoritativas (verificam regras e escrevem no DB).
- **Supabase**: Postgres com **RLS** rigoroso; **Edge Functions** para tarefas de confiança (matchmaking, encerramento de batalhas inativas, economia); **Realtime** para eventos de combate/chat.
- **Fluxo de combate**: cliente envia intenção → server action valida → grava turno → publica evento Realtime → clientes atualizam estado.

---

## 4) Requisitos Funcionais (RF)
1. **Conta & Perfil**
   - RF-01: Cadastro, login, logout, reset de senha, e-mail verificado.
   - RF-02: Perfil com nickname único, avatar, preferências de idioma.
2. **Personagem**
   - RF-03: Criação/edição de personagem (nome, afinidade elemental original, aparência base).
   - RF-04: Progressão de nível e atributos; pontos de talento/habilidades.
3. **Mapa & PvE**
   - RF-05: Regiões desbloqueáveis; lista de missões com pré-requisitos.
   - RF-06: Recompensas por missão (XP, moeda, item), limites diários e stamina.
4. **Combate por Turnos**
   - RF-07: Iniciar batalha (PvE) e (PvP casual) com fila/matchmaking simples.
   - RF-08: Barra de turnos, ordem baseada em atributo “Velocidade” e efeitos (stun, bleed, buff).
   - RF-09: 10 habilidades iniciais (custo, cooldown, alvo, efeitos acumuláveis limitados).
   - RF-10: Registro de turnos, replay textual e resumo pós-batalha.
5. **Inventário & Economia**
   - RF-11: Moeda “cobre” (soft) e “gema” (premium, opcional para cosméticos).
   - RF-12: Loja de itens consumíveis/cosméticos; histórico e recibo.
6. **Ranking & Tarefas**
   - RF-13: Ranking semanal (PvE/PvP) com reset e prêmios por faixa.
   - RF-14: Missões diárias e semanais (checklist) com XP/moeda.
7. **Social**
   - RF-15: Chat por região/partida moderado e silenciável.
   - RF-16: Lista de amigos e convites para duelos (pós-MVP).
8. **Admin/GM**
   - RF-17: CRUD de habilidades, itens, missões, balanceamento por versão.
   - RF-18: Moderação (mute/ban), logs de auditoria, rollback de itens.

---

## 5) Requisitos Não Funcionais (RNF)
- **RNF-01 Desempenho**: TTFB p95 < 400 ms (páginas SSR); ações de combate < 200 ms p95.
- **RNF-02 Escalabilidade**: 5k MAU no MVP; 200 sessões concorrentes de combate.
- **RNF-03 Segurança**: RLS em todas as tabelas por `auth.uid()`; políticas de inserção/atualização mínimas; rate limit em server actions/edge functions.
- **RNF-04 Confiabilidade**: Backups diários automáticos + testes de restauração quinzenais.
- **RNF-05 Observabilidade**: traços, logs estruturados, métricas p95/p99, alertas.
- **RNF-06 Acessibilidade**: WCAG AA (teclado, contraste, ARIA nos componentes).
- **RNF-07 LGPD**: consentimento, exportação/remoção de dados, retenção de logs com prazo.
- **RNF-08 Compatibilidade**: Desktop/mobile modernos; PWA com offline leve (assets/UI).

---

## 6) Modelo de Dados (alto nível)
**Núcleo**
- `users` (auth), `profiles` (nickname, avatar, idioma)
- `characters` (user_id, nome, afinidade, nível, xp)
- `character_stats` (hp, energia, atk, def, vel, crit, res)
- `skills` (id, nome, descrição, custo, cooldown, `config JSONB` com efeitos)
- `skill_effects` (tipo: dano, cura, buff, debuff; fórmulas parametrizadas)
- `items`, `item_effects`, `inventories`, `shops`, `purchases`
- `missions`, `mission_requirements`, `mission_rewards`, `mission_progress`
- `combats` (estado, modo, vencedor, timestamps)
- `combat_participants` (char_id, ordem)
- `combat_turns` (seq, skill_id, origem, alvo, resultado JSONB)
- `leaderboards`, `daily_tasks`, `task_progress`
- `guilds` (pós-MVP), `guild_members`
- `chat_messages` (canal, texto, mod_flags)
- `audit_logs` (tabela, operação, antes/depois, actor_id)

**Exemplo JSONB de `skills.config`**
```json
{
  "cost": {"energy": 20},
  "cooldown": 2,
  "target": "single_enemy",
  "effects": [
    {"type": "damage", "formula": "base=ATK*1.2; dmg=base*(1-DEF/300)"},
    {"type": "dot", "stat": "hp", "amount": 10, "duration": 2}
  ]
}
```

**RLS (exemplos)**
- `characters`: `USING (owner_id = auth.uid())` e `WITH CHECK (owner_id = auth.uid())`.
- `combat_turns`: `USING (exists(select 1 from combats c join combat_participants p on p.combat_id=c.id where c.id = combat_turns.combat_id and p.char_id in (select id from characters where owner_id = auth.uid())))`.

---

## 7) Regras de Negócio (amostras)
- Turno baseado em **Velocidade**; empate → alternância por `created_at` do participante.
- Crit calculado por `crit_chance` com teto de 60%; dano crítico = ×1.5.
- Efeitos empilháveis com **máximo** (ex.: bleed máx. 3 stacks).
- Cooldown decrementa ao finalizar **seu** turno; habilidades fora do GRD não resetam em fuga.
- Stamina limita tentativas PvE; recarga diária por fuso (America/Sao_Paulo).
- Loja premium: apenas cosméticos/slots; **sem pay-to-win** no MVP.

---

## 8) Fluxos Críticos
1. **Matchmaking PvP Casual**
   - Enfileirar → Edge Function escolhe oponente de ELO próximo → cria `combats` → notifica via Realtime.
2. **Execução de Turno**
   - Cliente envia ação → server action valida (energia, cooldown, alvo) → persiste `combat_turns` → aplica efeitos atômicos (transação) → publica evento Realtime → atualiza UI.
3. **Missão PvE**
   - Verifica pré-requisitos → instancia combate NPC → ao vencer, grava `mission_progress` + recompensa transacional.

---

## 9) Segurança & Anti-cheat
- **Server-authoritative**: nenhuma decisão crítica no cliente.
- **RLS em tudo** + **Policies de INSERT/UPDATE** restritas por `auth.uid()` e foreign keys.
- **Rate limit**: por IP e por usuário (turnos, chat, compras), chave HMAC em ações sensíveis.
- **Assinatura de payload** entre Next e Edge Functions.
- **Auditoria** de alterações de saldo/itens; reconciliar em caso de falha.
- **Validações determinísticas** do motor de combate; replays verificáveis.

---

## 10) Observabilidade & Operação
- **Métricas**: ações/min, latência p95 de turnos, falhas de transação, abandono de batalhas.
- **Logs**: estruturados (correlação por `combat_id`/`turn_seq`).
- **Alertas**: erro 5xx > 2% por 5m, fila PvP > 2 min média, p95 > 600 ms.
- **Backups & DR**: snapshots diários; playbook de restauração testado quinzenalmente.

---

## 11) Roadmap por Entregas
1. **Fundação (S1)**: projeto Next, Supabase provisionado, Auth, layout base, RLS mínima, migrations iniciais.
2. **Personagem (S2)**: criação/edição, stats, avatars, seed de habilidades/itens.
3. **Combate MVP (S3–S4)**: motor de turnos, 10 skills, PvE dummy, Realtime, replays, painel Admin v1.
4. **Conteúdo (S5)**: 10 missões, mapa/regiões, loot/recompensas, stamina.
5. **Economia (S6)**: loja, moedas, inventário, recibos e auditoria.
6. **Social & Ranking (S7)**: chat moderado, ranking semanal, tarefas diárias.
7. **Hardening (S8)**: testes de carga, balance, A11y, LGPD, observabilidade, preview fechado.
8. **Lançamento**: marketing, live-ops simples, backlog pós-MVP (guildas/PvP ranqueado).

**Critérios de saída do MVP**
- 95% dos cenários críticos cobertos por testes (unitários/integrados/e2e).
- p95 de ações de combate < 200 ms (prod com 200 sessões ativas).
- Sem CVEs altas no pipeline; auditoria de compras consistente.

---

## 12) Testes
- **Unitários**: motor de combate, fórmulas de dano/efeitos (property-based onde possível).
- **Integração**: server actions + DB (transações/rollbacks).
- **E2E**: Playwright (fluxo cadastro→batalha→recompensa), múltiplos navegadores.
- **Carga**: k6 (fila, turnos), metas p95/p99.

---

## 13) DevEx & CI/CD
- Pipelines: lint, typecheck, test, build, preview, migrate+seed (staging), deploy.
- Ambientes: `local` (Docker), `staging` (dados sintéticos), `prod`.
- Feature flags para balanceamento e conteúdo sazonal.

---

## 14) Próximos Passos (executáveis)
1. **Provisionar** Supabase + Vercel; configurar `.env` do Next com chaves do Supabase.
2. **Migrations**: criar tabelas núcleo (`profiles`, `characters`, `skills`, `combats` ...), seeds iniciais.
3. **RLS**: políticas mínimas de leitura/escrita por usuário.
4. **Motor de Combate**: módulo puro TS com simulação determinística + testes.
5. **Primeira Missão**: fluxo completo (entrar missão → combate → recompensa). 
6. **Painel Admin v1**: CRUD de skills/itens/missões com guarda RBAC.

---

## 15) Riscos & Mitigações
- **Balanceamento difícil** → telemetria + temporadas curtas de ajuste.
- **Escala de Realtime** → eventos compactos, debouncing de UI; canais por batalha.
- **Abuso/cheat** → server-authoritative, RLS, rate limit, auditoria e replays.
- **Custos** → cache em edge, imagens otimizadas, compressão; jobs noturnos de limpeza.

---

## 16) Monetização (ética, opcional no MVP)
- Cosméticos (skins, emotes, bordas), passes de temporada, trilhas de recompensas **sem poder**.
- Loja rotativa semanal; bundles temáticos; moeda premium comprada externamente (checkout compliant).

---

## 17) Internacionalização & A11y
- i18n pronto (pt-BR/en-US), datas no fuso **America/Sao_Paulo**; navegação por teclado e leitores de tela.

---

## 18) Conteúdo Temático (fantasia shinobi, 100% original e seguro)

### 18.1 Mapeamento de conceitos (equivalências conceituais)
| Conceito popular | Nosso termo original | Observações de design |
|---|---|---|
| Clãs | **Casas** | Passivos exclusivos, árvore de talentos temática, heráldica própria.|
| Genjutsu | **Artes de Ilusão** | Controle, medo, cegueira, confusão; resistências e rupturas.|
| Ninjutsu | **Artes de Fluxo** | Projeções elementais, barreiras, campos, deslocamento.|
| Taijutsu | **Artes do Corpo** | Golpes, grapples, contra-ataques, postura/estamina.|
| Shinjutsu | **Artes do Espírito** | Buffs espirituais, vínculos, manipulação de essência.|
| Oito Portões | **Oito Selos-Limite** | Buffs potentes com custos/lesões pós-combate.|
| Técnica de Invocação | **Pacto de Invocação** | Contratos com criaturas/entidades; custo e cooldown.|
| Kekkei Genkai | **Linhas de Sangue** | Afinidades raras (elementos combinados/traços únicos).|
| Bijuu | **Espíritos Primordiais** | Entidades seláveis; anfitriões ganham bônus e riscos.|
| Classificações Ninja | **Patentes Operacionais** | Escala hierárquica e gating de conteúdo.|

### 18.2 Requisitos Funcionais — extensões
- **RF-19 Casas (Clãs)**, **RF-20 Técnicas**, **RF-21 Oito Selos-Limite**, **RF-22 Pacto de Invocação**, **RF-23 Linhas de Sangue**, **RF-24 Espíritos Primordiais**, **RF-25 Patentes**, **RF-26 Mapas 2D (Vila + Mundo)**.

### 18.3 Modelo de Dados — adições (alto nível)
- `houses`, `house_talents`
- `techniques` (categoria: ilusao|fluxo|corpo|espirito, custo, cooldown, alvo, tags, versao, config_jsonb)
- `lineages`, `characters_lineages`
- `summons`, `character_summons`
- `limit_seals`, `character_limit_seals`
- `primordial_spirits`, `spirit_events`, `spirit_hosts`
- `ranks` (patentes), `villages`, `world_regions`, `world_paths`, `map_pois`

### 18.4 Regras de Negócio (expandidas)
- Controle com **diminishing returns**, estamina, vínculos espirituais com risco de feedback, lesões pós‑selos, IA simples para invocações, fraquezas elementais, modo Êxtase do anfitrião, gates de conteúdo por patente.

### 18.5 UX/Arte dos Mapas 2D
- Estilo top‑down/isométrico leve; layers, spritesheets, zoom, tooltips, teclado; performance com tiles e culling.

### 18.6 Roadmap adicional
- **S9 Conteúdo** (CRUD Casas/Técnicas/Linhas/Invocações), **S10 Mapas 2D** (editor), **S11 Eventos Globais** (Espíritos Primordiais).

### 18.7 Observações Legais
- Não usar nomes, biografias, ícones, clãs, criaturas, mapas ou textos de franquias existentes. Crie **terminologia e arte originais**.

---

## 18.8 Naturezas de Chakra (Afinidades Elementais)
> Mantemos nomes próprios e fórmulas originais para permanecer seguro juridicamente, mas o design preserva **afinidades, combinações e polaridades**.

**Afinidades básicas**
- **Embra** (foco térmico) — dano persistente por queimadura.
- **Tide** (hidro) — controle de campo, condução/canalização.
- **Gale** (vento) — iniciativa/velocidade, cortes e deslocamentos.
- **Stone** (geos) — defesa/barreiras, controle de terreno.
- **Spark** (elétrico) — atordoamentos curtos, sinergias de crítico.

**Polaridades**
- **Vácuo** (mental) — ilusões, ruptura de foco, drenagem de essência.
- **Vital** (espiritual) — vínculos, cura, bênçãos e maldições.

**Combinações raras** (via **Linhas de Sangue**)
- **Brasa-Tempestuosa** (Embra+Gale) — dano em área rápido com debuff de defesa.
- **Rocha-Magnética** (Stone+Spark) — puxões e desarme leve.
- **Névoa-Corrosiva** (Tide+Embra) — dano periódico + redução de visão.
- **Trovão-Marinho** (Tide+Spark) — condução em cadeia.
- **Lama-Viva** (Tide+Stone) — prisões temporárias, lentidão.

**RF adicionais**
- **RF-27 Afinidade Primária** ao criar personagem; chance pequena de Secundária por prova narrativa.
- **RF-28 Tabela de resistências/vulnerabilidades** aplicada às técnicas.
- **RF-29 Técnicas escalam** com atributo e afinidade; combinações desbloqueiam rotas avançadas.

---

## 18.9 Patentes Operacionais (Classificações Ninja)
Reinterpretação **original** da escala hierárquica:
1) **Aprendiz de Academia** — sem missões; prova interna.  
2) **Operador Noviço** — missões **D/C**; trios com Instrutor de Elite.  
3) **Operador Pleno** — missões **C/B**; pode lecionar módulos.  
4) **Especialista** — área técnica (investigação, suporte médico etc.); supervisão de exames.  
5) **Elite** — força principal; missões **B/A/S**.  
6) **Espectros da Sombra** — unidade encoberta da Regência.  
7) **Tríade Ancestral** — três mestres lendários.  
8) **Regente do Vilarejo** — liderança civil e militar.

**Outras denominações**: Desertor, Caçador (rastreio), Predadores de Prova, Cozinheiro de Campanha, Mensageiro, Operadora (termo inclusivo), Sanador, Oráculo.

**RF adicionais**:  
- **RF-30 Provas de Progressão** (teórico, sobrevivência, torneio) por temporada.  
- **RF-31 Gating de Conteúdo** por patente (contratos, perks, matchmaking).

---

## 18.10 Divisão de Missões (Ranks D–S)
- **D** — civis, baixo risco; treino de equipe.  
- **C** — escoltas e entregas oficiais.  
- **B** — risco médio; território contestado.  
- **A** — alto risco estratégico.  
- **S** — crítico/existencial; poucas por temporada.

Reclassificação dinâmica por telemetria e confirmação do jogador.  
**RF-32 Contratos parametrizados**; **RF-33 Reclassificação automática** quando risco exceder limiar.

---

## 18.11 Modelo de Dados — afinidades e patentes
- `elemental_affinities` (id, nome, tipo: basica|polaridade|combinada, descricao)  
- `character_affinities` (char_id, affinity_id, intensidade 0–100)  
- `affinity_matrix` (attacker_affinity_id, defender_affinity_id, multiplicador)  
- `ranks` (id, nome, ordem, requisitos_json, perks_json)  
- `promotion_exams` (id, temporada, fases_json, regras_json)  
- `exam_enrollments` (user_id, exam_id, status, pontuacao)  
- `mission_templates` (id, rank, bioma, risco, recompensa_min, recompensa_max)

Exemplo `affinity_matrix`:
```json
[
  {"atk": "Spark", "def": "Tide", "mult": 1.25},
  {"atk": "Tide",  "def": "Embra", "mult": 1.25},
  {"atk": "Gale",  "def": "Embra", "mult": 1.15},
  {"atk": "Stone", "def": "Spark", "mult": 1.20},
  {"atk": "Embra", "def": "Stone", "mult": 1.10}
]
```

**RLS**: leitura pública de `elemental_affinities` e `affinity_matrix`; escrita somente por **Admin**; tabelas de progresso vinculadas ao `auth.uid()`.

---

## 18.12 Balance & Motor de Combate (impacto das afinidades)
- Técnicas recebem **tags de afinidade** e **coeficientes**. Dano final:  
  `dano = base*(1 + escalarAfinidade)*(multMatriz) - mitigacao`
- **Ilusões** testam **Resistência Mental**; vantagens com afinidades **Vácuo**.
- **Espiritual** (Vital) fortalece vínculos; risco de **feedback** em área.
- **Combinações raras** habilitam **efeitos compostos** com cooldowns maiores.

---

## 18.13 Mapas 2D — detalhamento
- **Vila**: camadas (terreno, POIs, pessoas, clima), hotspots interativos com tooltips e atalhos.
- **Múndi**: grafos de regiões (`world_paths`), tempo de viagem, chance de encontro, eventos sazonais.
- **Editor interno**: CRUD de `map_pois` e `world_paths`, grid snapping, validações, versionamento.

---

## 18.14 Próximos passos (expansão temática)
1) Migrations para `elemental_affinities`, `affinity_matrix`, `ranks`, `promotion_exams`.  
2) Seed das afinidades e matriz inicial.  
3) Validação de técnicas por afinidade no **motor de combate TS**.  
4) Evento de Exame (inscrição, fases, logs).  
5) UI dos Mapas 2D com POIs obrigatórios (Academia, Arena, Forja, Mercado, Santuário, Quartel).

---

## 18.15 Avatares & Identidade (packs, UGC e compliance)
> **Importante**: usar likeness de personagens famosos exige **licença**. O sistema suporta três vias: **packs originais**, **UGC** (upload com moderação) e **packs licenciados** (com acordo formal).

**RF novos**:  
- **RF-34 Packs de Avatares**, **RF-35 UGC (Upload)**, **RF-36 Nome de Exibição**, **RF-37 Cosméticos**, **RF-38 Licenciamento**, **RF-39 Auditoria & Reversão**.

**RNF**: imagens WEBP/AVIF 512×512, scan antivírus, hash duplicado, moderação automática+humana, LGPD.

**Modelo**: `avatar_packs`, `avatars`, `user_avatars`, `ugc_avatars`, `profile_customizations`, `frames`, `banners` com RLS por usuário.

**Fluxos**: Onboarding (escolha avatar base + nickname), troca por galeria, upload UGC via Edge Function, fila de moderação, CRUD/Admin e feature flags de licenciamento.

**Armazenamento**:  
- `storage://avatars/packs/{pack_id}/{slug}.webp`  
- `storage://avatars/packs/{pack_id}/thumbs/{slug}.webp`  
- `storage://ugc/{user_id}/avatars/{uuid}.webp`

**Server Actions**: `setAvatar(avatarId)` e `updateNickname(nickname)` com verificações de posse e unicidade.


_Arquivo gerado em 2025-11-05 22:34:44_
