export interface GamepadInputSnapshot {
  connected: boolean;
  label: string;
  moveX: number;
  moveY: number;
  flapPressed: boolean;
  playPressed: boolean;
  pausePressed: boolean;
  backPressed: boolean;
}

export interface GamepadCallbacks {
  onStatusChange?: (connected: boolean, label: string) => void;
  onMove?: (moveX: number, moveY: number) => void;
  onFlap?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onBack?: () => void;
}

const DEADZONE = 0.2;

function applyDeadzone(val: number): number {
  if (!Number.isFinite(val)) return 0;
  if (Math.abs(val) < DEADZONE) return 0;
  const sign = val < 0 ? -1 : 1;
  return sign * Math.min(1, (Math.abs(val) - DEADZONE) / (1 - DEADZONE));
}

function simplifyPadName(rawId: string): string {
  const id = rawId.toLowerCase();
  if (id.includes('dualsense') || id.includes('054c')) return 'PlayStation';
  if (id.includes('dualshock')) return 'DualShock';
  if (id.includes('xbox') || id.includes('xinput') || id.includes('045e')) return 'Xbox';
  if (id.includes('nintendo') || id.includes('switch') || id.includes('057e')) return 'Switch';
  const cleaned = rawId.replace(/\(.*?\)/g, '').trim();
  return cleaned ? cleaned.slice(0, 18) : 'Controle';
}

export class GamepadManager {
  private rafId: number | null = null;
  private callbacks: GamepadCallbacks;
  private connected = false;
  private label = '';
  private lastMoveX = 0;
  private lastMoveY = 0;
  private prevFlap = false;
  private prevPause = false;
  private prevBack = false;
  private prevPlay = false;

  constructor(callbacks: GamepadCallbacks) {
    this.callbacks = callbacks;
    if (typeof window !== 'undefined') {
      window.addEventListener('gamepadconnected', this.handleConnect);
      window.addEventListener('gamepaddisconnected', this.handleDisconnect);
      this.poll();
    }
  }

  public setCallbacks(callbacks: GamepadCallbacks): void {
    this.callbacks = callbacks;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public getLabel(): string {
    return this.label;
  }

  private handleConnect = (e: GamepadEvent): void => {
    this.connected = true;
    this.label = simplifyPadName(e.gamepad.id);
    this.callbacks.onStatusChange?.(true, this.label);
  };

  private handleDisconnect = (): void => {
    const stillConnected = this.getActiveGamepad();
    if (!stillConnected) {
      this.connected = false;
      this.label = '';
      this.emitMoveIfChanged(0, 0);
      this.callbacks.onStatusChange?.(false, '');
    }
  };

  private getActiveGamepad(): Gamepad | null {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    try {
      const pads = navigator.getGamepads();
      for (let i = 0; i < pads.length; i += 1) {
        const p = pads[i];
        if (p && p.connected) return p;
      }
    } catch {
      return null;
    }
    return null;
  }

  private emitMoveIfChanged(mx: number, my: number): void {
    const rx = Math.abs(mx) < 0.04 ? 0 : Math.round(mx * 20) / 20;
    const ry = Math.abs(my) < 0.04 ? 0 : Math.round(my * 20) / 20;
    if (rx !== this.lastMoveX || ry !== this.lastMoveY) {
      this.lastMoveX = rx;
      this.lastMoveY = ry;
      this.callbacks.onMove?.(rx, ry);
    }
  }

  private poll = (): void => {
    const pad = this.getActiveGamepad();
    if (pad) {
      if (!this.connected) {
        this.connected = true;
        this.label = simplifyPadName(pad.id);
        this.callbacks.onStatusChange?.(true, this.label);
      }

      const btn = (idx: number): boolean => Boolean(pad.buttons[idx]?.pressed);

      // Left stick + D-pad horizontal & vertical
      let moveX = applyDeadzone(pad.axes[0] ?? 0);
      let moveY = -applyDeadzone(pad.axes[1] ?? 0); // Up stick = positive world Y

      if (btn(14)) moveX = -1; // D-pad Left
      else if (btn(15)) moveX = 1; // D-pad Right
      if (btn(12)) moveY = 1; // D-pad Up
      else if (btn(13)) moveY = -1; // D-pad Down

      this.emitMoveIfChanged(moveX, moveY);

      // Standard console mapping (Xbox / PlayStation / Switch):
      // A/Cross (0), X/Square (2), Y/Triangle (3), LB (4), RB (5), LT (6), RT (7)
      const flapDown = btn(0) || btn(2) || btn(3) || btn(4) || btn(5) || btn(6) || btn(7);
      const backDown = btn(1); // B / Circle
      const pauseDown = btn(9) || btn(8); // Start / Options / Share / Select
      const playDown = btn(0) || btn(9);

      if (flapDown && !this.prevFlap) {
        this.callbacks.onFlap?.();
      }
      if (playDown && !this.prevPlay) {
        this.callbacks.onPlay?.();
      }
      if (pauseDown && !this.prevPause) {
        this.callbacks.onPause?.();
      }
      if (backDown && !this.prevBack) {
        this.callbacks.onBack?.();
      }

      this.prevFlap = flapDown;
      this.prevPause = pauseDown;
      this.prevBack = backDown;
      this.prevPlay = playDown;
    } else if (this.connected) {
      this.connected = false;
      this.label = '';
      this.emitMoveIfChanged(0, 0);
      this.prevFlap = false;
      this.prevPause = false;
      this.prevBack = false;
      this.prevPlay = false;
      this.callbacks.onStatusChange?.(false, '');
    }

    this.rafId = window.requestAnimationFrame(this.poll);
  };

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('gamepadconnected', this.handleConnect);
      window.removeEventListener('gamepaddisconnected', this.handleDisconnect);
    }
  }
}
