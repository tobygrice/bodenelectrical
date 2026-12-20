import assert from 'node:assert/strict';
import { test } from 'node:test';
import { instagramHandle, instagramLink } from '../src/lib/format.ts';

test('instagram helpers accept a handle, @handle, or full profile URL', () => {
	for (const input of [
		'bodenelectrical',
		'@bodenelectrical',
		'  @bodenelectrical  ',
		'https://www.instagram.com/bodenelectrical/',
		'https://instagram.com/bodenelectrical?igsh=123',
		'http://instagram.com/@bodenelectrical'
	]) {
		assert.equal(instagramHandle(input), 'bodenelectrical');
		assert.equal(instagramLink(input), 'https://www.instagram.com/bodenelectrical/');
	}

	assert.equal(instagramHandle(''), '');
	assert.equal(instagramHandle('   '), '');
	assert.equal(instagramLink(''), '');
});
