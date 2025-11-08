const request = require('supertest');
const { startServer } = require('./src/lib/observability/examples/express-integration.ts');

async function debugTest() {
  console.log('Starting debug test...');
  
  const app = startServer();
  
  const response = await request(app)
    .get('/api/users/123')
    .expect(200);
    
  console.log('Response body:', JSON.stringify(response.body, null, 2));
  console.log('Response headers:', response.headers);
  console.log('Has traceId in body:', 'traceId' in response.body);
  console.log('traceId value:', response.body.traceId);
}

debugTest().catch(console.error);