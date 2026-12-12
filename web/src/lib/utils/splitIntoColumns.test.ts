import { describe, expect, it } from 'vitest';

import { effectiveColumnCountForNavGrid, splitIntoColumns } from './splitIntoColumns';

describe('splitIntoColumns', () => {
	it('splits 14 items into three balanced stacks', () => {
		const items = Array.from({ length: 14 }, (_, i) => i);
		const columns = splitIntoColumns(items, 3);
		expect(columns.map((col) => col.length)).toEqual([5, 5, 4]);
	});

	it('splits 14 items into two balanced stacks', () => {
		const items = Array.from({ length: 14 }, (_, i) => i);
		const columns = splitIntoColumns(items, 2);
		expect(columns.map((col) => col.length)).toEqual([7, 7]);
	});

	it('splits 11 items into two balanced stacks', () => {
		const items = Array.from({ length: 11 }, (_, i) => i);
		const columns = splitIntoColumns(items, 2);
		expect(columns.map((col) => col.length)).toEqual([6, 5]);
	});
});

describe('effectiveColumnCountForNavGrid', () => {
	it('uses two columns below sm when configured for three', () => {
		expect(effectiveColumnCountForNavGrid(3, false)).toBe(2);
		expect(effectiveColumnCountForNavGrid(3, true)).toBe(3);
	});

	it('uses one column below sm when configured for two (grid-cols-1)', () => {
		expect(effectiveColumnCountForNavGrid(2, false)).toBe(1);
		expect(effectiveColumnCountForNavGrid(2, true)).toBe(2);
	});
});