# OpenTelemetry Observability Implementation Guide
## Ninja RPG Project - Comprehensive Documentation

## 1. Architecture Overview

The OpenTelemetry observability system in the Ninja RPG project provides comprehensive monitoring, tracing, and error handling capabilities across all application layers. The architecture follows a modular design with clear separation of concerns.

### 1.1 System Architecture

```mermaid
graph TD
    A[Frontend - React/Next.js] --> B[API Layer]
    B --> C[Business Logic Layer]
    C --> D[Data Access Layer]
    C --> E[External Services]
    
    F[OpenTelemetry Collector] --> G[Jaeger Tracing]
    F --> H[Prometheus Metrics]
    F --> I[Grafana Dashboards]
    
    B --> J[Tracing Middleware]
    C --> K[Performance Metrics]
    D --> L[Database Instrumentation]
    E --> M[HTTP Instrumentation]
    
    J --> F
    K --> F
    L --> F
    M --> F
    
    N[Problem Details] --> O[Error Tracking]
    O --> F
```

### 1.2 Component Interaction Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant Middleware
    participant Business
    participant Database
    participant OTel
    
    User->>Frontend: Request
    Frontend->>API: HTTP Request
    API->>Middleware: Tracing Middleware
    Middleware->>OTel: Create Span
    Middleware->>Business: Process Request
    Business->>Database: Query
    Database->>OTel: DB Metrics
    Business->>Middleware: Response
    Middleware->>OTel: Complete Span
    Middleware->>Frontend: HTTP Response
    Frontend->>User: Display Result
```

## 2. Component Descriptions

### 2.1 Core Telemetry Module (`telemetry.ts`)

**Purpose**: Central OpenTelemetry configuration and initialization

**Key Features**:
- NodeSDK initialization with automatic instrumentation
- OTLP exporters for traces and metrics
- Resource configuration with service metadata
- Performance metrics collection
- Business-specific metrics (missions, tournaments, events)

**Configuration**:
```typescript
// Environment variables
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_EXPORTER_OTLP_HEADERS=api-key=your-key
NODE_ENV=development
```

### 2.2 Tracing Middleware (`middleware/tracing.ts`)

**Purpose**: HTTP request tracing with W3C Trace Context propagation

**Key Features**:
- Automatic span creation for HTTP requests
- Trace context extraction and propagation
- Request/response metadata capture
- Error recording and status tracking
- Request ID generation and header propagation

**Headers Managed**:
- `traceparent`: W3C trace context
- `X-Request-Id`: Unique request identifier
- `tracestate`: Additional trace state

### 2.3 Problem Details Middleware (`middleware/problem-details.ts`)

**Purpose**: Standardized error handling with RFC 9457 compliance

**Key Features**:
- Automatic error classification and HTTP status mapping
- Tracing context integration
- Standardized error response format
- Development vs production error detail handling
- Custom error classes for common scenarios

**Error Classes**:
- `ValidationError`: 400 Bad Request
- `UnauthorizedError`: 401 Unauthorized
- `ForbiddenError`: 403 Forbidden
- `NotFoundError`: 404 Not Found
- `ConflictError`: 409 Conflict
- `TooManyRequestsError`: 429 Too Many Requests

### 2.4 Performance Metrics (`metrics/performance-metrics.ts`)

**Purpose**: Application performance monitoring and system metrics

**Key Features**:
- HTTP request duration histograms
- Error rate tracking
- Active request counting
- Throughput measurement
- System metrics (CPU, memory, event loop lag)

### 2.5 HTTP Instrumentation (`instrumentation/http-instrumentation.ts`)

**Purpose**: Distributed tracing for HTTP client requests

**Key Features**:
- Automatic fetch API instrumentation
- Request/response body capture with size limits
- Header propagation for distributed tracing
- Error tracking and status recording
- Configurable data capture levels

### 2.6 Database Instrumentation (`instrumentation/database-instrumentation.ts`)

**Purpose**: SQL query tracing and performance monitoring

**Key Features**:
- Query execution time tracking
- SQL sanitization for security
- Sensitive parameter detection
- Connection pool metrics
- Query plan analysis integration

## 3. Setup and Configuration

### 3.1 Environment Setup

Create a `.env` file with the following observability configuration:

```bash
# OpenTelemetry Configuration
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_EXPORTER_OTLP_HEADERS=api-key=your-api-key
OTEL_SERVICE_NAME=ninja-rpg-mmorg
OTEL_SERVICE_VERSION=1.0.0
OTEL_RESOURCE_ATTRIBUTES=deployment.environment=production,service.namespace=ninja-rpg

# Application Configuration
NODE_ENV=production
LOG_LEVEL=info
ENABLE_METRICS=true
ENABLE_TRACING=true
METRICS_EXPORT_INTERVAL=60000
```

### 3.2 Docker Compose Setup

```yaml
version: '3.8'
services:
  # Application
  ninja-rpg:
    build: .
    environment:
      - OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318
    depends_on:
      - otel-collector
      - jaeger
      - prometheus

  # OpenTelemetry Collector
  otel-collector:
    image: otel/opentelemetry-collector:latest
    ports:
      - "4317:4317"   # OTLP gRPC
      - "4318:4318"   # OTLP HTTP
      - "8889:8889"   # Prometheus metrics
    volumes:
      - ./otel-collector-config.yaml:/etc/otel-collector-config.yaml
    command: ["--config=/etc/otel-collector-config.yaml"]

  # Jaeger Tracing
  jaeger:
    image: jaegertracing/all-in-one:latest
    ports:
      - "16686:16686" # Jaeger UI
      - "14268:14268" # Jaeger collector

  # Prometheus Metrics
  prometheus:
    image: prom/prometheus:latest
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml

  # Grafana Dashboards
  grafana:
    image: grafana/grafana:latest
    ports:
      - "3000:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin
```

### 3.3 OpenTelemetry Collector Configuration

Create `otel-collector-config.yaml`:

```yaml
receivers:
  otlp:
    protocols:
      grpc:
        endpoint: 0.0.0.0:4317
      http:
        endpoint: 0.0.0.0:4318

processors:
  batch:
    timeout: 1s
    send_batch_size: 1024
  
  memory_limiter:
    check_interval: 1s
    limit_mib: 512

exporters:
  jaeger:
    endpoint: jaeger:14250
    tls:
      insecure: true

  prometheus:
    endpoint: "0.0.0.0:8889"
    
  logging:
    loglevel: debug

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, batch]
      exporters: [jaeger, logging]
    
    metrics:
      receivers: [otlp]
      processors: [memory_limiter, batch]
      exporters: [prometheus, logging]
```

## 4. Usage Examples

### 4.1 Basic Application Setup

```typescript
import { initializeTelemetry, shutdownTelemetry } from './lib/observability/telemetry';
import { createTracingMiddleware } from './lib/observability/middleware/tracing';
import { createProblemDetailsMiddleware } from './lib/observability/middleware/problem-details';
import express from 'express';

const app = express();

// Initialize OpenTelemetry
initializeTelemetry();

// Add tracing middleware
app.use(createTracingMiddleware());

// Add problem details middleware
app.use(createProblemDetailsMiddleware());

// Your routes here
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy' });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  await shutdownTelemetry();
  process.exit(0);
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

### 4.2 Custom Span Creation

```typescript
import { createSpan, recordError } from './lib/observability/telemetry';

async function processMission(missionId: string, userId: string) {
  const span = createSpan('process-mission', {
    'mission.id': missionId,
    'user.id': userId,
    'mission.type': 'espionage'
  });

  try {
    // Mission processing logic
    const result = await executeMission(missionId, userId);
    
    span.setAttributes({
      'mission.status': 'completed',
      'mission.reward': result.reward
    });
    
    return result;
  } catch (error) {
    recordError(span, error);
    throw error;
  } finally {
    span.end();
  }
}
```

### 4.3 Business Metrics Collection

```typescript
import { performanceMetrics } from './lib/observability/telemetry';

// Increment mission counter
performanceMetrics.missionStartedCounter.add(1, {
  'mission.type': 'espionage',
  'user.level': 'genin'
});

// Record tournament participation
performanceMetrics.tournamentJoinedCounter.add(1, {
  'tournament.type': 'chunin',
  'participant.count': 16
});

// Measure request duration
const startTime = Date.now();
// ... process request
const duration = (Date.now() - startTime) / 1000;
performanceMetrics.requestDuration.record(duration, {
  'method': 'POST',
  'route': '/api/missions',
  'status': '200'
});
```

### 4.4 Database Query Tracing

```typescript
import { createSpan } from './lib/observability/telemetry';
import { instrumentDatabaseQuery } from './lib/observability/instrumentation/database-instrumentation';

async function getUserById(userId: string) {
  const query = 'SELECT * FROM users WHERE id = $1';
  const sanitizedQuery = instrumentDatabaseQuery(query, [userId]);
  
  const span = createSpan('db-query', {
    'db.system': 'postgresql',
    'db.operation': 'select',
    'db.sql.table': 'users',
    'db.statement': sanitizedQuery
  });

  try {
    const result = await db.query(query, [userId]);
    span.setAttributes({
      'db.rows_affected': result.rowCount,
      'db.execution_time': result.duration
    });
    return result.rows[0];
  } catch (error) {
    recordError(span, error);
    throw error;
  } finally {
    span.end();
  }
}
```

### 4.5 HTTP Client Instrumentation

```typescript
import { createInstrumentedFetch } from './lib/observability/instrumentation/http-instrumentation';

const instrumentedFetch = createInstrumentedFetch({
  serviceName: 'external-api',
  captureHeaders: true,
  maxBodySize: 1024
});

async function callExternalAPI(endpoint: string, data: any) {
  const response = await instrumentedFetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': process.env.EXTERNAL_API_KEY
    },
    body: JSON.stringify(data)
  });
  
  if (!response.ok) {
    throw new Error(`External API error: ${response.status}`);
  }
  
  return response.json();
}
```

### 4.6 Error Handling with Problem Details

```typescript
import { ValidationError, NotFoundError } from './lib/observability/middleware/problem-details';

async function updateUserProfile(userId: string, updates: any) {
  // Validate input
  if (!updates.email || !updates.email.includes('@')) {
    throw new ValidationError('Invalid email format');
  }
  
  const user = await getUserById(userId);
  if (!user) {
    throw new NotFoundError(`User ${userId} not found`);
  }
  
  // Update logic here
  await updateUser(userId, updates);
  
  return { success: true };
}
```

## 5. RPG Game Integration Guidelines

### 5.1 Mission System Integration

```typescript
import { createSpan, performanceMetrics } from './lib/observability/telemetry';

class MissionService {
  async startMission(missionId: string, userId: string, missionType: string) {
    const span = createSpan('mission-start', {
      'mission.id': missionId,
      'user.id': userId,
      'mission.type': missionType,
      'mission.difficulty': this.getMissionDifficulty(missionType)
    });

    try {
      // Record business metric
      performanceMetrics.missionStartedCounter.add(1, {
        'mission.type': missionType,
        'user.rank': await this.getUserRank(userId)
      });

      const mission = await this.createMission(missionId, userId, missionType);
      
      span.setAttributes({
        'mission.status': 'started',
        'mission.expires_at': mission.expiresAt,
        'mission.reward': mission.reward
      });

      return mission;
    } catch (error) {
      span.setAttributes({
        'mission.status': 'failed',
        'error.type': error.constructor.name
      });
      recordError(span, error);
      throw error;
    } finally {
      span.end();
    }
  }
}
```

### 5.2 Tournament System Integration

```typescript
import { createSpan, performanceMetrics } from './lib/observability/telemetry';

class TournamentService {
  async joinTournament(tournamentId: string, userId: string) {
    const span = createSpan('tournament-join', {
      'tournament.id': tournamentId,
      'user.id': userId
    });

    try {
      const tournament = await this.getTournament(tournamentId);
      
      // Validate tournament state
      if (tournament.status !== 'open') {
        throw new ConflictError('Tournament is not open for registration');
      }

      if (tournament.participants.length >= tournament.maxParticipants) {
        throw new ConflictError('Tournament is full');
      }

      await this.addParticipant(tournamentId, userId);
      
      // Record business metric
      performanceMetrics.tournamentJoinedCounter.add(1, {
        'tournament.type': tournament.type,
        'tournament.level': tournament.level,
        'participant.count': tournament.participants.length + 1
      });

      span.setAttributes({
        'tournament.status': 'joined',
        'participant.count': tournament.participants.length + 1
      });

      return { success: true, position: tournament.participants.length + 1 };
    } catch (error) {
      span.setAttributes({
        'tournament.status': 'join_failed',
        'error.type': error.constructor.name
      });
      recordError(span, error);
      throw error;
    } finally {
      span.end();
    }
  }
}
```

### 5.3 Espionage System Integration

```typescript
import { createSpan } from './lib/observability/telemetry';

class EspionageService {
  async conductEspionage(missionId: string, targetId: string, spyId: string) {
    const span = createSpan('espionage-conduct', {
      'mission.id': missionId,
      'target.id': targetId,
      'spy.id': spyId,
      'espionage.type': 'infiltration'
    });

    try {
      // Validate spy capabilities
      const spy = await this.getSpy(spyId);
      if (spy.status !== 'active') {
        throw new ConflictError('Spy is not active');
      }

      // Calculate success probability
      const successRate = this.calculateSuccessRate(spy, targetId);
      span.setAttributes({
        'espionage.success_rate': successRate,
        'spy.skill_level': spy.skillLevel,
        'spy.experience': spy.experience
      });

      const success = Math.random() < successRate;
      
      if (success) {
        const intelligence = await this.gatherIntelligence(targetId);
        
        span.setAttributes({
          'espionage.result': 'success',
          'intelligence.value': intelligence.value,
          'intelligence.type': intelligence.type
        });

        return { success: true, intelligence };
      } else {
        span.setAttributes({
          'espionage.result': 'failed',
          'spy.exposure_risk': 0.7
        });

        // Handle failed espionage
        await this.handleFailedEspionage(spyId, targetId);
        
        return { success: false, exposureRisk: 0.7 };
      }
    } catch (error) {
      span.setAttributes({
        'espionage.result': 'error',
        'error.type': error.constructor.name
      });
      recordError(span, error);
      throw error;
    } finally {
      span.end();
    }
  }
}
```

### 5.4 Transformation System Integration

```typescript
import { createSpan, performanceMetrics } from './lib/observability/telemetry';

class TransformationService {
  async activateTransformation(userId: string, transformationType: string) {
    const span = createSpan('transformation-activate', {
      'user.id': userId,
      'transformation.type': transformationType
    });

    try {
      const user = await this.getUser(userId);
      
      // Validate transformation requirements
      if (!this.canActivateTransformation(user, transformationType)) {
        throw new ForbiddenError('Transformation requirements not met');
      }

      const transformation = await this.createTransformation(userId, transformationType);
      
      // Record business metric
      performanceMetrics.transformationActivatedCounter.add(1, {
        'transformation.type': transformationType,
        'user.level': user.level,
        'transformation.duration': transformation.duration
      });

      span.setAttributes({
        'transformation.status': 'activated',
        'transformation.duration': transformation.duration,
        'transformation.power_boost': transformation.powerBoost,
        'activation.time': transformation.activatedAt
      });

      return transformation;
    } catch (error) {
      span.setAttributes({
        'transformation.status': 'activation_failed',
        'error.type': error.constructor.name
      });
      recordError(span, error);
      throw error;
    } finally {
      span.end();
    }
  }
}
```

## 6. Monitoring and Alerting Setup

### 6.1 Prometheus Alert Rules

Create `alerts.yml`:

```yaml
groups:
  - name: ninja-rpg-alerts
    rules:
      - alert: HighErrorRate
        expr: rate(http_errors_total[5m]) > 0.1
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value }} errors per second"

      - alert: HighLatency
        expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 1
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High latency detected"
          description: "95th percentile latency is {{ $value }} seconds"

      - alert: HighMemoryUsage
        expr: process_resident_memory_bytes / 1024 / 1024 > 512
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High memory usage"
          description: "Memory usage is {{ $value }} MB"

      - alert: MissionFailureRate
        expr: rate(missions_failed_total[10m]) / rate(missions_started_total[10m]) > 0.5
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: "High mission failure rate"
          description: "Mission failure rate is {{ $value }}"
```

### 6.2 Grafana Dashboard Configuration

Create `grafana-dashboard.json`:

```json
{
  "dashboard": {
    "title": "Ninja RPG Observability",
    "panels": [
      {
        "title": "Request Rate",
        "type": "graph",
        "targets": [{
          "expr": "rate(http_requests_total[5m])",
          "legendFormat": "{{method}} {{status}}"
        }]
      },
      {
        "title": "Error Rate",
        "type": "graph",
        "targets": [{
          "expr": "rate(http_errors_total[5m])",
          "legendFormat": "{{error_type}}"
        }]
      },
      {
        "title": "Response Time",
        "type": "graph",
        "targets": [{
          "expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))",
          "legendFormat": "95th percentile"
        }]
      },
      {
        "title": "Mission Metrics",
        "type": "graph",
        "targets": [
          {
            "expr": "rate(missions_started_total[5m])",
            "legendFormat": "Missions Started"
          },
          {
            "expr": "rate(missions_completed_total[5m])",
            "legendFormat": "Missions Completed"
          }
        ]
      }
    ]
  }
}
```

### 6.3 Health Check Endpoint

```typescript
import { createSpan } from './lib/observability/telemetry';

app.get('/health', async (req, res) => {
  const span = createSpan('health-check');
  
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: await checkDatabase(),
        redis: await checkRedis(),
        external_api: await checkExternalAPI()
      }
    };
    
    const overallHealth = Object.values(health.services).every(s => s.status === 'healthy');
    
    span.setAttributes({
      'health.overall': overallHealth,
      'health.database': health.services.database.status,
      'health.redis': health.services.redis.status
    });
    
    res.status(overallHealth ? 200 : 503).json(health);
  } catch (error) {
    recordError(span, error);
    res.status(503).json({
      status: 'unhealthy',
      error: error.message
    });
  } finally {
    span.end();
  }
});
```

## 7. Best Practices

### 7.1 Span Naming Conventions

- Use descriptive, lowercase names with hyphens
- Format: `{action}-{resource}` or `{domain}-{operation}`
- Examples: `user-login`, `mission-start`, `payment-process`

### 7.2 Attribute Guidelines

- Use consistent naming conventions (lowercase with underscores)
- Include business-relevant identifiers
- Avoid sensitive data in attributes
- Use semantic conventions where applicable

### 7.3 Error Handling Best Practices

- Always use appropriate Problem Details error classes
- Include tracing context in error responses
- Log errors with sufficient context for debugging
- Use structured logging for better searchability

### 7.4 Performance Considerations

- Batch telemetry data when possible
- Use sampling for high-volume applications
- Configure appropriate export intervals
- Monitor telemetry system overhead

### 7.5 Security Guidelines

- Sanitize SQL queries before adding to spans
- Exclude sensitive headers from instrumentation
- Use environment-specific error detail levels
- Implement proper access controls for telemetry data

## 8. Troubleshooting

### 8.1 Common Issues

**Spans Not Appearing in Jaeger**:
- Check OpenTelemetry Collector connectivity
- Verify trace exporter configuration
- Ensure proper context propagation
- Validate W3C trace context headers

**Metrics Not Visible in Prometheus**:
- Verify metrics exporter endpoint
- Check metric naming conventions
- Ensure proper metric registration
- Validate Prometheus scrape configuration

**High Memory Usage**:
- Reduce batch sizes for telemetry export
- Implement sampling for high-volume traces
- Optimize attribute collection
- Check for memory leaks in custom instrumentation

### 8.2 Debugging Tools

Enable debug logging:
```typescript
import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api';

diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);
```

### 8.3 Performance Profiling

```typescript
import { performance } from 'perf_hooks';

async function profiledOperation() {
  const start = performance.now();
  
  try {
    // Your operation here
    const result = await expensiveOperation();
    
    const duration = performance.now() - start;
    console.log(`Operation completed in ${duration}ms`);
    
    return result;
  } catch (error) {
    const duration = performance.now() - start;
    console.error(`Operation failed after ${duration}ms`, error);
    throw error;
  }
}
```

### 8.4 Health Monitoring Script

```bash
#!/bin/bash
# health-check.sh

echo "Checking service health..."

# Check application health
curl -f http://localhost:3000/health > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo "✅ Application is healthy"
else
    echo "❌ Application health check failed"
fi

# Check Jaeger
curl -f http://localhost:16686 > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo "✅ Jaeger is accessible"
else
    echo "❌ Jaeger is not accessible"
fi

# Check Prometheus
curl -f http://localhost:9090 > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo "✅ Prometheus is accessible"
else
    echo "❌ Prometheus is not accessible"
fi

echo "Health check complete"
```

## 9. Migration Guide

### 9.1 From Legacy Logging

1. Identify existing log statements
2. Replace with structured logging using traced logger
3. Add appropriate spans for operations
4. Configure log correlation with traces

### 9.2 From Basic Metrics

1. Audit existing metrics collection
2. Map to OpenTelemetry semantic conventions
3. Implement proper metric labeling
4. Configure appropriate aggregation intervals

### 9.3 From Custom Tracing

1. Identify existing tracing implementation
2. Map to OpenTelemetry API
3. Ensure context propagation compatibility
4. Validate trace continuity across services

## 10. Conclusion

This OpenTelemetry implementation provides comprehensive observability for the Ninja RPG project, enabling:

- **Full-stack tracing** from frontend to database
- **Business metrics** for game-specific KPIs
- **Standardized error handling** with Problem Details
- **Performance monitoring** with actionable insights
- **Scalable architecture** for production deployment

The modular design allows for easy extension and customization while maintaining consistency across the application. Regular monitoring and alerting ensure proactive issue detection and resolution.

For additional support and updates, refer to the OpenTelemetry documentation and community resources.