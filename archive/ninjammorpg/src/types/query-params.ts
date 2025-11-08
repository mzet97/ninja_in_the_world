/**
 * Tipos para paginação, ordenação e filtros padronizados
 * Seguindo as convenções do user_rules.md
 */

export interface PaginationParams {
  page: number;
  pageSize: number;
  offset: number;
}

export interface SortField {
  field: string;
  direction: 'ASC' | 'DESC';
}

export interface FilterCondition {
  field: string;
  operator: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'in' | 'not_in';
  value: any;
}

export interface QueryParams {
  pagination: PaginationParams;
  sort: SortField[];
  filters: FilterCondition[];
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

export interface QueryOptions {
  defaultPageSize?: number;
  maxPageSize?: number;
  allowedSortFields?: string[];
  allowedFilterFields?: string[];
  defaultSort?: string;
}

// Valores padrão
export const DEFAULT_QUERY_OPTIONS: Required<QueryOptions> = {
  defaultPageSize: 50,
  maxPageSize: 200,
  allowedSortFields: [],
  allowedFilterFields: [],
  defaultSort: 'createdAt'
};