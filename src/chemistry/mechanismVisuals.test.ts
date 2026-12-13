import test from 'node:test';
import assert from 'node:assert/strict';
import { JEE_NAME_REACTION_FLASHCARDS } from '../data/jeeNameReactionFlashcards';
import { JEE_MECHANISM_BREAKDOWNS } from '../data/jeeMechanismBreakdowns';
import { getMechanismStepVisual } from './mechanismVisuals';

test('every JEE name reaction card and step generates valid curved-arrow paths and orbital overlap visuals', () => {
  assert.ok(JEE_NAME_REACTION_FLASHCARDS.length >= 32);

  for (const card of JEE_NAME_REACTION_FLASHCARDS) {
    const breakdown = JEE_MECHANISM_BREAKDOWNS[card.id];
    assert.ok(breakdown, `Missing mechanism breakdown for ${card.id}`);

    breakdown.steps.forEach((_step, idx) => {
      const visual = getMechanismStepVisual(card.id, idx);
      assert.equal(visual.cardId, card.id);
      assert.equal(visual.stepIndex, idx);
      assert.ok(visual.atoms.length >= 4, `Expected >= 4 atoms for ${card.id} step ${idx}`);
      assert.ok(visual.bonds.length >= 3, `Expected >= 3 bonds for ${card.id} step ${idx}`);
      assert.ok(visual.arrows.length >= 1, `Expected >= 1 curved arrow for ${card.id} step ${idx}`);
      assert.ok(visual.orbitals.length >= 1, `Expected >= 1 orbital lobe for ${card.id} step ${idx}`);
      assert.ok(visual.overlapZones.length >= 1, `Expected >= 1 overlap zone for ${card.id} step ${idx}`);
      assert.ok(visual.homoLabel.trim().length > 2);
      assert.ok(visual.lumoLabel.trim().length > 2);
      assert.ok(visual.overlapSummary.trim().length > 10);

      for (const atom of visual.atoms) {
        assert.ok(
          Number.isFinite(atom.x) &&
            Number.isFinite(atom.y) &&
            atom.x >= 0 &&
            atom.x <= visual.viewBoxWidth &&
            atom.y >= 0 &&
            atom.y <= visual.viewBoxHeight,
          `Out-of-bounds atom ${atom.id} on ${card.id}`,
        );
      }

      for (const arrow of visual.arrows) {
        assert.ok(
          arrow.pathD.startsWith('M ') && arrow.pathD.includes(' Q '),
          `Invalid curved Bezier path "${arrow.pathD}" on ${card.id}`,
        );
      }
    });
  }
});

test('radical and SET reactions render single-electron fishhook arrows while heterolytic reactions render full 2e- arrows', () => {
  const radicalVis = getMechanismStepVisual('nrx-radical-chlorination-chiral', 1);
  assert.equal(radicalVis.electronMode, '1e⁻ Homolytic / SET');
  assert.ok(radicalVis.arrows.every((a) => a.style === 'fishhook'));

  const birchVis = getMechanismStepVisual('nrx-birch-aromatic', 0);
  assert.equal(birchVis.electronMode, '1e⁻ Homolytic / SET');
  assert.ok(birchVis.arrows.every((a) => a.style === 'fishhook'));

  const sn2Vis = getMechanismStepVisual('nrx-sn2-finkelstein', 1);
  assert.equal(sn2Vis.electronMode, '2e⁻ Heterolytic / Concerted');
  assert.ok(sn2Vis.arrows.every((a) => a.style === 'full'));
  assert.match(sn2Vis.overlapSummary, /σ\*/);

  const benzyneVis = getMechanismStepVisual('nrx-benzyne-cine', 1);
  assert.equal(benzyneVis.arrows.length, 2);
  assert.match(benzyneVis.overlapSummary, /sp²/);
});
