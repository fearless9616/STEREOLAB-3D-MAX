export interface CameraSyncPose {
  position: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
  sourceId: string;
  version: number;
}

export type CameraSyncListener = (pose: CameraSyncPose) => void;

export interface StereoCameraSyncBus {
  subscribe: (listener: CameraSyncListener) => () => void;
  emit: (pose: Omit<CameraSyncPose, 'version'>) => void;
  getLastPose: () => CameraSyncPose | null;
}

/**
 * Zero-React-re-render imperative camera sync bus for concurrent 3D viewports.
 * Emits camera poses directly between Three.js OrbitControls instances at 60-120Hz
 * without triggering React reconciliation or state updates.
 */
export function createStereoCameraSyncBus(): StereoCameraSyncBus {
  const listeners = new Set<CameraSyncListener>();
  let version = 0;
  let lastPose: CameraSyncPose | null = null;

  return {
    subscribe(listener: CameraSyncListener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emit(pose: Omit<CameraSyncPose, 'version'>) {
      version += 1;
      const stamped: CameraSyncPose = {
        position: [pose.position[0], pose.position[1], pose.position[2]],
        target: [pose.target[0], pose.target[1], pose.target[2]],
        up: [pose.up[0], pose.up[1], pose.up[2]],
        sourceId: pose.sourceId,
        version,
      };
      lastPose = stamped;
      listeners.forEach((listener) => {
        listener(stamped);
      });
    },
    getLastPose() {
      return lastPose;
    },
  };
}
