import assert from 'node:assert/strict';
import { setTimeout } from 'node:timers/promises';

const origin = process.argv[2] ?? 'http://127.0.0.1:3000';
for (let attempt = 0; ; attempt++) {
  try {
    const response = await fetch(origin + '/api/health', { signal: AbortSignal.timeout(2000) });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {status: 'ok'});
    break;
  } catch (error) {
    if (attempt === 29) throw error;
    await setTimeout(1000);
  }
}
for (const path of ['/', '/login', '/admin', '/admin/site', '/posts/guia', '/pages/guia']) {
  const response = await fetch(origin + path);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get('content-type') ?? '', /text\/html/);
  assert.match(await response.text(), /<blog-root\b/);
}
const api = await fetch(origin + '/api/nonexistent-cms-route');
assert.equal(api.status, 404);
assert.match(api.headers.get('content-type') ?? '', /application\/json/);
const missing = await fetch(origin + '/missing-asset.js');
assert.equal(missing.status, 404);
console.log('Health JSON, seis rotas Angular diretas e 404 de API/asset aprovados.');
