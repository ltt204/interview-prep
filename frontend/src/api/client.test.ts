import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, getNotes, getQuestions, postAnswers } from './client';

const stub = (res: () => Response) => {
  const f = vi.fn<typeof fetch>(async () => res());
  vi.stubGlobal('fetch', f);
  return f;
};

describe('api client', () => {
  afterEach(() => void vi.unstubAllGlobals());

  it('builds the query and leaves out unset parameters', async () => {
    const f = stub(() => Response.json([]));
    await getQuestions({ topic: 'java', n: 10 });
    await getNotes();
    expect(f.mock.calls.map((c) => c[0])).toEqual(['/api/questions?topic=java&n=10', '/api/notes']);
  });

  it('throws the server error message', async () => {
    stub(() => Response.json({ error: 'bad n' }, { status: 400 }));
    await expect(getNotes()).rejects.toEqual(new ApiError(400, 'bad n'));
  });

  it('copes with a non-JSON error', async () => {
    stub(() => new Response('proxy down', { status: 502 }));
    await expect(getNotes()).rejects.toThrow('HTTP 502');
  });

  it('accepts 204 from the answer log', async () => {
    const f = stub(() => new Response(null, { status: 204 }));
    await expect(postAnswers([])).resolves.toBeUndefined();
    expect(f.mock.calls[0][1]).toMatchObject({ method: 'POST', body: '[]' });
  });
});
