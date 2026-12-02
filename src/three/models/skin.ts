import * as THREE from "three";

/**
 * Paints the outer skin of a body of revolution: colour on one canvas and a
 * data map on another (R = height, G = roughness, B = metalness).
 *
 * Coordinates are (u, v): u runs once around the body, v runs from the tail
 * (0) to the nose (1). `ppu` is pixels per scene unit, so text sizes can be
 * given in scene units.
 */
export class SkinPainter {
  private c: CanvasRenderingContext2D;
  private d: CanvasRenderingContext2D;
  private cEl: HTMLCanvasElement;
  private dEl: HTMLCanvasElement;

  constructor(
    readonly W: number,
    readonly H: number,
    readonly ppu: number,
    base: string,
    data = "rgb(128,125,70)",
  ) {
    const make = () => {
      const el = document.createElement("canvas");
      el.width = W;
      el.height = H;
      return [el, el.getContext("2d")!] as const;
    };
    [this.cEl, this.c] = make();
    [this.dEl, this.d] = make();
    this.c.fillStyle = base;
    this.c.fillRect(0, 0, W, H);
    this.d.fillStyle = data;
    this.d.fillRect(0, 0, W, H);
  }

  X = (u: number) => u * this.W;
  Y = (v: number) => (1 - v) * this.H;

  private both(col: string, data: string, fn: (g: CanvasRenderingContext2D) => void) {
    this.c.fillStyle = this.c.strokeStyle = col;
    fn(this.c);
    this.d.fillStyle = this.d.strokeStyle = data;
    fn(this.d);
  }

  /** Full-circumference painted band between two stations. */
  band(v0: number, v1: number, col: string, data?: string) {
    const y = this.Y(v1);
    const h = this.Y(v0) - y;
    this.c.fillStyle = col;
    this.c.fillRect(0, y, this.W, h);
    if (data) {
      this.d.fillStyle = data;
      this.d.fillRect(0, y, this.W, h);
    }
  }

  /** Lengthwise streaks so the paint is not perfectly uniform. */
  brush(count: number) {
    for (let i = 0; i < count; i++) {
      this.c.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "0,0,0"},${0.012 + Math.random() * 0.022})`;
      this.c.fillRect(Math.random() * this.W, Math.random() * this.H, 1 + Math.random() * 2, 40 + Math.random() * 300);
    }
  }

  /** Section joint: a recessed line all the way round. */
  joint(v: number) {
    this.both("#0e0f12", "rgb(40,150,40)", (g) => g.fillRect(0, this.Y(v) - 2.5, this.W, 5));
    this.c.fillStyle = "rgba(255,255,255,0.08)";
    this.c.fillRect(0, this.Y(v) + 2.5, this.W, 1.5);
  }

  screw(u: number, v: number, r = 8) {
    const x = this.X(u);
    const y = this.Y(v);
    this.both("#8a8d94", "rgb(170,70,255)", (g) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    });
    this.both("#1a1b1f", "rgb(60,140,255)", (g) => {
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(x - r * 0.6, y);
      g.lineTo(x + r * 0.6, y);
      g.moveTo(x, y - r * 0.6);
      g.lineTo(x, y + r * 0.6);
      g.stroke();
    });
  }

  screwRing(v: number, n: number, r = 8, phase = 0.5) {
    for (let i = 0; i < n; i++) this.screw((i + phase) / n, v, r);
  }

  /** Filled patch, e.g. a window or data plate. */
  patch(u0: number, u1: number, v0: number, v1: number, col: string, data = "rgb(128,60,120)") {
    this.both(col, data, (g) => g.fillRect(this.X(u0), this.Y(v1), this.X(u1) - this.X(u0), this.Y(v0) - this.Y(v1)));
  }

  /** Outlined panel, e.g. an access hatch. */
  frame(u0: number, u1: number, v0: number, v1: number, lw = 4) {
    this.both("#0e0f12", "rgb(40,150,40)", (g) => {
      g.lineWidth = lw;
      g.strokeRect(this.X(u0), this.Y(v1), this.X(u1) - this.X(u0), this.Y(v0) - this.Y(v1));
    });
  }

  /** `cap` is the letter height in scene units. `along` runs the text tail-to-nose. */
  text(s: string, u: number, v: number, cap: number, o: { along?: boolean; col?: string } = {}) {
    this.both(o.col ?? "#15161a", "rgb(132,150,40)", (g) => {
      g.save();
      g.translate(this.X(u), this.Y(v));
      if (o.along) g.rotate(-Math.PI / 2);
      g.font = `700 ${(cap * this.ppu) / 0.72}px "Arial Narrow", Arial, Helvetica, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(s, 0, 0);
      g.restore();
    });
  }

  /** Diagonal warning stripes all the way round. */
  hazard(v0: number, v1: number, a = "#d4a81f", b = "#15161a") {
    const c = this.c;
    const y = this.Y(v1);
    const h = this.Y(v0) - y;
    c.save();
    c.beginPath();
    c.rect(0, y, this.W, h);
    c.clip();
    c.fillStyle = a;
    c.fillRect(0, y, this.W, h);
    c.fillStyle = b;
    for (let x = -h; x < this.W + h; x += h * 1.6) {
      c.beginPath();
      c.moveTo(x, y + h);
      c.lineTo(x + h * 0.8, y + h);
      c.lineTo(x + h * 1.8, y);
      c.lineTo(x + h, y);
      c.fill();
    }
    c.restore();
  }

  textures() {
    const map = new THREE.CanvasTexture(this.cEl);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const data = new THREE.CanvasTexture(this.dEl);
    data.anisotropy = 8;
    return { map, data };
  }
}
