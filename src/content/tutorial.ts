import type { Band, CaseDef } from '../engine/types';

/** The guided first case. An easy liar for each grade, with Hoot talking you through it. */
const FIRST: Record<Band, string> = { g34: 'g34-05', g56: 'g56-07', g78: 'g78-05', g910: 'g910-06' };
export const tutorialCase = (band: Band): CaseDef => ({ id: `${band}-tutorial`, band, n: 3, title: 'Your First Case', place: 'Detective HQ', scene: 'workshop', story: ['Certainty Fog has reached the town! Everybody sounds so sure.', 'You are the new detective. Hoot will show you how to doubt.'], claims: [FIRST[band], FIRST[band] + 'a', FIRST[band] + 'b'], budget: 8, par: 5 });
