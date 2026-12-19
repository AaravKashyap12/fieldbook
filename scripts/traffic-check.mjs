import assert from 'node:assert/strict';
import { generateKeyPairSync, verify } from 'node:crypto';
import { parseTraffic } from './lib/traffic.mjs';
import { queryTraffic } from './sync-traffic.mjs';

const now = new Date('2026-12-16T03:17:00Z');
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const input = {
  property: '123456789', now,
  credentials: JSON.stringify({
    type: 'service_account', client_email: 'test@example.invalid', token_uri: 'https://example.invalid',
    private_key: privateKey.export({ format: 'pem', type: 'pkcs8' })
  })
};
const good = {
  rowCount: 1, metricHeaders: [{ name: 'totalUsers' }],
  rows: [{ metricValues: [{ value: '1845' }] }]
};
const calls = [];
const traffic = await queryTraffic({ ...input, fetchImpl: async (url, request) => {
  calls.push(url);
  assert.equal(request.redirect, 'error');
  if (url === 'https://oauth2.googleapis.com/token') {
    const [header, payload, signature] = request.body.get('assertion').split('.');
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
    assert.equal(claims.scope, 'https://www.googleapis.com/auth/analytics.readonly');
    assert.equal(claims.aud, url);
    assert.ok(verify('RSA-SHA256', Buffer.from(`${header}.${payload}`), publicKey, Buffer.from(signature, 'base64url')));
    return Response.json({ access_token: 'fixture-token' });
  }
  assert.equal(request.headers.Authorization, 'Bearer fixture-token');
  const body = JSON.parse(request.body);
  assert.deepEqual(body.dateRanges, [{ startDate: '2026-12-08', endDate: '2026-12-14' }]);
  assert.deepEqual(body.metrics, [{ name: 'totalUsers' }]);
  assert.equal(body.dimensions, undefined, 'No per-day rows to sum');
  assert.deepEqual(body.dimensionFilter.filter, {
    fieldName: 'hostName', stringFilter: { matchType: 'EXACT', value: 'fieldbook.tech' }
  });
  return Response.json(good);
} });
assert.deepEqual(calls, ['https://oauth2.googleapis.com/token', 'https://analyticsdata.googleapis.com/v1beta/properties/123456789:runReport']);
assert.deepEqual(traffic, { visitors: 1845, from: '2026-12-08', through: '2026-12-14' });
for (const data of [{}, { ...good, rowCount: 0 }, { ...good, metadata: { subjectToThresholding: true } },
  { ...good, rows: [{ metricValues: [{ value: '9007199254740992' }] }] }]) {
  await assert.rejects(queryTraffic({ ...input, accessToken: 'fixture-token', fetchImpl: async () => Response.json(data) }), /publishable/);
}
await assert.rejects(queryTraffic({ ...input, accessToken: 'fixture-token', fetchImpl: async () => new Response('', { status: 403 }) }), /HTTP 403/);
await assert.rejects(queryTraffic({ ...input, property: '1/elsewhere', fetchImpl: () => assert.fail('Invalid ID never made a request') }), /numeric/);
assert.equal(parseTraffic({ ...traffic, through: '2026-02-31' }), null);
assert.equal(parseTraffic({ ...traffic, visitors: -1 }), null);
assert.equal(parseTraffic({ ...traffic, visitors: 0 }).visitors, 0);
console.log('Passed: read-only GA4 authentication, one deduplicated site report, and validation of public traffic totals.');
