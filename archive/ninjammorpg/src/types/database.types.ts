export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      usuarios: {
        Row: {
          id: string
          email: string
          nome: string
          criado_em: string
          atualizado_em: string
          ultimo_login: string | null
          status: Database['public']['Enums']['status_usuario']
        }
        Insert: {
          id: string
          email: string
          nome: string
          criado_em?: string
          atualizado_em?: string
          ultimo_login?: string | null
          status?: Database['public']['Enums']['status_usuario']
        }
        Update: {
          id?: string
          email?: string
          nome?: string
          criado_em?: string
          atualizado_em?: string
          ultimo_login?: string | null
          status?: Database['public']['Enums']['status_usuario']
        }
        Relationships: [
          {
            foreignKeyName: 'usuarios_id_fkey'
            columns: ['id']
            isOneToOne: true
            referencedRelation: 'users'
            referencedColumns: ['id']
          }
        ]
      }
      dominios: {
        Row: {
          id: string
          nome: string
          tipo: Database['public']['Enums']['tipo_dominio']
          lider_id: string | null
          bonus_atributos: Json
          populacao: number
          influencia_global: number
          recursos: number
          criado_em: string
        }
        Insert: {
          id?: string
          nome: string
          tipo: Database['public']['Enums']['tipo_dominio']
          lider_id?: string | null
          bonus_atributos?: Json
          populacao?: number
          influencia_global?: number
          recursos?: number
          criado_em?: string
        }
        Update: {
          id?: string
          nome?: string
          tipo?: Database['public']['Enums']['tipo_dominio']
          lider_id?: string | null
          bonus_atributos?: Json
          populacao?: number
          influencia_global?: number
          recursos?: number
          criado_em?: string
        }
        Relationships: [
          {
            foreignKeyName: 'dominios_lider_id_fkey'
            columns: ['lider_id']
            isOneToOne: false
            referencedRelation: 'usuarios'
            referencedColumns: ['id']
          }
        ]
      }
      personagens: {
        Row: {
          id: string
          usuario_id: string
          nome: string
          nivel: number
          experiencia: number
          dominio_id: string
          titulo: string | null
          atributos: Json
          tecnicas: string[]
          talentos: string[]
          transformacoes_ativas: string[]
          criado_em: string
          atualizado_em: string
        }
        Insert: {
          id?: string
          usuario_id: string
          nome: string
          nivel?: number
          experiencia?: number
          dominio_id: string
          titulo?: string | null
          atributos?: Json
          tecnicas?: string[]
          talentos?: string[]
          transformacoes_ativas?: string[]
          criado_em?: string
          atualizado_em?: string
        }
        Update: {
          id?: string
          usuario_id?: string
          nome?: string
          nivel?: number
          experiencia?: number
          dominio_id?: string
          titulo?: string | null
          atributos?: Json
          tecnicas?: string[]
          talentos?: string[]
          transformacoes_ativas?: string[]
          criado_em?: string
          atualizado_em?: string
        }
        Relationships: [
          {
            foreignKeyName: 'personagens_dominio_id_fkey'
            columns: ['dominio_id']
            isOneToOne: false
            referencedRelation: 'dominios'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'personagens_usuario_id_fkey'
            columns: ['usuario_id']
            isOneToOne: false
            referencedRelation: 'usuarios'
            referencedColumns: ['id']
          }
        ]
      }
      relacoes_diplomaticas: {
        Row: {
          id: string
          dominio_origem_id: string
          dominio_destino_id: string
          tipo: Database['public']['Enums']['tipo_relacao_diplomatica']
          nivel: number
          iniciado_em: string
          expira_em: string | null
          modificado_por: string | null
        }
        Insert: {
          id?: string
          dominio_origem_id: string
          dominio_destino_id: string
          tipo: Database['public']['Enums']['tipo_relacao_diplomatica']
          nivel?: number
          iniciado_em?: string
          expira_em?: string | null
          modificado_por?: string | null
        }
        Update: {
          id?: string
          dominio_origem_id?: string
          dominio_destino_id?: string
          tipo?: Database['public']['Enums']['tipo_relacao_diplomatica']
          nivel?: number
          iniciado_em?: string
          expira_em?: string | null
          modificado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'relacoes_diplomaticas_dominio_destino_id_fkey'
            columns: ['dominio_destino_id']
            isOneToOne: false
            referencedRelation: 'dominios'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'relacoes_diplomaticas_dominio_origem_id_fkey'
            columns: ['dominio_origem_id']
            isOneToOne: false
            referencedRelation: 'dominios'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'relacoes_diplomaticas_modificado_por_fkey'
            columns: ['modificado_por']
            isOneToOne: false
            referencedRelation: 'usuarios'
            referencedColumns: ['id']
          }
        ]
      }
      guerras: {
        Row: {
          id: string
          tipo: Database['public']['Enums']['tipo_guerra']
          fase: Database['public']['Enums']['fase_guerra']
          dominio_atacante_id: string
          dominio_defensor_id: string
          declarada_em: string
          encerrada_em: string | null
          vencedor_id: string | null
          recursos_gastos: Json
        }
        Insert: {
          id?: string
          tipo: Database['public']['Enums']['tipo_guerra']
          fase: Database['public']['Enums']['fase_guerra']
          dominio_atacante_id: string
          dominio_defensor_id: string
          declarada_em?: string
          encerrada_em?: string | null
          vencedor_id?: string | null
          recursos_gastos?: Json
        }
        Update: {
          id?: string
          tipo?: Database['public']['Enums']['tipo_guerra']
          fase?: Database['public']['Enums']['fase_guerra']
          dominio_atacante_id?: string
          dominio_defensor_id?: string
          declarada_em?: string
          encerrada_em?: string | null
          vencedor_id?: string | null
          recursos_gastos?: Json
        }
        Relationships: [
          {
            foreignKeyName: 'guerras_dominio_atacante_id_fkey'
            columns: ['dominio_atacante_id']
            isOneToOne: false
            referencedRelation: 'dominios'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'guerras_dominio_defensor_id_fkey'
            columns: ['dominio_defensor_id']
            isOneToOne: false
            referencedRelation: 'dominios'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'guerras_vencedor_id_fkey'
            columns: ['vencedor_id']
            isOneToOne: false
            referencedRelation: 'dominios'
            referencedColumns: ['id']
          }
        ]
      }
      combates: {
        Row: {
          id: string
          tipo: Database['public']['Enums']['tipo_combate']
          participantes: string[]
          vencedor_id: string | null
          localizacao: string | null
          duracao_segundos: number
          dados_combate: Json
          criado_em: string
        }
        Insert: {
          id?: string
          tipo: Database['public']['Enums']['tipo_combate']
          participantes: string[]
          vencedor_id?: string | null
          localizacao?: string | null
          duracao_segundos?: number
          dados_combate: Json
          criado_em?: string
        }
        Update: {
          id?: string
          tipo?: Database['public']['Enums']['tipo_combate']
          participantes?: string[]
          vencedor_id?: string | null
          localizacao?: string | null
          duracao_segundos?: number
          dados_combate?: Json
          criado_em?: string
        }
        Relationships: [
          {
            foreignKeyName: 'combates_vencedor_id_fkey'
            columns: ['vencedor_id']
            isOneToOne: false
            referencedRelation: 'personagens'
            referencedColumns: ['id']
          }
        ]
      }
      missoes: {
        Row: {
          id: string
          titulo: string
          descricao: string
          tipo: Database['public']['Enums']['tipo_missao']
          dificuldade: Database['public']['Enums']['dificuldade_missao']
          requisitos_nivel: number
          requisitos_dominio: string[] | null
          recompensas: Json
          ramificacoes: Json | null
          criado_em: string
        }
        Insert: {
          id?: string
          titulo: string
          descricao: string
          tipo: Database['public']['Enums']['tipo_missao']
          dificuldade: Database['public']['Enums']['dificuldade_missao']
          requisitos_nivel?: number
          requisitos_dominio?: string[] | null
          recompensas: Json
          ramificacoes?: Json | null
          criado_em?: string
        }
        Update: {
          id?: string
          titulo?: string
          descricao?: string
          tipo?: Database['public']['Enums']['tipo_missao']
          dificuldade?: Database['public']['Enums']['dificuldade_missao']
          requisitos_nivel?: number
          requisitos_dominio?: string[] | null
          recompensas?: Json
          ramificacoes?: Json | null
          criado_em?: string
        }
        Relationships: []
      }
      torneios: {
        Row: {
          id: string
          nome: string
          formato: Database['public']['Enums']['tipo_torneio']
          status: string
          premiacao_total: number
          taxa_inscricao: number
          nivel_minimo: number
          nivel_maximo: number
          inicio_em: string
          fim_em: string | null
          chaves: Json
        }
        Insert: {
          id?: string
          nome: string
          formato: Database['public']['Enums']['tipo_torneio']
          status?: string
          premiacao_total?: number
          taxa_inscricao?: number
          nivel_minimo?: number
          nivel_maximo?: number
          inicio_em: string
          fim_em?: string | null
          chaves?: Json
        }
        Update: {
          id?: string
          nome?: string
          formato?: Database['public']['Enums']['tipo_torneio']
          status?: string
          premiacao_total?: number
          taxa_inscricao?: number
          nivel_minimo?: number
          nivel_maximo?: number
          inicio_em?: string
          fim_em?: string | null
          chaves?: Json
        }
        Relationships: []
      }
      eventos_globais: {
        Row: {
          id: string
          tipo: Database['public']['Enums']['tipo_evento_global']
          titulo: string
          descricao: string
          localizacao: string | null
          nivel_minimo: number
          nivel_maximo: number | null
          recompensas: Json
          duracao_minutos: number
          inicio_em: string
          participantes: string[]
          finalizado: boolean
        }
        Insert: {
          id?: string
          tipo: Database['public']['Enums']['tipo_evento_global']
          titulo: string
          descricao: string
          localizacao?: string | null
          nivel_minimo?: number
          nivel_maximo?: number | null
          recompensas: Json
          duracao_minutos: number
          inicio_em: string
          participantes?: string[]
          finalizado?: boolean
        }
        Update: {
          id?: string
          tipo?: Database['public']['Enums']['tipo_evento_global']
          titulo?: string
          descricao?: string
          localizacao?: string | null
          nivel_minimo?: number
          nivel_maximo?: number | null
          recompensas?: Json
          duracao_minutos?: number
          inicio_em?: string
          participantes?: string[]
          finalizado?: boolean
        }
        Relationships: []
      }
      espiritos_primordiais: {
        Row: {
          id: string
          nome: string
          nivel_poder: number
          atributos_base: Json
          localizacao: string
          aparece_em: string | null
          desaparece_em: string | null
          derrotado_por: string | null
        }
        Insert: {
          id?: string
          nome: string
          nivel_poder: number
          atributos_base: Json
          localizacao: string
          aparece_em?: string | null
          desaparece_em?: string | null
          derrotado_por?: string | null
        }
        Update: {
          id?: string
          nome?: string
          nivel_poder?: number
          atributos_base?: Json
          localizacao?: string
          aparece_em?: string | null
          desaparece_em?: string | null
          derrotado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'espiritos_primordiais_derrotado_por_fkey'
            columns: ['derrotado_por']
            isOneToOne: false
            referencedRelation: 'personagens'
            referencedColumns: ['id']
          }
        ]
      }
      transformacoes_ativas: {
        Row: {
          id: string
          personagem_id: string
          espirito_id: string
          fragmentos_coletados: number
          nivel_transformacao: number
          bonus_atributos: Json
          habilidades_desbloqueadas: string[]
          ativada_em: string
          expira_em: string | null
        }
        Insert: {
          id?: string
          personagem_id: string
          espirito_id: string
          fragmentos_coletados?: number
          nivel_transformacao?: number
          bonus_atributos?: Json
          habilidades_desbloqueadas?: string[]
          ativada_em?: string
          expira_em?: string | null
        }
        Update: {
          id?: string
          personagem_id?: string
          espirito_id?: string
          fragmentos_coletados?: number
          nivel_transformacao?: number
          bonus_atributos?: Json
          habilidades_desbloqueadas?: string[]
          ativada_em?: string
          expira_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'transformacoes_ativas_espirito_id_fkey'
            columns: ['espirito_id']
            isOneToOne: false
            referencedRelation: 'espiritos_primordiais'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'transformacoes_ativas_personagem_id_fkey'
            columns: ['personagem_id']
            isOneToOne: false
            referencedRelation: 'personagens'
            referencedColumns: ['id']
          }
        ]
      }
      carteiras_jogador: {
        Row: {
          id: string
          personagem_id: string
          koune: number
          ryou: number
          zeni: number
          taxa_conversao: Json
          ultima_atualizacao: string
        }
        Insert: {
          id?: string
          personagem_id: string
          koune?: number
          ryou?: number
          zeni?: number
          taxa_conversao?: Json
          ultima_atualizacao?: string
        }
        Update: {
          id?: string
          personagem_id?: string
          koune?: number
          ryou?: number
          zeni?: number
          taxa_conversao?: Json
          ultima_atualizacao?: string
        }
        Relationships: [
          {
            foreignKeyName: 'carteiras_jogador_personagem_id_fkey'
            columns: ['personagem_id']
            isOneToOne: false
            referencedRelation: 'personagens'
            referencedColumns: ['id']
          }
        ]
      }
      itens_mercado: {
        Row: {
          id: string
          vendedor_id: string
          item_id: string
          preco: number
          moeda: Database['public']['Enums']['tipo_moeda']
          quantidade: number
          tipo_anuncio: Database['public']['Enums']['tipo_anuncio']
          status: string
          criado_em: string
          expira_em: string
        }
        Insert: {
          id?: string
          vendedor_id: string
          item_id: string
          preco: number
          moeda: Database['public']['Enums']['tipo_moeda']
          quantidade?: number
          tipo_anuncio: Database['public']['Enums']['tipo_anuncio']
          status?: string
          criado_em?: string
          expira_em: string
        }
        Update: {
          id?: string
          vendedor_id?: string
          item_id?: string
          preco?: number
          moeda?: Database['public']['Enums']['tipo_moeda']
          quantidade?: number
          tipo_anuncio?: Database['public']['Enums']['tipo_anuncio']
          status?: string
          criado_em?: string
          expira_em?: string
        }
        Relationships: [
          {
            foreignKeyName: 'itens_mercado_vendedor_id_fkey'
            columns: ['vendedor_id']
            isOneToOne: false
            referencedRelation: 'personagens'
            referencedColumns: ['id']
          }
        ]
      }
      leiloes: {
        Row: {
          id: string
          item_mercado_id: string
          tipo_leilao: Database['public']['Enums']['tipo_leilao']
          lance_minimo: number
          lance_atual: number | null
          maior_licitante_id: string | null
          fim_em: string
        }
        Insert: {
          id?: string
          item_mercado_id: string
          tipo_leilao: Database['public']['Enums']['tipo_leilao']
          lance_minimo: number
          lance_atual?: number | null
          maior_licitante_id?: string | null
          fim_em: string
        }
        Update: {
          id?: string
          item_mercado_id?: string
          tipo_leilao?: Database['public']['Enums']['tipo_leilao']
          lance_minimo?: number
          lance_atual?: number | null
          maior_licitante_id?: string | null
          fim_em?: string
        }
        Relationships: [
          {
            foreignKeyName: 'leiloes_item_mercado_id_fkey'
            columns: ['item_mercado_id']
            isOneToOne: false
            referencedRelation: 'itens_mercado'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'leiloes_maior_licitante_id_fkey'
            columns: ['maior_licitante_id']
            isOneToOne: false
            referencedRelation: 'personagens'
            referencedColumns: ['id']
          }
        ]
      }
      notificacoes: {
        Row: {
          id: string
          tipo: string
          titulo: string
          mensagem: string
          destinatario_id: string | null
          dominio_id: string | null
          prioridade: string
          lida: boolean
          criado_em: string
          dados_adicionais: Json
        }
        Insert: {
          id?: string
          tipo: string
          titulo: string
          mensagem: string
          destinatario_id?: string | null
          dominio_id?: string | null
          prioridade?: string
          lida?: boolean
          criado_em?: string
          dados_adicionais?: Json
        }
        Update: {
          id?: string
          tipo?: string
          titulo?: string
          mensagem?: string
          destinatario_id?: string | null
          dominio_id?: string | null
          prioridade?: string
          lida?: boolean
          criado_em?: string
          dados_adicionais?: Json
        }
        Relationships: [
          {
            foreignKeyName: 'notificacoes_destinatario_id_fkey'
            columns: ['destinatario_id']
            isOneToOne: false
            referencedRelation: 'personagens'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'notificacoes_dominio_id_fkey'
            columns: ['dominio_id']
            isOneToOne: false
            referencedRelation: 'dominios'
            referencedColumns: ['id']
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      status_usuario: 'ativo' | 'suspenso' | 'banido'
      tipo_dominio: 'principal' | 'secundario'
      tipo_relacao_diplomatica: 'alianca_estrategica' | 'pacto_nao_agressao' | 'hostilidade' | 'guerra_declarada'
      tipo_torneio: 'eliminacao_simples' | 'eliminacao_dupla' | 'round_robin' | 'liga_pontos'
      tipo_evento_global: 'cacada_renegado' | 'espirito_primordial' | 'guerra_mundial' | 'evento_temporario'
      tipo_combate: 'pvp' | 'pve' | 'torneio' | 'guerra'
      tipo_missao: 'principal' | 'secundaria' | 'diaria' | 'evento'
      dificuldade_missao: 'facil' | 'medio' | 'dificil' | 'lendario'
      tipo_moeda: 'koune' | 'ryou' | 'zeni'
      tipo_anuncio: 'venda_direta' | 'leilao' | 'ordem_compra'
      tipo_leilao: 'ingles' | 'holandes' | 'vickrey'
      fase_guerra: 'mobilizacao' | 'conflito_ativo' | 'negociacao_paz'
      tipo_guerra: 'total' | 'limitada' | 'prestigio'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}