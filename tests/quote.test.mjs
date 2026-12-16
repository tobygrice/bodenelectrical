import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	checkFields, checkPhotos, MAX_PHOTO_BYTES, needsConfirmation, readFields
} from '../src/lib/quote/rules.ts';
import { shrink } from '../src/lib/quote/photos.ts';

test('autofill or a fast draft asks for confirmation before proceeding', () => {
	const data = new FormData();
	data.set('elapsed', '200');
	assert.ok(needsConfirmation(data));
	data.set('elapsed', '4500');
	assert.ok(!needsConfirmation(data));
	data.set('website', 'restored value');
	assert.ok(needsConfirmation(data));
	data.set('confirmed', 'yes');
	assert.ok(!needsConfirmation(data));
	assert.ok(checkFields(readFields(data)).phone);
});

test('the photo budget applies across all attachments', () => {
	const photo = { type: 'image/jpeg', size: MAX_PHOTO_BYTES / 2 };
	assert.equal(checkPhotos([photo, photo]), undefined);
	assert.ok(checkPhotos([photo, photo, photo]));
	assert.ok(checkPhotos(Array(7).fill({ ...photo, size: 1 })));
});

test('a bitmap is released even when canvas drawing is unavailable', async () => {
	let closed = false;
	globalThis.createImageBitmap = async () => ({ width: 10, height: 10, close() { closed = true; } });
	globalThis.document = { createElement: () => ({ getContext: () => null }) };
	try {
		await assert.rejects(shrink(new File([], 'demo.jpg')), /No canvas/);
		assert.ok(closed);
	} finally {
		delete globalThis.document;
		delete globalThis.createImageBitmap;
	}
});
