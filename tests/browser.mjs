import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';

const preview = 'http://127.0.0.1:8795';
const dev = process.env.TEST_DEV_URL || 'http://127.0.0.1:5195';
let browser;
const servers = [];

/** Runs a package's script with Node itself, as Windows can't start the ones in node_modules/.bin this way. */
async function start(script, args, url) {
	const server = spawn(process.execPath, [`node_modules/${script}`, ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
	servers.push(server);
	for (let i = 0; i < 120 && server.exitCode === null; i++) {
		await delay(250);
		if (await fetch(url).then(r => r.ok, () => false)) return;
	}
	throw new Error(`Could not start ${script} on ${url}`);
}

before(async () => {
	browser = await chromium.launch({ channel: 'chrome' });
	await start('vite/bin/vite.js', ['preview', '--host', '127.0.0.1', '--port', '8795', '--strictPort'], preview);
});

after(async () => {
	for (const server of servers) if (server.exitCode === null) server.kill();
	await browser?.close();
});

async function newPage(t, options, scriptsBlocked = false) {
	const page = await browser.newPage(options);
	const errors = [];
	page.setDefaultTimeout(8000);
	page.on('pageerror', error => {
		if (!scriptsBlocked || !error.message.includes('Failed to fetch dynamically imported module')) {
			errors.push(error.message);
		}
	});
	t.after(async () => {
		await page.close();
		assert.deepEqual(errors, []);
	});
	return page;
}

test('public notices, privacy and contact routes work without the app', async t => {
	const notices = await (await fetch(preview + '/third-party-notices.txt')).text();
	for (const text of ['SIL OPEN FONT LICENSE', 'Archivo Project', 'Inter Project', 'svelte -', '@sveltejs/kit', 'Permission is hereby granted']) {
		assert.ok(notices.includes(text), text);
	}
	for (const javaScriptEnabled of [false, true]) {
		const p = await newPage(t, { javaScriptEnabled }, true);
		await p.route('**/*.js', route => route.abort());
		await p.goto(preview);
		// Never there without JavaScript, and gone soon enough if the rest of it can't be had.
		if (!javaScriptEnabled) assert.equal(await p.locator('.load-screen').isVisible(), false);
		await p.locator('.load-screen').waitFor({ state: 'hidden' });
		assert.equal(await p.locator('#quote input, #quote form').count(), 0);
		assert.ok(await p.locator('#quote a[href^="tel:"]').isVisible());
		assert.ok(await p.locator('#quote a[href^="mailto:"]').isVisible());
		assert.equal(await p.locator('.light-map').isVisible(), false);
		await p.locator('footer a[href="/privacy"]').click();
		await p.getByRole('heading', { name: 'Privacy policy' }).waitFor();
		assert.doesNotMatch(await p.locator('article').innerText(), /demo|sample photos/i);
	}
});

test('the page is never seen lit and then dark, however slowly it loads', async t => {
	for (const [wait, expected] of [[1500, ['waiting', 'off']], [6000, ['waiting', null, 'on']]]) {
		const p = await newPage(t);
		await p.addInitScript(() => {
			window.states = [];
			new MutationObserver(() => {
				const state = document.documentElement?.getAttribute('data-lights') ?? null;
				if (window.states.at(-1) !== state && (state || window.states.length)) window.states.push(state);
			}).observe(document, { subtree: true, attributeFilter: ['data-lights'] });
		});
		await p.route('**/*.js', async route => { await delay(wait); await route.continue(); });
		await p.goto(preview, { waitUntil: 'commit' });
		await p.locator('.load-screen').waitFor();
		// Covering everything, and nothing scrolls unseen behind it.
		assert.ok(await p.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2).closest('.load-screen')));
		await p.mouse.wheel(0, 400);
		await p.waitForSelector(`html[data-lights="${expected.at(-1)}"]`, { timeout: 15000 });
		await p.locator('.load-screen').waitFor({ state: 'hidden' });
		assert.deepEqual(await p.evaluate(() => window.states), expected);
		assert.equal(await p.evaluate(() => scrollY), 0);
	}
});

test('no canvas, short screens and high zoom retain access to the form', async t => {
	const p = await newPage(t);
	await p.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
	await p.goto(preview);
	await p.locator('#quote form').waitFor();
	assert.equal(await p.locator('.light-map').count(), 0);
	for (const [width, height] of [[568, 320], [480, 320], [400, 300], [320, 568], [380, 568]]) {
		await p.setViewportSize({ width, height });
		const panel = await p.locator('#quote').boundingBox();
		assert.ok(panel.x >= 0 && panel.x + panel.width <= width);
		assert.ok((await p.locator('.send').boundingBox()).height >= 44);
		const call = await p.locator('.pair .call').boundingBox();
		assert.ok(call && call.y + call.height <= height);
		assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
	}
});

test('refresh resets the lights and scroll without breaking direct section links', async t => {
	const p = await newPage(t);
	await p.goto(preview + '/?source=test#our-work');
	await p.waitForSelector('html[data-lights="on"]');
	await p.waitForFunction(() => scrollY > 0);
	assert.equal(new URL(p.url()).hash, '#our-work');
	await p.reload();
	await p.waitForSelector('html[data-lights="off"]');
	assert.equal(p.url(), preview + '/?source=test');
	assert.equal(await p.evaluate(() => scrollY), 0);
	assert.equal(await p.locator('header a[href^="tel:"]:visible').count(), 0);
	assert.equal(await p.getByText('Steady lights').count(), 0);
	await p.locator('button.start').click();
	await p.waitForSelector('html[data-lights="on"]');
	assert.doesNotMatch(await p.locator('#quote').innerText(), /sample details|Cloudflare checks/i);
	await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
	await p.waitForFunction(() => scrollY > 0);
	await p.reload();
	await p.waitForSelector('html[data-lights="off"]');
	assert.equal(await p.evaluate(() => scrollY), 0);
});

test('refresh returns the privacy page to its heading', async t => {
	const p = await newPage(t);
	await p.goto(preview + '/privacy');
	await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
	await p.waitForFunction(() => scrollY > 0);
	await p.reload();
	await p.waitForFunction(() => scrollY === 0);
	assert.equal(p.url(), preview + '/privacy');
});

test('short windows and reduced motion still start with the pendant', async t => {
	const p = await newPage(t, { viewport: { width: 400, height: 300 }, reducedMotion: 'reduce' });
	await p.goto(preview + '/#quote');
	await p.waitForSelector('html[data-lights="on"]');
	await p.reload();
	await p.waitForSelector('html[data-lights="off"]');
	const start = p.locator('button.start');
	const box = await start.boundingBox();
	assert.ok(box.y + box.height <= 300);
	await start.press('Enter');
	await p.waitForSelector('html[data-lights="on"]');
});

test('a page opened in a background tab still has its lights when it is looked at', async t => {
	const p = await newPage(t);
	await p.addInitScript(() => {
		let hidden = true;
		const held = [];
		const frame = window.requestAnimationFrame.bind(window);
		window.requestAnimationFrame = callback => hidden ? held.push(callback) : frame(callback);
		Object.defineProperty(document, 'hidden', { get: () => hidden });
		window.lookAt = () => {
			hidden = false;
			document.dispatchEvent(new Event('visibilitychange'));
			held.splice(0).forEach(callback => frame(callback));
		};
	});
	await p.goto(preview);
	await p.waitForSelector('html[data-lights="off"]');
	await delay(4500);
	await p.evaluate(() => window.lookAt());
	await p.locator('button.start').click();
	await p.waitForSelector('html[data-lights="on"]');
	assert.equal(await p.locator('canvas.fixture').count(), 1);
});

test('a page whose animation frames never come is still usable', async t => {
	const p = await newPage(t);
	await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
	await p.goto(preview);
	await p.waitForSelector('html[data-lights="off"]');
	await p.waitForSelector('html:not([data-lights])');
	assert.equal(await p.locator('canvas.fixture').count(), 0);
	assert.ok(await p.locator('#quote form').isVisible());
});

test('Back from the privacy page returns to the same place, lit', async t => {
	const p = await newPage(t);
	await p.goto(preview);
	await p.waitForSelector('html[data-lights="off"]');
	await p.locator('button.start').click();
	await p.waitForSelector('html[data-lights="on"]');
	await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
	await p.waitForFunction(() => scrollY > 0);
	const before = await p.evaluate(() => scrollY);
	await p.locator('footer a[href="/privacy"]').click();
	await p.getByRole('heading', { name: 'Privacy policy' }).waitFor();
	assert.equal(await p.evaluate(() => document.documentElement.dataset.lights), undefined);
	await p.goBack();
	await p.waitForSelector('html[data-lights="on"]');
	await p.waitForFunction(y => Math.abs(scrollY - y) < 2, before);
});

test('a still bulb moves with the window, with reduced motion', async t => {
	const small = { width: 1280, height: 640 };
	async function bulbAt(viewport, resized) {
		const p = await newPage(t, { viewport, reducedMotion: 'reduce' });
		// Keeps count of the animation frames asked for and still to come.
		await p.addInitScript(() => {
			const frames = window.frames = new Set();
			const request = window.requestAnimationFrame.bind(window);
			const cancel = window.cancelAnimationFrame.bind(window);
			window.requestAnimationFrame = callback => {
				const id = request(now => { frames.delete(id); callback(now); });
				frames.add(id);
				return id;
			};
			window.cancelAnimationFrame = id => { frames.delete(id); cancel(id); };
		});
		// Once it's warmed up and gone still, there are none: however long that takes, on a slow machine.
		const still = height => p.waitForFunction(
			height => document.querySelector('canvas.fixture').height === height && window.frames.size === 0,
			height, { polling: 100, timeout: 60000 }
		);
		await p.goto(preview);
		await p.waitForSelector('html[data-lights="off"]');
		await still(viewport.height);
		if (resized) {
			await p.setViewportSize(resized);
			await still(resized.height);
		}
		// The bottom of the glass: the lowest thing drawn down the middle.
		return p.evaluate(() => {
			const canvas = document.querySelector('canvas.fixture');
			const { data, width, height } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
			for (let y = height - 1; y >= 0; y--) if (data[(y * width + (width >> 1)) * 4 + 3] > 120) return y;
		});
	}
	const [moved, fresh] = await Promise.all([bulbAt({ width: 1280, height: 740 }, small), bulbAt(small)]);
	assert.ok(Math.abs(moved - fresh) <= 3, `${moved} should be ${fresh}`);
});

test('a frame consumes one history entry and the latest navigation wins', async t => {
	const p = await newPage(t);
	await p.goto(preview + '/privacy');
	await p.goto(preview + '/#our-work');
	await p.waitForSelector('html[data-lights="on"]');
	const frame = p.locator('.shelves button.item').first();
	const viewer = p.locator('dialog.viewer[open]');
	await frame.click();
	await viewer.waitFor();
	await p.keyboard.press('Escape');
	await delay(70);
	await p.keyboard.press('Escape');
	await viewer.waitFor({ state: 'hidden' });
	assert.equal(p.url(), preview + '/#our-work');
	assert.ok(await frame.evaluate(el => el === document.activeElement));
	await p.goForward();
	await viewer.waitFor();
	await p.goBack();
	await p.goForward();
	await delay(800);
	assert.ok(await viewer.isVisible());
});

test('Back cancels a mobile clipboard selection and Forward restores the list', async t => {
	const p = await newPage(t, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
	await p.goto(preview + '/#our-work');
	await p.waitForSelector('html[data-lights="on"]');
	await p.locator('button.hanging').click();
	const job = p.locator('dialog.jobs button.job').last();
	await job.click();
	await p.goBack();
	await delay(1200);
	assert.equal(await p.locator('dialog[open]').count(), 0);
	await p.goForward();
	await job.click();
	await p.locator('dialog.viewer[open]').waitFor();
});

test('tapping another frame instead of the one picked leaves one step to go back', async t => {
	const p = await newPage(t, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
	await p.goto(preview + '/#our-work');
	await p.waitForSelector('html[data-lights="on"]');
	await p.locator('button.hanging').click();
	await p.locator('dialog.jobs button.job').last().click();
	await p.locator('dialog.jobs[open]').waitFor({ state: 'detached' });
	await p.locator('.shelves button.item').first().evaluate(frame => frame.click());
	await p.locator('dialog.viewer[open]').waitFor();
	await p.goBack();
	await p.locator('dialog.viewer[open]').waitFor({ state: 'detached' });
	await delay(600);
	assert.equal(await p.locator('dialog[open]').count(), 0);
});

async function fill(p) {
	await p.locator('[name="name"]').fill('Demo');
	await p.locator('[name="phone"]').fill('0400 000 000');
	await p.locator('[name="suburb"]').fill('Example');
	await p.locator('[name="job"]').fill('Example job');
}

test('the unconfigured demo keeps the draft local', async t => {
	const p = await newPage(t, { reducedMotion: 'reduce' });
	let posted = false;
	await p.route('**/api/quote', route => { posted = true; return route.abort(); });
	await p.goto(preview + '/#quote');
	await fill(p);
	await p.locator('.send').click();
	await p.locator('.failed').waitFor();
	assert.equal(posted, false);
	assert.ok(await p.locator('.failed a[href^="mailto:"]').isVisible());
});

test('verification retry, confirmation, locked photos and delivery receipts', async t => {
	if (!process.env.TEST_DEV_URL) await start('vite/bin/vite.js', ['dev', '--host', '127.0.0.1', '--port', '5195', '--strictPort'], dev);
	const p = await newPage(t, { reducedMotion: 'reduce' });
	let loads = 0;
	await p.route('https://challenges.cloudflare.com/**', route => route.fulfill({
		contentType: 'text/javascript',
		body: ++loads === 1 ? '' : `window.turnstile = {
			render(el, options) { options.callback('demo'); return 'widget'; }, remove() {}
		}`
	}));
	const requests = [];
	await p.route('**/api/quote', route => { requests.push(route); });
	await p.goto(dev + '/#quote');
	await p.locator('#quote form').waitFor();
	await p.waitForFunction(() => document.querySelector('#quote').getBoundingClientRect().top > 0);
	await fill(p);
	await p.locator('[type="file"]').setInputFiles('static/link-preview.jpg');
	await p.locator('button.remove').waitFor();
	await p.locator('[name="website"]').evaluate(el => { el.value = 'restored'; });
	const send = p.locator('.send');
	await send.click();
	await p.getByRole('button', { name: 'Confirm' }).click();
	await p.locator('.failed').waitFor();
	assert.equal(requests.length, 0);
	await p.locator('[name="website"]').evaluate(el => { el.value = ''; });
	await p.waitForTimeout(3100);
	for (const reply of [
		null, // interrupted connection
		{ body: '<html></html>', contentType: 'text/html' },
		{ json: { ok: true } },
		{ json: { ok: true, reference: 'demo' } }
	]) {
		const posting = p.waitForRequest('**/api/quote');
		await send.click();
		const request = await posting;
		assert.ok(await p.locator('textarea').isDisabled());
		assert.ok(await p.locator('button.remove').isDisabled());
		assert.ok(await p.locator('[type="file"]').isDisabled());
		const body = request.postDataBuffer().toString('latin1');
		assert.match(body, /filename="photo-1.jpg"/);
		assert.doesNotMatch(body, /link-preview/);
		const pending = requests.shift();
		if (reply) await pending.fulfill(reply);
		else await pending.abort();
		if (!reply?.json?.reference) {
			await p.locator('.failed').waitFor();
			assert.equal(await p.locator('textarea').inputValue(), 'Example job');
		}
	}
	await p.locator('.thanks').waitFor();
	assert.equal(loads, 2);
});
