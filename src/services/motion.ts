const SHAKE_COOLDOWN_MS = 280;
const ACCEL_THRESHOLD = 7.5;
const LINEAR_LP_THRESHOLD = 6.8;
const GRAVITY_DEV_THRESHOLD = 6.5;

type MotionEventWithPermission = typeof DeviceMotionEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

export interface MotionController {
  canRequestPermission(): boolean;
  startPermissionRequestSync(): Promise<"granted" | "denied"> | null;
  isSupported(): boolean;
  attach(): void;
  resetFilter(): void;
  markShakeAccepted(): boolean;
}

export function createMotionController(
  onShake: (intensity: number) => void,
  canProcess: () => boolean
): MotionController {
  let attached = false;
  let lastTriggerAt = 0;
  let gravityLP: { x: number; y: number; z: number } | null = null;

  const getCtor = (): MotionEventWithPermission | undefined =>
    typeof DeviceMotionEvent !== "undefined"
      ? (DeviceMotionEvent as MotionEventWithPermission)
      : undefined;

  function handleMotion(event: DeviceMotionEvent): void {
    if (!canProcess()) return;

    let triggered = false;
    let measured = 0;

    const acc = event.acceleration;
    if (acc && (acc.x !== null || acc.y !== null || acc.z !== null)) {
      const mag = Math.sqrt((acc.x ?? 0) ** 2 + (acc.y ?? 0) ** 2 + (acc.z ?? 0) ** 2);
      if (mag > ACCEL_THRESHOLD) {
        triggered = true;
        measured = Math.max(measured, mag / 9.5);
      }
    }

    const accG = event.accelerationIncludingGravity;
    if (!triggered && accG && (accG.x !== null || accG.y !== null || accG.z !== null)) {
      const gx = accG.x ?? 0;
      const gy = accG.y ?? 0;
      const gz = accG.z ?? 0;

      if (!gravityLP) {
        gravityLP = { x: gx, y: gy, z: gz };
      } else {
        const alpha = 0.8;
        gravityLP.x = alpha * gravityLP.x + (1 - alpha) * gx;
        gravityLP.y = alpha * gravityLP.y + (1 - alpha) * gy;
        gravityLP.z = alpha * gravityLP.z + (1 - alpha) * gz;

        const lx = gx - gravityLP.x;
        const ly = gy - gravityLP.y;
        const lz = gz - gravityLP.z;
        const linearMag = Math.sqrt(lx * lx + ly * ly + lz * lz);
        const totalMag = Math.sqrt(gx * gx + gy * gy + gz * gz);
        const devFrom1G = Math.abs(totalMag - 9.81);

        if (linearMag > LINEAR_LP_THRESHOLD || devFrom1G > GRAVITY_DEV_THRESHOLD) {
          triggered = true;
          measured = Math.max(measured, Math.max(linearMag, devFrom1G) / 8.5);
        }
      }
    }

    if (triggered) {
      const now = performance.now();
      if (now - lastTriggerAt >= SHAKE_COOLDOWN_MS) {
        lastTriggerAt = now;
        onShake(measured || 1.0);
      }
    }
  }

  return {
    canRequestPermission(): boolean {
      const ctor = getCtor();
      return Boolean(ctor && typeof ctor.requestPermission === "function");
    },
    startPermissionRequestSync(): Promise<"granted" | "denied"> | null {
      const ctor = getCtor();
      if (!ctor || typeof ctor.requestPermission !== "function") return null;
      try {
        return ctor.requestPermission();
      } catch {
        return Promise.resolve("denied");
      }
    },
    isSupported(): boolean {
      return Boolean(getCtor());
    },
    attach(): void {
      if (attached) return;
      window.addEventListener("devicemotion", handleMotion, { passive: true });
      attached = true;
    },
    resetFilter(): void {
      gravityLP = null;
      lastTriggerAt = 0;
    },
    markShakeAccepted(): boolean {
      const now = performance.now();
      if (now - lastTriggerAt < 180) return false;
      lastTriggerAt = now;
      return true;
    }
  };
}
