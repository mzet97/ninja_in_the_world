async function main() {
  const url = 'http://localhost:3000/api/v1/health';
  const res = await fetch(url, { headers: { 'x-request-id': 'verify-obs-test' } });
  const body = await res.json();
  console.log('verify:obs status', res.status, body);
}

main().catch((err) => {
  console.error('verify:obs error', err);
  process.exitCode = 1;
});