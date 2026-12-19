// The roguelike's balance report: rogueSweep (rogueBot.ts) over ROGUE_SEEDS seeded runs of up
// to ROGUE_HOLES holes, written as markdown to production/qa/evidence/rogue-report.md (and the
// numbers as JSON beside it). How long runs last, each hole's par-or-better rate, the wedge's
// wear hole by hole. Nothing is asserted: tests/unit/rogueBot.test.ts holds the bounds.
import { it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { rogueSweep } from './rogueBot';

const SEEDS = Number(process.env.ROGUE_SEEDS) || 20,
  HOLES = Number(process.env.ROGUE_HOLES) || 12,
  OUT = 'production/qa/evidence';

it('rogue balance report', () => {
  const t = performance.now(),
    s = rogueSweep(Array.from({ length: SEEDS }, (_, i) => i + 1), HOLES),
    secs = (performance.now() - t) / 1000,
    pct = (x: number) => `${Math.round(x * 100)}%`;
  const md = [
    `# Medium Golf run report`,
    ``,
    `${s.runs} runs (seeds 1 to ${SEEDS}), each up to ${HOLES} holes, the run bot at competent skill, aiming at Home. ${secs.toFixed(0)} s.`,
    ``,
    `| | |`,
    `|---|---|`,
    `| Holes survived, mean | ${s.meanSurvived} |`,
    `| Holes survived, median | ${s.medianSurvived} |`,
    `| Runs still going at ${HOLES} holes | ${pct(s.reachedCap)} |`,
    `| Wedges broken | ${s.wedgesBroken} |`,
    `| Runs stuck | ${s.stuck} |`,
    ``,
    `| Hole | Par | Played | Mean strokes | Mean net | Par or better | Targets per hole | Water per hole |`,
    `|---|---|---|---|---|---|---|---|`,
    ...s.perHole.map(h => `| ${h.hole} | ${h.par} | ${h.plays} | ${h.meanStrokes} | ${h.meanNet} | ${pct(h.parOrBetter)} | ${h.targetsPerHole} | ${h.waterPerHole} |`),
    ``,
    `Wedge after each hole (mean over the runs still going): ${s.wedgeCurve.map(x => (Number.isNaN(x) ? `-` : x)).join(`, `)}`,
    ``,
  ].join(`\n`);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/rogue-report.md`, md);
  writeFileSync(`${OUT}/rogue-report.json`, JSON.stringify({ seeds: SEEDS, holes: HOLES, secs, ...s }, null, 1));
  console.log(md);
});
