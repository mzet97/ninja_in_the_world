import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request } from 'express';
import { 
  createProblemDetails, 
  createErrorResponse, 
  handleError, 
  errorHandlerMiddleware,
  addTracingToProblemDetails,
  CommonErrors 
} from '../problem-details';

describe('Problem Details (RFC 9457)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createProblemDetails', () => {
    it('should create basic problem details', () => {
      const problem = createProblemDetails(
        403,
        'You do not have enough credit.',
        'Your current balance is 30, but that costs 50.',
        'https://example.com/probs/out-of-credit',
        '/account/12345/msgs/abc'
      );

      expect(problem).toEqual({
        type: 'https://example.com/probs/out-of-credit',
        title: 'You do not have enough credit.',
        status: 403,
        detail: 'Your current balance is 30, but that costs 50.',
        instance: '/account/12345/msgs/abc'
      });
    });

    it('should include tracing information', () => {
      const problem = createProblemDetails(
        400,
        'Test Error',
        'Test error detail',
        'test-error'
      );

      const problemWithTracing = addTracingToProblemDetails(problem, 'test-trace-123', 'test-span-456');

      expect(problemWithTracing.traceId).toBe('test-trace-123');
      expect(problemWithTracing.spanId).toBe('test-span-456');
    });

    it('should handle validation errors with proper status', () => {
      const problem = createProblemDetails(400, 'Bad Request', 'Validation failed', undefined, '/api/users', { requestId: 'test-request-id' });

      expect(problem.status).toBe(400);
      expect(problem.title).toBe('Bad Request');
      expect(problem.type).toBe('https://tools.ietf.org/html/rfc9457#section-4.1');
      expect(problem.instance).toBe('/api/users');
      expect(problem.requestId).toBe('test-request-id');
    });

    it('should handle business rule violations', () => {
      const problem = createProblemDetails(422, 'Unprocessable Entity', 'Business rule violation', undefined, '/api/orders', { requestId: 'test-request-id' });

      expect(problem.status).toBe(422);
      expect(problem.title).toBe('Unprocessable Entity');
      expect(problem.type).toBe('https://tools.ietf.org/html/rfc9457#section-4.1');
      expect(problem.instance).toBe('/api/orders');
    });

    it('should handle authentication errors', () => {
      const problem = createProblemDetails(401, 'Unauthorized', 'Authentication required', undefined, '/api/protected');

      expect(problem.status).toBe(401);
      expect(problem.title).toBe('Unauthorized');
      expect(problem.type).toBe('https://tools.ietf.org/html/rfc9457#section-4.1');
      expect(problem.instance).toBe('/api/protected');
    });
  });

  describe('createErrorResponse', () => {
    it('should create error response with proper status', () => {
      const response = createErrorResponse(
        404,
        'Resource not found',
        'The requested resource was not found',
        'not-found'
      );

      expect(response.status).toBe(404);
      expect(response.headers['Content-Type']).toBe('application/problem+json');
    });

    it('should include request ID in response headers', () => {
      const response = createErrorResponse(
        400,
        'Bad request',
        'Invalid input',
        'bad-request',
        '/test',
        {},
        { 'X-Request-Id': 'test-request-id' }
      );

      expect(response.headers['X-Request-Id']).toBe('test-request-id');
    });

    it('should include tracing headers', () => {
      const response = createErrorResponse(
        400,
        'Bad request',
        'Invalid input',
        'bad-request',
        '/test',
        { errors: { field: ['invalid'] } }
      );

      expect(response.headers['Content-Type']).toBe('application/problem+json');
      expect(response.headers['X-Request-Id']).toBe('no-request-id');
      expect(response.headers['X-Trace-Id']).toBe('no-trace-id');
      expect(response.headers['X-Span-Id']).toBe('no-span-id');
    });
  });

  describe('handleGlobalError', () => {
    it('should handle generic errors', () => {
      const error = new Error('Something went wrong');
      const request = { headers: { 'x-request-id': 'test-request-id' } } as Request;
      
      const response = handleError(error, 500, 'Internal Server Error', undefined, request);

      expect(response.status).toBe(500);
      expect(response.headers['Content-Type']).toBe('application/problem+json');
    });

    it('should handle errors with status codes', () => {
      const error = new Error('Not found') as any;
      error.status = 404;
      error.code = 'NOT_FOUND';
      
      const request = { headers: {} } as Request;
      const response = handleError(error, 404, 'Not Found', undefined, request);

      expect(response.status).toBe(404);
    });

    it('should handle validation errors', () => {
      const error = new Error('Validation failed') as any;
      error.status = 400;
      error.code = 'VALIDATION_ERROR';
      error.errors = [
        { field: 'username', message: 'Username is required' }
      ];
      
      const request = { headers: {} } as Request;
      const response = handleError(error, 400, 'Bad Request', 'Validation failed', request);

      expect(response.status).toBe(400);
      const body = response.body;
      expect(body.error).toBe('Error');
      expect(body.message).toBe('Validation failed');
    });

    it('should handle errors without request', () => {
      const error = new Error('Test error without request');
      
      const response = handleError(error, 500, 'Internal Server Error', undefined, undefined);

      expect(response.status).toBe(500);
      expect(response.headers['Content-Type']).toBe('application/problem+json');
    });
  });

  describe('CommonErrors', () => {
    it('should create common error types', () => {
      const badRequest = CommonErrors.BAD_REQUEST('Invalid input');
      expect(badRequest.status).toBe(400);
      expect(badRequest.title).toBe('Bad Request');
      expect(badRequest.detail).toBe('Invalid input');

      const notFound = CommonErrors.NOT_FOUND('User', '123');
      expect(notFound.status).toBe(404);
      expect(notFound.title).toBe('Not Found');
      expect(notFound.detail).toBe('User not found');
      expect(notFound.instance).toBe('123');

      const unauthorized = CommonErrors.UNAUTHORIZED('Token required');
      expect(unauthorized.status).toBe(401);
      expect(unauthorized.title).toBe('Unauthorized');
      expect(unauthorized.detail).toBe('Token required');
    });
  });

  describe('errorHandlerMiddleware', () => {
    it('should handle errors in middleware context', async () => {
      const error = new Error('Validation failed');
      const request = { headers: {} } as Request;
      const mockRes = {
        status: (code: number) => ({
          json: (data: any) => ({ status: code, body: JSON.stringify(data), headers: { 'Content-Type': 'application/problem+json' } })
        })
      } as any;
      
      const failingHandler = async () => {
        throw error;
      };
      
      const middleware = errorHandlerMiddleware(failingHandler);
      const response = await middleware(request, mockRes);

      expect(response.status).toBe(500);
      expect(response.headers['Content-Type']).toBe('application/problem+json');
    });

    it('should include tracing in error responses', async () => {
      const error = new Error('Test error');
      const request = { headers: {} } as Request;
      const mockRes = {
        status: (code: number) => ({
          json: (data: any) => ({ status: code, body: JSON.stringify(data), headers: {} })
        })
      } as any;
      
      const failingHandler = async () => {
        throw error;
      };
      
      const middleware = errorHandlerMiddleware(failingHandler);
      const response = await middleware(request, mockRes);
      const body = JSON.parse(response.body);

      expect(response.status).toBe(500);
      expect(body.title).toBe('Internal Server Error');
      expect(body.status).toBe(500);
    });
  });

  describe('Integration with Observability', () => {
    it('should integrate with tracing utilities', () => {
      const problem = createProblemDetails(500, 'Integration test error', 'Testing integration with tracing', 'integration-error');
      const problemWithTracing = addTracingToProblemDetails(problem, 'test-trace', 'test-span', 'test-request');

      expect(problemWithTracing.traceId).toBe('test-trace');
      expect(problemWithTracing.spanId).toBe('test-span');
      expect(problemWithTracing.requestId).toBe('test-request');
      expect(problemWithTracing.type).toBe('integration-error');
      expect(problemWithTracing.title).toBe('Integration test error');
      expect(problemWithTracing.status).toBe(500);
    });

    it('should create error responses with tracing', () => {
      const response = createErrorResponse(
        400,
        'Test error',
        'Test error detail',
        'test-error',
        '/test',
        { traceId: 'test-trace', spanId: 'test-span' },
        { 'X-Request-Id': 'test-request-id' }
      );

      expect(response.headers['X-Request-Id']).toBe('test-request-id');
      expect(response.status).toBe(400);
    });
  });
});