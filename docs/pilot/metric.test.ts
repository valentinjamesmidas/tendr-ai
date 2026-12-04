import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('./metric.js', import.meta.url), 'utf8');
const sandbox = {
  document: {
    getElementById: () => ({ textContent: '', addEventListener: () => undefined }),
  },
};
const measure = runInNewContext(source + '\nmeasurePilot;', sandbox) as (
  manual: string, assisted: string, pair: string, quality: string, payment: string,
) => { state: string; minutes?: number; percent?: number };

describe('offline pilot worksheet', () => {
  it.each([
    ['105', '66', 'yes', 'passed', 'settled', 'signal'],
    ['120', '90', 'yes', 'passed', 'settled', 'signal'],
    ['120', '90.01', 'yes', 'passed', 'settled', 'paid-below'],
    ['55', '35', 'yes', 'passed', 'settled', 'paid-below'],
    ['170', '135', 'yes', 'passed', 'settled', 'paid-below'],
    ['105', '66', 'yes', 'passed', 'refunded', 'not-paid'],
    ['105', '66', 'yes', 'passed', '', 'not-paid'],
    ['105', '66', 'yes', 'defect', 'settled', 'defect'],
    ['105', '66', 'yes', '', 'settled', 'unreviewed'],
    ['105', '66', 'no', 'passed', 'settled', 'not-comparable'],
    ['120,02', '90,01', 'yes', 'passed', 'settled', 'signal'],
    ['121e0', '66', 'yes', 'passed', 'settled', 'invalid'],
    ['', '66', 'yes', 'passed', 'settled', 'invalid'],
    ['0', '66', 'yes', 'passed', 'settled', 'invalid'],
    ['10081', '66', 'yes', 'passed', 'settled', 'invalid'],
    ['66', '105', 'yes', 'passed', 'settled', 'paid-below'],
  ])('%s to %s (%s / %s / %s): %s', (manual, assisted, pair, quality, payment, state) => {
    expect(measure(manual, assisted, pair, quality, payment).state).toBe(state);
  });

  it('distinguishes additional time from savings', () => {
    expect(measure('66', '105', 'yes', 'passed', 'settled').minutes).toBe(-39);
  });
});