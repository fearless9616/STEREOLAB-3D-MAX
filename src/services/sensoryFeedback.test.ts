import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SENSORY_PREFS,
  executeSensoryRecipe,
  getElementAudioPitch,
  getSensoryRecipe,
  sanitizeSensoryPreferences,
} from './sensoryFeedback';

test('getElementAudioPitch maps lighter atoms higher and heavier halogens lower', () => {
  const h = getElementAudioPitch('H');
  const c = getElementAudioPitch('C');
  const o = getElementAudioPitch('O');
  const br = getElementAudioPitch('Br');
  const i = getElementAudioPitch('I');

  assert.ok(h > o, `Expected H (${h}) > O (${o})`);
  assert.ok(o > c, `Expected O (${o}) > C (${c})`);
  assert.ok(c > br, `Expected C (${c}) > Br (${br})`);
  assert.ok(br > i, `Expected Br (${br}) > I (${i})`);
});

test('bondInteract scales harmonic note count and haptic pulses with bond order 1, 2, 3', () => {
  const single = getSensoryRecipe('bondInteract', { bondOrder: 1 });
  const dbl = getSensoryRecipe('bondInteract', { bondOrder: 2 });
  const triple = getSensoryRecipe('bondInteract', { bondOrder: 3 });

  assert.equal(single.notes.length, 1);
  assert.equal(dbl.notes.length, 2);
  assert.equal(triple.notes.length, 3);

  assert.equal(single.vibrationPattern.length, 1);
  assert.equal(dbl.vibrationPattern.length, 3);
  assert.equal(triple.vibrationPattern.length, 5);

  const wedge = getSensoryRecipe('bondInteract', { bondOrder: 1, bondStereo: 'WEDGE' });
  const dash = getSensoryRecipe('bondInteract', { bondOrder: 1, bondStereo: 'DASH' });
  assert.ok(wedge.notes[0].freqHz > dash.notes[0].freqHz);
});

test('quiz verdict recipes distinguish correct (ascending), incorrect (muted descending), and complete', () => {
  const correct = getSensoryRecipe('quizCorrect');
  assert.equal(correct.notes.length, 2);
  assert.ok(correct.notes[1].freqHz > correct.notes[0].freqHz, 'Correct chime should ascend');

  const incorrect = getSensoryRecipe('quizIncorrect');
  assert.equal(incorrect.notes.length, 2);
  assert.ok(
    incorrect.notes[1].freqHz < incorrect.notes[0].freqHz,
    'Incorrect tone should descend gently',
  );
  assert.ok(incorrect.notes[0].freqHz < 350, 'Incorrect tone should stay muted and warm');

  const complete = getSensoryRecipe('quizComplete');
  assert.equal(complete.notes.length, 3);
  assert.ok(complete.notes[2].freqHz > complete.notes[0].freqHz);
});

test('sanitizeSensoryPreferences clamps volume and preserves booleans safely', () => {
  assert.deepEqual(sanitizeSensoryPreferences(undefined), DEFAULT_SENSORY_PREFS);
  assert.deepEqual(
    sanitizeSensoryPreferences({ audioEnabled: false, hapticsEnabled: true, volume: 2.5 }),
    { audioEnabled: false, hapticsEnabled: true, volume: 0.8 },
  );
  assert.deepEqual(
    sanitizeSensoryPreferences({ audioEnabled: true, hapticsEnabled: false, volume: 0.01 }),
    { audioEnabled: true, hapticsEnabled: false, volume: 0.15 },
  );
});

test('executeSensoryRecipe respects audioEnabled and hapticsEnabled independently', () => {
  let oscStarts = 0;
  const vibrateCalls: number[][] = [];

  const mockCtx = {
    currentTime: 1.0,
    destination: {} as AudioDestinationNode,
    createOscillator: () =>
      ({
        type: 'sine',
        frequency: {
          setValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
        start: () => {
          oscStarts += 1;
        },
        stop: () => {},
      }) as unknown as OscillatorNode,
    createGain: () =>
      ({
        gain: {
          setValueAtTime: () => {},
          linearRampToValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
      }) as unknown as GainNode,
  };

  const recipe = getSensoryRecipe('quizCorrect');

  // Both enabled
  const resBoth = executeSensoryRecipe(
    recipe,
    { audioEnabled: true, hapticsEnabled: true, volume: 0.4 },
    {
      getAudioContext: () => mockCtx,
      vibrate: (p) => {
        vibrateCalls.push(p);
        return true;
      },
    },
  );
  assert.equal(resBoth.audioPlayed, true);
  assert.equal(resBoth.hapticsTriggered, true);
  assert.equal(oscStarts, 2);
  assert.equal(vibrateCalls.length, 1);

  // Audio muted, haptics on
  oscStarts = 0;
  vibrateCalls.length = 0;
  const resHapticsOnly = executeSensoryRecipe(
    recipe,
    { audioEnabled: false, hapticsEnabled: true, volume: 0.4 },
    {
      getAudioContext: () => mockCtx,
      vibrate: (p) => {
        vibrateCalls.push(p);
        return true;
      },
    },
  );
  assert.equal(resHapticsOnly.audioPlayed, false);
  assert.equal(resHapticsOnly.hapticsTriggered, true);
  assert.equal(oscStarts, 0);
  assert.equal(vibrateCalls.length, 1);

  // Both disabled
  const resOff = executeSensoryRecipe(
    recipe,
    { audioEnabled: false, hapticsEnabled: false, volume: 0.4 },
    {
      getAudioContext: () => mockCtx,
      vibrate: () => true,
    },
  );
  assert.equal(resOff.audioPlayed, false);
  assert.equal(resOff.hapticsTriggered, false);
});
