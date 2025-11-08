import express, { Request, Response, NextFunction } from 'express';
import { trace, context, SpanStatusCode } from '@opentelemetry/api';
import { tracedLogger } from '../logger';
import { 
  createProblemDetails, 
  addTracingToProblemDetails, 
  handleError, 
  errorHandlerMiddleware,
  CommonErrors 
} from '../problem-details';

/**
 * Express.js integration example with OpenTelemetry observability
 * This demonstrates how to use the observability utilities in a real Express application
 */

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to add tracing to requests
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log('DEBUG: Middleware called for', req.method, req.path);
  const tracer = trace.getTracer('express-app');
  
  // Start the span and keep it active throughout the request
  const span = tracer.startSpan(`HTTP ${req.method} ${req.path}`);
  console.log('DEBUG: Span created:', {
    spanExists: !!span,
    traceId: span?.spanContext().traceId,
  });
  
  // Add request metadata to span
  span.setAttributes({
    'http.method': req.method,
    'http.url': req.url,
    'http.target': req.path,
    'http.host': req.get('host'),
    'http.user_agent': req.get('user-agent'),
    'http.request_id': req.headers['x-request-id'] || generateRequestId(),
  });

  // Store span in request for later use
  (req as any).span = span;
  (req as any).traceId = span.spanContext().traceId;
  (req as any).spanId = span.spanContext().spanId;
  
  // Add trace headers to response
  res.setHeader('X-Trace-Id', span.spanContext().traceId);
  res.setHeader('X-Span-Id', span.spanContext().spanId);
  
  // End the span when the response is finished
  res.on('finish', () => {
    span.setStatus({ 
      code: res.statusCode >= 400 ? SpanStatusCode.ERROR : SpanStatusCode.OK 
    });
    span.end();
  });
  
  res.on('error', (error) => {
    span.recordException(error);
    span.setStatus({ code: SpanStatusCode.ERROR });
    span.end();
  });
  
  // Make span available in context for the request lifecycle
  context.with(trace.setSpan(context.active(), span), () => {
    next();
  });
});

app.use(express.json());

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  const span = trace.getSpan(context.active());
  
  tracedLogger.info('Health check requested', {
    traceId: span?.spanContext().traceId,
    spanId: span?.spanContext().spanId,
  });

  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    traceId: span?.spanContext().traceId,
  });
});

// Sample API endpoint - Get user by ID
app.get('/api/users/:id', async (req: Request, res: Response, next: NextFunction) => {
  const span = trace.getSpan(context.active());
  const userId = req.params.id;
  
  // Debug: log span information
  console.log('DEBUG: Active span in /api/users/:id:', {
    spanExists: !!span,
    spanContext: span?.spanContext(),
    traceId: span?.spanContext().traceId,
    storedSpan: (req as any).span?.spanContext(),
  });
  
  try {
    tracedLogger.info('Fetching user', {
      userId,
      traceId: span?.spanContext().traceId,
      spanId: span?.spanContext().spanId,
    });

    // Simulate database lookup
    const user = await simulateDatabaseLookup(userId, span);
    
    if (!user) {
      tracedLogger.warn('User not found', {
        userId,
        traceId: span?.spanContext().traceId,
      });
      
      const problem = CommonErrors.NOT_FOUND('User', userId);
      const problemWithTracing = addTracingToProblemDetails(
        problem,
        span?.spanContext().traceId,
        span?.spanContext().spanId,
        (req as any).requestId
      );
      
      return res.status(404).json(problemWithTracing);
    }

    tracedLogger.info('User found successfully', {
      userId,
      username: user.username,
      traceId: span?.spanContext().traceId,
    });

    res.json({
      data: user,
      traceId: span?.spanContext().traceId,
    });
  } catch (error) {
    tracedLogger.error('Error fetching user', error as Error, {
      userId,
      traceId: span?.spanContext().traceId,
    });
    next(error);
  }
});

// Sample API endpoint - Create user
app.post('/api/users', async (req: Request, res: Response, next: NextFunction) => {
  const span = trace.getSpan(context.active());
  
  try {
    tracedLogger.info('Creating user', {
      username: req.body.username,
      email: req.body.email,
      traceId: span?.spanContext().traceId,
      spanId: span?.spanContext().spanId,
    });

    // Validate input
    const validationErrors = validateUserInput(req.body);
    if (validationErrors.length > 0) {
      tracedLogger.warn('Validation failed', {
        errors: validationErrors,
        traceId: span?.spanContext().traceId,
      });
      
      const problem = CommonErrors.BAD_REQUEST('Validation failed', {
        validation: validationErrors.map(err => err.message)
      });
      
      const problemWithTracing = addTracingToProblemDetails(
        problem,
        span?.spanContext().traceId,
        span?.spanContext().spanId,
        (req as any).requestId
      );
      
      return res.status(400).json(problemWithTracing);
    }

    // Simulate user creation
    const newUser = await simulateUserCreation(req.body, span);
    
    tracedLogger.info('User created successfully', {
      userId: newUser.id,
      username: newUser.username,
      traceId: span?.spanContext().traceId,
    });

    res.status(201).json({
      data: newUser,
      traceId: span?.spanContext().traceId,
    });
  } catch (error) {
    tracedLogger.error('Error creating user', error as Error, {
      username: req.body.username,
      email: req.body.email,
      traceId: span?.spanContext().traceId,
    });
    next(error);
  }
});

// Sample endpoint that might fail
app.get('/api/risky-operation', async (req: Request, res: Response, next: NextFunction) => {
  const span = trace.getSpan(context.active());
  
  try {
    tracedLogger.info('Performing risky operation', {
      traceId: span?.spanContext().traceId,
    });

    // Simulate random failure
    if (Math.random() < 0.3) {
      throw new Error('Random operation failed');
    }

    res.json({
      message: 'Operation completed successfully',
      traceId: span?.spanContext().traceId,
    });
  } catch (error) {
    tracedLogger.error('Risky operation failed', error as Error, {
      traceId: span?.spanContext().traceId,
    });
    next(error);
  }
});

// Global error handler - must be last
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  const errorResponse = handleError(err, 500, 'Internal Server Error', undefined, req);
  res.status(errorResponse.status).json(errorResponse.body);
});

// Helper functions
function generateRequestId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

async function simulateDatabaseLookup(userId: string, span?: any): Promise<any> {
  // Simulate database operation with tracing
  const dbSpan = trace.getTracer('database').startSpan('db.user.lookup', {
    parent: span,
  });
  
  try {
    // Simulate delay
    await new Promise(resolve => setTimeout(resolve, 50));
    
    dbSpan.setAttributes({
      'db.system': 'postgresql',
      'db.operation': 'SELECT',
      'db.statement': 'SELECT * FROM users WHERE id = ?',
      'db.user.id': userId,
    });

    // Simulate user found or not found
    if (userId === '999') {
      return null; // User not found
    }

    return {
      id: userId,
      username: `user${userId}`,
      email: `user${userId}@example.com`,
      createdAt: new Date().toISOString(),
    };
  } finally {
    dbSpan.end();
  }
}

async function simulateUserCreation(userData: any, span?: any): Promise<any> {
  const dbSpan = trace.getTracer('database').startSpan('db.user.create', {
    parent: span,
  });
  
  try {
    // Simulate delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    dbSpan.setAttributes({
      'db.system': 'postgresql',
      'db.operation': 'INSERT',
      'db.statement': 'INSERT INTO users (username, email) VALUES (?, ?)',
      'db.user.username': userData.username,
      'db.user.email': userData.email,
    });

    return {
      id: Math.floor(Math.random() * 1000).toString(),
      username: userData.username,
      email: userData.email,
      createdAt: new Date().toISOString(),
    };
  } finally {
    dbSpan.end();
  }
}

function validateUserInput(data: any): Array<{ field: string; message: string }> {
  const errors: Array<{ field: string; message: string }> = [];

  if (!data.username || data.username.length < 3) {
    errors.push({ field: 'username', message: 'Username must be at least 3 characters long' });
  }

  if (!data.email || !data.email.includes('@')) {
    errors.push({ field: 'email', message: 'Email must be valid' });
  }

  return errors;
}

// Start server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Express server with OpenTelemetry observability running on port ${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`🔍 Try these endpoints:`);
    console.log(`   GET  http://localhost:${PORT}/api/users/123`);
    console.log(`   POST http://localhost:${PORT}/api/users`);
    console.log(`   GET  http://localhost:${PORT}/api/risky-operation`);
  });
}

export default app;