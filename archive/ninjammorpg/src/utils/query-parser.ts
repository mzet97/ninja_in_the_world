/**
 * Middleware reutilizável para parse de parâmetros de paginação, ordenação e filtros
 * Seguindo as convenções do user_rules.md (seções 5.1, API 3, 9, 15, 21, 27)
 */

import { NextRequest, NextResponse } from 'next/server';
import { QueryParams, PaginationParams, SortField, FilterCondition, QueryOptions, DEFAULT_QUERY_OPTIONS } from '@/types/query-params';
import { ProblemDetails } from '@/types/problem-details';

export interface ParsedQueryParams {
  pagination: PaginationParams;
  sort: SortField[];
  filters: FilterCondition[];
}

/**
 * Parse string de ordenação (ex: "-createdAt,name")
 * - prefixo "-" indica ordem decrescente
 * - ausência de prefixo indica ordem crescente
 */
function parseSort(sortString: string | null, allowedFields: string[] = []): SortField[] {
  if (!sortString) return [];

  const fields = sortString.split(',').map(s => s.trim()).filter(Boolean);
  const sortFields: SortField[] = [];

  for (const field of fields) {
    const direction: 'ASC' | 'DESC' = field.startsWith('-') ? 'DESC' : 'ASC';
    const fieldName = field.replace(/^-/, '');

    // Validar campo permitido
    if (allowedFields.length > 0 && !allowedFields.includes(fieldName)) {
      throw new Error(`Campo de ordenação não permitido: ${fieldName}`);
    }

    sortFields.push({ field: fieldName, direction });
  }

  return sortFields;
}

/**
 * Parse string de filtros (ex: "status:active,role:admin")
 * Suporta operadores: eq, ne, gt, gte, lt, lte, like, in, not_in
 */
function parseFilters(filterString: string | null, allowedFields: string[] = []): FilterCondition[] {
  if (!filterString) return [];

  const filters: FilterCondition[] = [];
  const filterPairs = filterString.split(',').map(s => s.trim()).filter(Boolean);

  for (const pair of filterPairs) {
    const [fieldWithOp, ...valueParts] = pair.split(':');
    const value = valueParts.join(':'); // Reunir valor caso tenha : no meio

    if (!fieldWithOp || !value) continue;

    // Detectar operador (padrão: eq)
    let field = fieldWithOp;
    let operator: FilterCondition['operator'] = 'eq';

    if (fieldWithOp.includes('__')) {
      const [fieldName, op] = fieldWithOp.split('__');
      field = fieldName;
      operator = op as FilterCondition['operator'];
    }

    // Validar campo permitido
    if (allowedFields.length > 0 && !allowedFields.includes(field)) {
      throw new Error(`Campo de filtro não permitido: ${field}`);
    }

    // Parse valor especial para operadores "in" e "not_in"
    let parsedValue = value;
    if ((operator === 'in' || operator === 'not_in') && value.includes('|')) {
      parsedValue = value.split('|');
    }

    filters.push({ field, operator, value: parsedValue });
  }

  return filters;
}

/**
 * Parse parâmetros de paginação
 */
function parsePagination(page: string | null, pageSize: string | null, options: QueryOptions): PaginationParams {
  const pageNum = Math.max(1, parseInt(page || '1', 10));
  const size = Math.min(
    options.maxPageSize || DEFAULT_QUERY_OPTIONS.maxPageSize,
    Math.max(1, parseInt(pageSize || String(options.defaultPageSize || DEFAULT_QUERY_OPTIONS.defaultPageSize), 10))
  );

  return {
    page: pageNum,
    pageSize: size,
    offset: (pageNum - 1) * size
  };
}

/**
 * Middleware para parse de query parameters com paginação, ordenação e filtros
 */
export function createQueryParser(options: QueryOptions = {}) {
  const mergedOptions = { ...DEFAULT_QUERY_OPTIONS, ...options };

  return function parseQueryParams(request: NextRequest): ParsedQueryParams | ProblemDetails {
    try {
      const searchParams = request.nextUrl.searchParams;

      // Parse paginação
      const pagination = parsePagination(
        searchParams.get('page'),
        searchParams.get('pageSize'),
        mergedOptions
      );

      // Parse ordenação
      const sort = parseSort(searchParams.get('sort'), mergedOptions.allowedSortFields);

      // Aplicar ordenação padrão se não houver ordenação especificada
      const finalSort = sort.length > 0 ? sort : (
        mergedOptions.defaultSort ? [{ field: mergedOptions.defaultSort, direction: 'DESC' as const }] : []
      );

      // Parse filtros
      const filters = parseFilters(searchParams.get('filter'), mergedOptions.allowedFilterFields);

      return {
        pagination,
        sort: finalSort,
        filters
      };
    } catch (error) {
      return {
        type: 'https://tools.ietf.org/html/rfc9457#section-4.2',
        title: 'Parâmetros de consulta inválidos',
        status: 400,
        detail: error instanceof Error ? error.message : 'Erro ao processar parâmetros de consulta',
        instance: request.url,
        traceId: crypto.randomUUID()
      };
    }
  };
}

/**
 * Helper para construir queries SQL com base nos parâmetros parseados
 */
export function buildSqlQuery(
  baseQuery: string,
  params: ParsedQueryParams,
  countQuery?: string
): { query: string; countQuery: string; params: any[] } {
  const conditions: string[] = [];
  const queryParams: any[] = [];
  let paramIndex = 1;

  // Adicionar condições de filtro
  for (const filter of params.filters) {
    const placeholder = `$${paramIndex++}`;
    
    switch (filter.operator) {
      case 'eq':
        conditions.push(`${filter.field} = ${placeholder}`);
        queryParams.push(filter.value);
        break;
      case 'ne':
        conditions.push(`${filter.field} != ${placeholder}`);
        queryParams.push(filter.value);
        break;
      case 'gt':
        conditions.push(`${filter.field} > ${placeholder}`);
        queryParams.push(filter.value);
        break;
      case 'gte':
        conditions.push(`${filter.field} >= ${placeholder}`);
        queryParams.push(filter.value);
        break;
      case 'lt':
        conditions.push(`${filter.field} < ${placeholder}`);
        queryParams.push(filter.value);
        break;
      case 'lte':
        conditions.push(`${filter.field} <= ${placeholder}`);
        queryParams.push(filter.value);
        break;
      case 'like':
        conditions.push(`${filter.field} ILIKE ${placeholder}`);
        queryParams.push(`%${filter.value}%`);
        break;
      case 'in':
        if (Array.isArray(filter.value)) {
          const placeholders = filter.value.map(() => `$${paramIndex++}`).join(',');
          conditions.push(`${filter.field} IN (${placeholders})`);
          queryParams.push(...filter.value);
        } else {
          conditions.push(`${filter.field} = ${placeholder}`);
          queryParams.push(filter.value);
        }
        break;
      case 'not_in':
        if (Array.isArray(filter.value)) {
          const placeholders = filter.value.map(() => `$${paramIndex++}`).join(',');
          conditions.push(`${filter.field} NOT IN (${placeholders})`);
          queryParams.push(...filter.value);
        } else {
          conditions.push(`${filter.field} != ${placeholder}`);
          queryParams.push(filter.value);
        }
        break;
    }
  }

  // Construir WHERE clause
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // Construir ORDER BY clause
  const orderByClause = params.sort.length > 0 
    ? `ORDER BY ${params.sort.map(s => `${s.field} ${s.direction}`).join(', ')}`
    : '';

  // Construir LIMIT e OFFSET
  const limitOffsetClause = `LIMIT ${params.pagination.pageSize} OFFSET ${params.pagination.offset}`;

  // Construir queries finais
  const finalQuery = `${baseQuery} ${whereClause} ${orderByClause} ${limitOffsetClause}`.trim();
  const finalCountQuery = countQuery 
    ? `${countQuery} ${whereClause}`.trim()
    : `SELECT COUNT(*) as total FROM (${baseQuery} ${whereClause}) as count_query`.trim();

  return {
    query: finalQuery,
    countQuery: finalCountQuery,
    params: queryParams
  };
}

/**
 * Helper para criar resposta paginada com headers apropriados
 */
export function createPaginatedResponse<T>(
  items: T[],
  pagination: PaginationParams,
  total: number
): NextResponse<PaginatedResponse<T>> {
  const totalPages = Math.ceil(total / pagination.pageSize);
  
  const response = NextResponse.json({
    items,
    pagination: {
      page: pagination.page,
      pageSize: pagination.pageSize,
      total,
      totalPages,
      hasNext: pagination.page < totalPages,
      hasPrevious: pagination.page > 1
    }
  });

  // Adicionar header X-Total-Count conforme user_rules.md
  response.headers.set('X-Total-Count', String(total));

  return response;
}