import { readFile } from 'node:fs/promises';
import { count, day } from './security.mjs';

export function parseTraffic(snapshot) {
  const visitors = count(snapshot?.visitors);
  const from = day(snapshot?.from);
  const through = day(snapshot?.through);
  return visitors !== null && from && through && from <= through ? { visitors, from, through } : null;
}

export async function loadTraffic(file) {
  try {
    const traffic = parseTraffic(JSON.parse(await readFile(file, 'utf8')));
    if (!traffic) throw new Error('Invalid public traffic snapshot.');
    return traffic;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}
