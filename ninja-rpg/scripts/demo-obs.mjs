async function main() {
  const urls = [
    'http://localhost:3000/',
    'http://localhost:3000/api/v1/health',
  ];

  for (const url of urls) {
    const start = Date.now();
    const res = await fetch(url, { headers: { 'x-request-id': 'demo-obs' } });
    const ms = Date.now() - start;
    console.log('demo:obs', { url, status: res.status, durationMs: ms });
  }
}

main().catch((err) => {
  console.error('demo:obs error', err);
  process.exitCode = 1;
});