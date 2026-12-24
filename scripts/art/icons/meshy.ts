// Meshy's API, as much of it as drawing a sheet takes: https://docs.meshy.ai/en/api/v2
const API = process.env.MESHY_API ?? 'https://api.meshy.ai/openapi/v2';
const MODEL = 'nano-banana-pro';
/** What a picture costs, on 23 December 2026. What each one really cost is checked. */
export const PRICE = 9;

interface Task {
  id: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'SUCCEEDED' | 'FAILED' | 'CANCELED';
  consumed_credits?: number;
  task_error: { code?: string; message: string } | null;
  output: { image_urls?: string[] } | null;
  input?: { prompt?: string };
}

/** Meshy said no, and why. Nothing was paid. */
export class Refused extends Error {
  /** It is the picture it will not draw, so asking for the same one again is no use. */
  readonly forGood: boolean;
  constructor(message: string, code = '') {
    super(message);
    this.forGood = /moderation/.test(code);
  }
}
/** It is not known whether Meshy got the request, so it may have been paid for. */
export class Unsure extends Error {}

export const hasKey = () => !!process.env.MESHY_API_KEY;

const ask = (path: string, init: RequestInit = {}) =>
  fetch(`${API}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${process.env.MESHY_API_KEY}`,
      'content-type': 'application/json',
    },
    signal: AbortSignal.timeout(60_000),
  });

async function refusal(res: Response): Promise<Refused> {
  if (res.status === 401) return new Refused('Meshy does not know this key. Check MESHY_API_KEY.');
  const body = (await res.json().catch(() => null)) as { message?: string; code?: string } | null;
  return new Refused(body?.message ?? `Meshy answered ${res.status}`, body?.code);
}

export async function balance(): Promise<number> {
  const res = await ask('/balance');
  if (!res.ok) throw await refusal(res);
  return ((await res.json()) as { balance: number }).balance;
}

const uri = (bytes: Buffer, type: string) =>
  `data:image/${type};base64,${bytes.toString('base64')}`;

/**
 * Ask for a sheet. This is what costs, so it is sent once and never again by itself: not
 * when the line drops, and not reworded when Meshy will not draw somebody.
 */
export async function draw(prompt: string, sheet: Buffer, samples: Buffer): Promise<Task> {
  let res: Response;
  try {
    res = await ask('/image-to-image', {
      method: 'POST',
      body: JSON.stringify({
        ai_model: MODEL,
        prompt,
        reference_image_urls: [uri(sheet, 'jpeg'), uri(samples, 'png')],
        aspect_ratio: '1:1',
        // Meshy would take the background away itself, and somebody's white hair with it.
        background: 'opaque',
      }),
    });
  } catch (error) {
    throw new Unsure(error instanceof Error ? error.message : String(error));
  }
  if (res.status >= 500) throw new Unsure((await refusal(res)).message);
  if (!res.ok) throw await refusal(res);
  return (await res.json()) as Task;
}

/** A sheet that was sent and never answered: its task, or null when Meshy never had it. */
export async function lookFor(prompt: string): Promise<Task | null> {
  const res = await ask('/tasks?type=image-to-image&page_size=100');
  if (!res.ok) throw await refusal(res);
  const { data } = (await res.json()) as { data: Task[] };
  return data.find((task) => task.input?.prompt?.trim() === prompt.trim()) ?? null;
}

const pause = (seconds: number) => new Promise((done) => setTimeout(done, seconds * 1000));

/** Wait for a sheet, and fetch it. It can be asked for again: it is the drawing that costs. */
export async function finished(id: string): Promise<{ image: Buffer; credits: number }> {
  for (const until = Date.now() + 15 * 60_000; Date.now() < until;) {
    const res = await ask(`/tasks/${id}`).catch(() => null);
    if (res?.status === 401 || res?.status === 404) throw await refusal(res);
    if (res?.ok) {
      const task = (await res.json()) as Task;
      const url = task.output?.image_urls?.[0];
      if (task.status === 'SUCCEEDED' && url) {
        const got = await fetch(url, { signal: AbortSignal.timeout(60_000) });
        if (!got.ok) throw new Error(`The picture would not download (${got.status})`);
        return {
          image: Buffer.from(await got.arrayBuffer()),
          credits: task.consumed_credits ?? PRICE,
        };
      }
      if (['SUCCEEDED', 'FAILED', 'CANCELED'].includes(task.status))
        throw new Refused(
          task.task_error?.message ?? 'Meshy did not finish it',
          task.task_error?.code,
        );
    }
    await pause(Math.min(30, Math.max(1, Number(res?.headers.get('retry-after')) || 5)));
  }
  throw new Error('It is taking longer than a quarter of an hour. Run this again later.');
}
