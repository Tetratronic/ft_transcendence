import { ConfigService } from '@nestjs/config';
import { CtfService, safeHttpUrl, toBaseEvent } from './ctf.service';
import type { CtftimeEvent } from './ctf.types';

const hour = 3_600_000;
const iso = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();
const event = (id: number, startOffset: number, finishOffset: number): CtftimeEvent => ({
  id,
  title: ` Event ${id} `,
  url: 'https://example.com',
  ctftime_url: `https://ctftime.org/event/${id}/`,
  start: iso(startOffset),
  finish: iso(finishOffset),
  format: 'Jeopardy',
  logo: 'https://ctftime.org//media/events/logo.png',
  organizers: [{ id: 1, name: 'Org' }],
  description: 'line one\r\nline two',
});

describe('CtfService', () => {
  const config = { get: () => undefined } as unknown as ConfigService;
  let fetchMock: jest.SpyInstance;

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [
        event(1, -2 * hour, 10 * hour), // live
        event(2, 5 * hour, 30 * hour), // upcoming
        event(3, -30 * hour, -1 * hour), // finished
        event(4, 40 * 24 * hour, 41 * 24 * hour), // outside 30-day window
      ],
    } as Response);
  });

  afterEach(() => fetchMock.mockRestore());

  it('classifies, filters and sorts events', async () => {
    const result = await new CtfService(config).list('all', 30, 100);
    expect(result.events.map((e) => [e.id, e.status])).toEqual([
      [1, 'live'],
      [2, 'upcoming'],
    ]);
    expect(await new CtfService(config).list('upcoming', 30, 100)).toMatchObject({ events: [{ id: 2 }] });
  });

  it('caches upstream responses and serves stale data on failure', async () => {
    const service = new CtfService(config);
    await service.list();
    await service.list();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    (service as unknown as { cache: Map<number, { fetchedAt: number }> }).cache.get(30)!.fetchedAt = 0;
    fetchMock.mockRejectedValueOnce(new Error('offline'));
    const result = await service.list();
    expect(result.stale).toBe(true);
    expect(result.events).toHaveLength(2);
  });

  it('normalizes CTFtime fields', () => {
    const base = toBaseEvent(event(9, 0, 48 * hour));
    expect(base.title).toBe('Event 9');
    expect(base.logo).toBe('https://ctftime.org/media/events/logo.png');
    expect(base.description).toBe('line one\nline two');
    expect(base.durationHours).toBe(48);
    expect(safeHttpUrl('javascript:alert(1)')).toBeNull();
  });
});
