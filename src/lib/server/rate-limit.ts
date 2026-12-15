/*
 * How often each sender can post the quote form, so nobody can flood the
 * inbox, or use up the email service's sending allowance and stop real
 * requests getting through. Cloudflare keeps count, with the limit that's
 * set in wrangler.jsonc (QUOTE_LIMIT): a few a minute, far more than anyone
 * filling the form in needs. It counts in each of Cloudflare's locations
 * separately, and roughly, which is plenty for this.
 */
import { dev } from '$app/environment';

export type LimitVerdict = 'ok' | 'too-many' | 'not-set-up';

/** Whether whoever's at the IP address `ip` can send another request just now. */
export async function checkLimit(platform: App.Platform | undefined, ip: string): Promise<LimitVerdict> {
	const limiter = platform?.env?.QUOTE_LIMIT;
	// It's in wrangler.jsonc, so the live site always has it.
	if (!limiter) return dev ? 'ok' : 'not-set-up';
	try {
		const { success } = await limiter.limit({ key: sender(ip) });
		return success ? 'ok' : 'too-many';
	} catch (error) {
		// Better to let a request through, now and then, than to turn customers away.
		console.error('[quote] Rate limit not checked:', error);
		return 'ok';
	}
}

/**
 * Who a request is from, to count it against: its IP address, or for IPv6,
 * the block of addresses a connection is given (the first 64 bits), as its
 * owner can switch to any other in it at will.
 */
export function sender(ip: string): string {
	if (!ip.includes(':')) return ip;
	// An IPv4 address, written as IPv6.
	const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
	if (v4) return v4[1];
	// Expanded from its shorthand, where :: stands for as many groups of 0 as it takes to make 8.
	const [head, tail] = ip.split('::');
	const left = head ? head.split(':') : [];
	const right = tail ? tail.split(':') : [];
	const groups = tail === undefined ? left : [...left, ...Array(8 - left.length - right.length).fill('0'), ...right];
	return `${groups
		.slice(0, 4)
		.map((group) => parseInt(group, 16).toString(16))
		.join(':')}::/64`;
}
