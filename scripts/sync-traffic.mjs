import { sign } from 'node:crypto';
import { rename, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { parseTraffic } from './lib/traffic.mjs';

const tokenUrl = 'https://oauth2.googleapis.com/token';
const scope = 'https://www.googleapis.com/auth/analytics.readonly';
const from = '2026-12-08';

async function post(fetchImpl, url, headers, body, label) {
  const response = await fetchImpl(url, { method: 'POST', headers, body, redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${label} returned HTTP ${response.status}.`);
  return response.json();
}

async function serviceToken(fetchImpl, credentials, now) {
  const account = JSON.parse(credentials);
  if (account.type !== 'service_account' || typeof account.client_email !== 'string' || typeof account.private_key !== 'string') {
    throw new Error('Invalid Analytics service account.');
  }
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const issued = Math.floor(now.getTime() / 1000);
  const claims = encode({ iss: account.client_email, aud: tokenUrl, scope, iat: issued, exp: issued + 300 });
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${claims}`;
  const assertion = `${unsigned}.${sign('RSA-SHA256', Buffer.from(unsigned), account.private_key).toString('base64url')}`;
  const body = new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion });
  const token = await post(fetchImpl, tokenUrl, {}, body, 'Google OAuth');
  if (typeof token.access_token !== 'string' || !token.access_token) throw new Error('Missing Google access token.');
  return token.access_token;
}

export async function queryTraffic({ property, credentials, accessToken, fetchImpl = fetch, now = new Date() }) {
  if (!/^\d{1,20}$/.test(property || '')) throw new Error('Use the numeric GA4 property ID.');
  // Leave two days for delayed GA4 events. Query the whole period to deduplicate returning users.
  const through = new Date(now.getTime() - 2 * 86400000).toISOString().slice(0, 10);
  if (through < from) throw new Error('No completed Analytics dates yet.');
  const token = accessToken || await serviceToken(fetchImpl, credentials, now);
  const payload = {
    dateRanges: [{ startDate: from, endDate: through }],
    metrics: [{ name: 'totalUsers' }],
    dimensionFilter: { filter: { fieldName: 'hostName', stringFilter: { matchType: 'EXACT', value: 'fieldbook.tech' } } },
    limit: '1'
  };
  const data = await post(fetchImpl, `https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`,
    { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, JSON.stringify(payload), 'GA4 report');
  const value = data.rows?.[0]?.metricValues?.[0]?.value;
  const visitors = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : null;
  const result = parseTraffic({ visitors, from, through });
  if (data.metricHeaders?.[0]?.name !== 'totalUsers' || data.rowCount !== 1 || data.metadata?.subjectToThresholding || !result) {
    throw new Error('The GA4 report did not return a publishable visitor total.');
  }
  return result;
}

async function main() {
  const property = process.env.FIELDBOOK_GA4_PROPERTY_ID;
  const credentials = process.env.FIELDBOOK_GA4_SERVICE_ACCOUNT;
  const accessToken = process.env.FIELDBOOK_GA4_ACCESS_TOKEN;
  if (!property && !credentials && !accessToken) {
    console.log('Visitor snapshot skipped. GA4 reporting access is not configured.');
    return;
  }
  if (!credentials && !accessToken) throw new Error('Analytics credentials are missing.');
  const snapshot = await queryTraffic({ property, credentials, accessToken });
  const output = new URL('../content/traffic.json', import.meta.url);
  const temporary = new URL(`../content/traffic.${process.pid}.tmp`, import.meta.url);
  await writeFile(temporary, JSON.stringify(snapshot, null, 2) + '\n', { flag: 'wx' });
  await rename(temporary, output);
  console.log(`Visitor snapshot updated through ${snapshot.through}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => { console.error('Visitor snapshot failed. Check GA4 reporting access and leave the previous snapshot in place.'); process.exitCode = 1; });
}
