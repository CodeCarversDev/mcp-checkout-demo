import { describe, expect, it } from 'vitest';

import { containsAllWords, escapeHtml, words } from '../../src/lib/text.js';

describe('words', () => {
  it('lowercases and splits on punctuation and spaces', () => {
    expect(words('Waterproof, 2.5-layer Jacket!')).toEqual([
      'waterproof',
      '2',
      '5',
      'layer',
      'jacket',
    ]);
  });
});

describe('containsAllWords', () => {
  const text = 'Waterproof trail shell jacket with a hood';

  it('needs every word', () => {
    expect(containsAllWords(text, 'waterproof jacket')).toBe(true);
    expect(containsAllWords(text, 'waterproof pants')).toBe(false);
  });

  it('ignores case and accepts the plural', () => {
    expect(containsAllWords(text, 'WATERPROOF Jackets')).toBe(true);
  });
});

describe('escapeHtml', () => {
  it('escapes markup and quotes', () => {
    expect(escapeHtml(`<img src="x" onerror='a'>&`)).toBe(
      '&lt;img src=&quot;x&quot; onerror=&#39;a&#39;&gt;&amp;'
    );
  });
});
