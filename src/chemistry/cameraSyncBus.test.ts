import test from 'node:test';
import assert from 'node:assert/strict';
import { createStereoCameraSyncBus, type CameraSyncPose } from './cameraSyncBus';

test('cameraSyncBus delivers stamped poses synchronously and increments version', () => {
  const bus = createStereoCameraSyncBus();
  const received: CameraSyncPose[] = [];
  const unsub = bus.subscribe((pose) => received.push(pose));

  assert.equal(bus.getLastPose(), null);

  bus.emit({
    position: [1, 2, 3],
    target: [0, 0, 0],
    up: [0, 1, 0],
    sourceId: 'left',
  });

  assert.equal(received.length, 1);
  assert.equal(received[0].version, 1);
  assert.equal(received[0].sourceId, 'left');
  assert.deepEqual(received[0].position, [1, 2, 3]);
  assert.deepEqual(bus.getLastPose(), received[0]);

  unsub();
  bus.emit({
    position: [4, 5, 6],
    target: [0, 1, 0],
    up: [0, 1, 0],
    sourceId: 'right',
  });

  // Unsubscribed listener does not receive further poses
  assert.equal(received.length, 1);
  assert.equal(bus.getLastPose()?.version, 2);
  assert.equal(bus.getLastPose()?.sourceId, 'right');
});

test('cameraSyncBus clones pose arrays so external mutation cannot corrupt lastPose', () => {
  const bus = createStereoCameraSyncBus();
  const pos: [number, number, number] = [2, 3, 4];
  bus.emit({
    position: pos,
    target: [0, 0, 0],
    up: [0, 1, 0],
    sourceId: 'left',
  });
  pos[0] = 999;
  assert.deepEqual(bus.getLastPose()?.position, [2, 3, 4]);
});
