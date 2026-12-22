/**
 * How much of Cloudinary's allowance is used, and whether a job may use more.
 *
 *   yarn cloudinary:usage
 *
 * The free plan has 25 credits: 1,000 conversions, a gigabyte stored and a gigabyte
 * sent are one each. Conversions and sending count over the last 30 days. An account
 * that stays over is switched off, and every picture in the app goes with it, so the
 * scripts that send a lot of pictures ask here first and stop well short of the limit.
 * What counts, and the rules that follow from it: docs/architecture/images.md.
 *
 * Needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.
 */

/** Stop here. The rest is for visitors, who ask for new sizes whatever we do. */
export const STOP_AT = 0.8;
const PER_CREDIT = 1000;

/** A new picture is one conversion to upload, and one for each size and format it is
 *  first asked for in. This is what a portrait comes to once people have seen it. */
export const PER_PICTURE = 6;

export interface Allowance {
  used: number;
  limit: number;
}

export interface Verdict {
  ok: boolean;
  /** Share of the limit used now, and once the job is done. */
  now: number;
  after: number;
}

export function weigh({ used, limit }: Allowance, conversions: number): Verdict {
  const now = used / limit;
  const after = (used + conversions / PER_CREDIT) / limit;
  return { ok: after <= STOP_AT, now, after };
}

const percent = (share: number): string => `${Math.round(share * 100)}%`;

export async function readAllowance(): Promise<Allowance> {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/usage`, {
    headers: {
      Authorization: `Basic ${btoa(`${key}:${secret}`)}`,
    },
  });
  if (!res.ok) throw new Error(`Could not read Cloudinary's usage: ${res.status}`);
  const { credits } = (await res.json()) as { credits?: { usage?: number; limit?: number } };
  if (typeof credits?.usage !== 'number' || !credits.limit) {
    throw new Error("Cloudinary's usage came back without a limit");
  }
  return { used: credits.usage, limit: credits.limit };
}

/**
 * Throws if sending this many pictures would go past STOP_AT, or if the usage cannot be
 * read. Going over anyway is a decision for a person: `--over-allowance`.
 */
export async function askForRoom(pictures: number, args = process.argv): Promise<void> {
  if (pictures === 0) return;
  const { ok, now, after } = weigh(await readAllowance(), pictures * PER_PICTURE);
  const sum =
    `Cloudinary is at ${percent(now)}, and sending ${pictures} ` +
    `${pictures === 1 ? 'picture' : 'pictures'} would make it about ${percent(after)}`;
  if (ok) {
    console.log(sum);
  } else if (args.includes('--over-allowance')) {
    console.warn(`${sum}. Going ahead: --over-allowance`);
  } else {
    throw new Error(
      `${sum}. The limit for scripts is ${percent(STOP_AT)}, so nothing was sent. ` +
        'Send fewer, wait for older use to pass 30 days, or add --over-allowance.',
    );
  }
}
