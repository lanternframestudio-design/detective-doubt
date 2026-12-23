import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { drawParams, runClaim, sampleVars, scopeOf, valuesOf } from '../engine/claim';
import { rng } from '../engine/rng';
import { BANDS, TOOLS, type ToolName } from '../engine/types';
import { loadBand } from '../content';
import { LOAD } from './index';
import { nudge } from './kit';

const claims = (await Promise.all(BANDS.map(loadBand))).flatMap((b) => b.claims);
describe.each(TOOLS as readonly ToolName[])('%s', (name) => {
  it('draws every claim before and after RUN, with a text label and no broken numbers', async () => {
    const View = (await LOAD[name]()).default;
    for (const c of claims.filter((x) => x.tool === name)) for (let i = 0; i < 4; i++) {
      const params = drawParams(c, String(i)), vars = sampleVars(c, params, rng(i));
      for (const out of [null, runClaim(c, params, vars)]) for (const mini of [false, true]) {
        const html = renderToString(createElement(View, { claim: c, params, vars, out, mini, set: mini ? undefined : () => undefined }));
        expect(html, c.id).not.toMatch(/NaN|undefined|Infinity|\[object/);
        expect(html.length, c.id).toBeGreaterThan(80);
        if (!mini) expect(html, c.id).toMatch(/<title|aria-label/);
      }
    }
  });
  it('steps every dial through allowed values only', () => {
    for (const c of claims.filter((x) => x.tool === name)) {
      const params = drawParams(c, 'n'), vars = sampleVars(c, params, rng('n'));
      for (const [k, d] of Object.entries(c.vars)) if (!('cells' in d)) for (const by of [-1, 1]) expect(valuesOf(d)).toContain(nudge({ claim: c, params, vars, out: null }, k, by));
      scopeOf(c, params, vars);
    }
  });
});
