import { createElement, Fragment } from 'react';

import {
  getDuplicateKeys,
  getItemIds,
  mergePresence,
  type PresenceEntry,
} from '../../utils/presence';

const keyed = (key: string) => createElement(Fragment, { key });

describe('getItemIds', () => {
  it('uses the element key, and the index without one', () => {
    expect(
      getItemIds([keyed('a'), createElement(Fragment), 'text', null])
    ).toEqual(['k:0:a', 'i:1', 'i:2', 'i:3']);
  });

  it('keeps a key apart from the index it looks like', () => {
    expect(getItemIds([createElement(Fragment), keyed('0')])).toEqual([
      'i:0',
      'k:0:0',
    ]);
  });

  it('numbers repeats of a key', () => {
    expect(getItemIds([keyed('a'), keyed('a'), keyed('1:a')])).toEqual([
      'k:0:a',
      'k:1:a',
      'k:0:1:a',
    ]);
  });
});

describe('getDuplicateKeys', () => {
  it('lists each repeated key once', () => {
    expect(
      getDuplicateKeys([keyed('a'), keyed('b'), keyed('a'), keyed('a'), null])
    ).toEqual(['a']);
  });
});

describe('mergePresence', () => {
  const items = (...ids: string[]) =>
    ids.map((id) => ({ id, value: id.toUpperCase() }));
  const start = (...ids: string[]) => mergePresence([], items(...ids), true);
  const summary = (entries: PresenceEntry<string>[]) =>
    entries.map(
      ({ id, exiting, turn }) =>
        `${id}${exiting ? ' exiting' : ''}${turn === undefined ? '' : ` ${turn}`}`
    );

  it('gives the first items no turn of their own', () => {
    expect(summary(start('a', 'b'))).toEqual(['a', 'b']);
  });

  it('numbers items added later within their batch', () => {
    const next = mergePresence(start('a'), items('a', 'b', 'c'), true);
    expect(summary(next)).toEqual(['a', 'b 0', 'c 1']);
  });

  it('keeps a removed item first, with its last value', () => {
    const next = mergePresence(start('a', 'b', 'c'), items('a', 'c'), true);
    expect(summary(next)).toEqual(['b exiting 0', 'a', 'c']);
    expect(next[0]!.value).toBe('B');
  });

  it('keeps an exiting item exiting across later changes', () => {
    const removed = mergePresence(start('a', 'b', 'c'), items('a', 'c'), true);
    const next = mergePresence(removed, items('a'), true);
    expect(summary(next)).toEqual(['b exiting 0', 'c exiting 0', 'a']);
  });

  it('revives an item that returns while exiting', () => {
    const removed = mergePresence(start('a', 'b'), items('a'), true);
    const next = mergePresence(removed, items('a', 'b'), true);
    expect(summary(next)).toEqual(['a', 'b 0']);
  });

  it('drops removed items at once when they are not retained', () => {
    const removed = mergePresence(start('a', 'b', 'c'), items('a', 'b'), true);
    expect(summary(mergePresence(removed, items('a'), false))).toEqual(['a']);
  });
});
