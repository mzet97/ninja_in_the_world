// Core User and Character Types
export interface Usuario {
  id: string;
  email: string;
  nome: string;
  criado_em: string;
  atualizado_em: string;
  ultimo_login?: string;
  status: 'ativo' | 'suspenso' | 'banido';
}

export interface Personagem {
  id: string;
  usuario_id: string;
  nome: string;
  nivel: number;
  experiencia: number;
  dominio_id: string;
  titulo?: string;
  atributos: AtributosPersonagem;
  tecnicas: string[];
  talentos: string[];
  transformacoes_ativas: string[];
  criado_em: string;
  atualizado_em: string;
}

export interface AtributosPersonagem {
  forca: number;
  agilidade: number;
  inteligencia: number;
  vitalidade: number;
  chakra: number;
  resistencia: number;
}

// Village/Dominio System
export interface Dominio {
  id: string;
  nome: string;
  tipo: 'principal' | 'secundario';
  lider_id?: string;
  bonus_atributos: Record<string, number>;
  populacao: number;
  influencia_global: number;
  recursos: number;
  criado_em: string;
}

// Diplomatic System
export interface RelacaoDiplomatica {
  id: string;
  dominio_origem_id: string;
  dominio_destino_id: string;
  tipo: 'alianca_estrategica' | 'pacto_nao_agressao' | 'hostilidade' | 'guerra_declarada';
  nivel: number; // -100 (inimizade) a +100 (alianca)
  iniciado_em: string;
  expira_em?: string;
  modificado_por?: string;
}

export interface Guerra {
  id: string;
  tipo: 'total' | 'limitada' | 'prestigio';
  fase: 'mobilizacao' | 'conflito_ativo' | 'negociacao_paz';
  dominio_atacante_id: string;
  dominio_defensor_id: string;
  declarada_em: string;
  encerrada_em?: string;
  vencedor_id?: string;
  recursos_gastos: Record<string, number>;
}

// Combat System
export interface Combate {
  id: string;
  tipo: 'pvp' | 'pve' | 'torneio' | 'guerra';
  participantes: string[];
  vencedor_id?: string;
  localizacao?: string;
  duracao_segundos: number;
  dados_combate: DadosCombate;
  criado_em: string;
}

export interface DadosCombate {
  rodadas: RodadaCombate[];
  dano_total: Record<string, number>;
  tecnicas_utilizadas: string[];
  itens_consumidos: string[];
}

export interface RodadaCombate {
  numero: number;
  acoes: AcaoCombate[];
}

export interface AcaoCombate {
  personagem_id: string;
  tipo: 'ataque' | 'defesa' | 'tecnica' | 'item';
  alvo_id?: string;
  dano?: number;
  efeitos: string[];
}

// Mission System
export interface Missao {
  id: string;
  titulo: string;
  descricao: string;
  tipo: 'principal' | 'secundaria' | 'diaria' | 'evento';
  dificuldade: 'facil' | 'medio' | 'dificil' | 'lendario';
  requisitos_nivel: number;
  requisitos_dominio?: string[];
  recompensas: RecompensaMissao;
  ramificacoes: RamificacaoMissao[];
  criado_em: string;
}

export interface RecompensaMissao {
  experiencia: number;
  moedas: number;
  itens?: string[];
  reputacao?: number;
}

export interface RamificacaoMissao {
  id: string;
  condicao: string;
  proxima_missao_id?: string;
  recompensas_extras?: RecompensaMissao;
}

// Tournament System
export interface Torneio {
  id: string;
  nome: string;
  formato: 'eliminacao_simples' | 'eliminacao_dupla' | 'round_robin' | 'liga_pontos';
  status: 'inscricao' | 'andamento' | 'finalizado';
  premiacao_total: number;
  taxa_inscricao: number;
  nivel_minimo: number;
  nivel_maximo: number;
  inicio_em: string;
  fim_em?: string;
  chaves: ChaveTorneio[];
}

export interface ChaveTorneio {
  id: string;
  torneio_id: string;
  rodada: number;
  participantes: string[];
  vencedor_id?: string;
  resultado?: string;
}

// Marketplace System
export interface ItemMercado {
  id: string;
  vendedor_id: string;
  item_id: string;
  preco: number;
  moeda: 'koune' | 'ryou' | 'zeni';
  quantidade: number;
  tipo_anuncio: 'venda_direta' | 'leilao' | 'ordem_compra';
  status: 'ativo' | 'vendido' | 'cancelado';
  criado_em: string;
  expira_em: string;
}

export interface Leilao extends ItemMercado {
  tipo_leilao: 'ingles' | 'holandes' | 'vickrey';
  lance_minimo: number;
  lance_atual?: number;
  maior_licitante_id?: string;
  fim_em: string;
}

// Global Events System
export interface EventoGlobal {
  id: string;
  tipo: 'cacada_renegado' | 'espirito_primordial' | 'guerra_mundial' | 'evento_temporario';
  titulo: string;
  descricao: string;
  localizacao?: string;
  nivel_minimo: number;
  nivel_maximo?: number;
  recompensas: RecompensaEvento;
  duracao_minutos: number;
  inicio_em: string;
  participantes: string[];
  finalizado: boolean;
}

export interface RecompensaEvento {
  experiencia: number;
  moedas: number;
  fragmentos_essencia?: number;
  itens_exclusivos?: string[];
}

// Spiritual Transformation System
export interface EspiritoPrimordial {
  id: string;
  nome: string;
  nivel_poder: number; // 1-10 (similar to "tails")
  atributos_base: Record<string, number>;
  localizacao: string;
  aparece_em?: string;
  desaparece_em?: string;
  derrotado_por?: string;
}

export interface TransformacaoAtiva {
  id: string;
  personagem_id: string;
  espirito_id: string;
  fragmentos_coletados: number; // 0-100
  nivel_transformacao: number; // 1-10
  bonus_atributos: Record<string, number>;
  habilidades_desbloqueadas: string[];
  ativada_em: string;
  expira_em?: string;
}

// Currency System
export interface CarteiraJogador {
  id: string;
  personagem_id: string;
  koune: number; // Premium currency
  ryou: number;   // Standard currency
  zeni: number;   // Basic currency
  taxa_conversao: Record<string, number>;
  ultima_atualizacao: string;
}

// Common Types
export interface PaginacaoResposta<T> {
  items: T[];
  total: number;
  pagina: number;
  tamanho_pagina: number;
  total_paginas: number;
}

export interface NotificacaoTempoReal {
  id: string;
  tipo: 'sistema' | 'combate' | 'diplomacia' | 'mercado' | 'evento';
  titulo: string;
  mensagem: string;
  destinatario_id?: string;
  dominio_id?: string;
  prioridade: 'baixa' | 'media' | 'alta' | 'urgente';
  lida: boolean;
  criado_em: string;
  dados_adicionais?: Record<string, any>;
}