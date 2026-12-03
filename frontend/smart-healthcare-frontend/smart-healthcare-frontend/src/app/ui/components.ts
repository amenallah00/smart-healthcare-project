import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { ToastService } from '../core/toast.service';
import { hue, initials } from '../core/util';

// ---------------------------------------------------------------- Icon (jeu d'icones SVG, style "feather")
const P: Record<string, string> = {
  home: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>',
  alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  heart: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  chevron: '<polyline points="9 18 15 12 9 6"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  play: '<polygon points="5 3 19 12 5 21 5 3"/>',
  temp: '<path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/>',
  drop: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  print: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
  list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  pill: '<path d="M10.5 20.5 3.5 13.5a4.95 4.95 0 0 1 7-7l7 7a4.95 4.95 0 0 1-7 7z"/><line x1="8.5" y1="8.5" x2="15.5" y2="15.5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
};

@Component({
  selector: 'app-icon',
  template: `<svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" [innerHTML]="html()"></svg>`,
  host: { style: 'display:inline-flex;line-height:0' },
})
export class Icon {
  name = input.required<string>();
  size = input(18);
  private san = inject(DomSanitizer);
  html = computed(() => this.san.bypassSecurityTrustHtml(P[this.name()] ?? ''));
}

// ---------------------------------------------------------------- Avatar
@Component({
  selector: 'app-avatar',
  template: `<span class="avatar" [style.width.px]="size()" [style.height.px]="size()" [style.font-size.px]="size() * 0.38" [style.background]="bg()">{{ ini() }}</span>`,
  host: { style: 'display:inline-flex' },
})
export class Avatar {
  name = input('');
  size = input(40);
  ini = computed(() => initials(this.name()));
  bg = computed(() => {
    const palette = [
      'linear-gradient(135deg, #0c0c0f, #d97706)',
      'linear-gradient(135deg, #f59e0b, #ea580c)',
      'linear-gradient(135deg, #18181b, #b45309)',
      'linear-gradient(135deg, #ea580c, #c2410c)',
      'linear-gradient(135deg, #d97706, #92400e)',
    ];
    return palette[hue(this.name()) % palette.length];
  });
}

// ---------------------------------------------------------------- Overlay (tiroir lateral ou modale)
@Component({
  selector: 'app-overlay',
  imports: [Icon],
  template: `
    @if (open()) {
      <div class="ov-backdrop" (click)="closed.emit()"></div>
      <div class="ov-panel" [class.drawer]="kind() === 'drawer'" [class.modal]="kind() === 'modal'" role="dialog" aria-modal="true">
        <button class="ov-x" (click)="closed.emit()" aria-label="Fermer"><app-icon name="x" /></button>
        <ng-content />
      </div>
    }`,
  host: { '(document:keydown.escape)': 'onEsc()' },
})
export class Overlay {
  open = input(false);
  kind = input<'drawer' | 'modal'>('drawer');
  closed = output<void>();
  onEsc(): void { if (this.open()) this.closed.emit(); }
}

// ---------------------------------------------------------------- Toasts
@Component({
  selector: 'app-toast-host',
  imports: [Icon],
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast {{ t.kind }}" (click)="toast.dismiss(t.id)">
          <app-icon [name]="t.kind === 'success' ? 'check' : t.kind === 'info' ? 'bell' : 'alert'" [size]="20" />
          <div><b>{{ t.title }}</b>@if (t.message) { <span class="muted small">{{ t.message }}</span> }</div>
        </div>
      }
    </div>`,
})
export class ToastHost { toast = inject(ToastService); }

// ---------------------------------------------------------------- Compteur anime
@Component({ selector: 'app-count', template: `{{ shown() }}` })
export class CountUp {
  value = input(0);
  shown = signal(0);
  private raf = 0;
  constructor() {
    effect(() => {
      const target = this.value();
      const from = this.shown();
      const t0 = performance.now();
      cancelAnimationFrame(this.raf);
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 700);
        this.shown.set(Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3))));
        if (k < 1) this.raf = requestAnimationFrame(step);
      };
      this.raf = requestAnimationFrame(step);
    });
  }
}

// ---------------------------------------------------------------- Donut interactif
export interface Segment { label: string; value: number; color: string; }

@Component({
  selector: 'app-donut',
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" [attr.viewBox]="'0 0 ' + size() + ' ' + size()">
      <circle [attr.cx]="c()" [attr.cy]="c()" [attr.r]="r()" fill="none" stroke="var(--border)" [attr.stroke-width]="thick()" />
      @for (a of arcs(); track a.label; let i = $index) {
        <circle [attr.cx]="c()" [attr.cy]="c()" [attr.r]="r()" fill="none" [attr.stroke]="a.color"
                [attr.stroke-width]="hover() === i ? thick() + 6 : thick()" [attr.stroke-dasharray]="a.len + ' ' + (circ() - a.len)"
                [attr.stroke-dashoffset]="-a.offset" [attr.transform]="'rotate(-90 ' + c() + ' ' + c() + ')'"
                style="transition: stroke-width .15s, stroke-dasharray .5s; cursor: pointer"
                (mouseenter)="hover.set(i)" (mouseleave)="hover.set(-1)" />
      }
      <text [attr.x]="c()" [attr.y]="c() - 2" text-anchor="middle" font-size="26" font-weight="800" fill="var(--text)">{{ hover() >= 0 ? segments()[hover()].value : total() }}</text>
      <text [attr.x]="c()" [attr.y]="c() + 16" text-anchor="middle" font-size="11" fill="var(--muted)">{{ hover() >= 0 ? segments()[hover()].label : centerLabel() }}</text>
    </svg>`,
  host: { style: 'display:inline-flex' },
})
export class Donut {
  segments = input<Segment[]>([]);
  size = input(170);
  thick = input(22);
  centerLabel = input('total');
  hover = signal(-1);
  c = computed(() => this.size() / 2);
  r = computed(() => (this.size() - this.thick() - 8) / 2);
  circ = computed(() => 2 * Math.PI * this.r());
  total = computed(() => this.segments().reduce((s, x) => s + x.value, 0));
  arcs = computed(() => {
    let off = 0;
    const tot = this.total() || 1;
    return this.segments().map((s) => {
      const len = (s.value / tot) * this.circ();
      const a = { label: s.label, color: s.color, len, offset: off };
      off += len;
      return a;
    });
  });
}

// ---------------------------------------------------------------- Anneau de pourcentage
@Component({
  selector: 'app-gauge',
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" [attr.viewBox]="'0 0 ' + size() + ' ' + size()">
      <circle [attr.cx]="size() / 2" [attr.cy]="size() / 2" [attr.r]="r()" fill="none" stroke="var(--border)" stroke-width="12" />
      <circle [attr.cx]="size() / 2" [attr.cy]="size() / 2" [attr.r]="r()" fill="none" [attr.stroke]="color()" stroke-width="12" stroke-linecap="round"
              [attr.stroke-dasharray]="circ() + ' ' + circ()" [attr.stroke-dashoffset]="circ() * (1 - clamped() / 100)"
              [attr.transform]="'rotate(-90 ' + size() / 2 + ' ' + size() / 2 + ')'" style="transition: stroke-dashoffset .9s cubic-bezier(.2,.8,.2,1)" />
      <text [attr.x]="size() / 2" [attr.y]="size() / 2 + 2" text-anchor="middle" font-size="26" font-weight="800" fill="var(--text)">{{ clamped() }}%</text>
      <text [attr.x]="size() / 2" [attr.y]="size() / 2 + 20" text-anchor="middle" font-size="11" fill="var(--muted)">{{ label() }}</text>
    </svg>`,
  host: { style: 'display:inline-flex' },
})
export class Gauge {
  value = input(0);
  color = input('var(--primary)');
  label = input('');
  size = input(130);
  r = computed(() => (this.size() - 20) / 2);
  circ = computed(() => 2 * Math.PI * this.r());
  clamped = computed(() => Math.max(0, Math.min(100, Math.round(this.value()))));
}

// ---------------------------------------------------------------- Courbe interactive (survol = valeur exacte)
@Component({
  selector: 'app-line-chart',
  template: `
    <svg class="lc" [attr.viewBox]="'0 0 ' + W + ' ' + height()" width="100%" (mousemove)="onMove($event)" (mouseleave)="hover.set(-1)" style="display:block">
      <defs>
        <linearGradient [attr.id]="gid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" [attr.stop-color]="color()" stop-opacity=".35" /><stop offset="100%" [attr.stop-color]="color()" stop-opacity="0" />
        </linearGradient>
      </defs>
      @for (t of ticks(); track t.y) {
        <line [attr.x1]="L" [attr.x2]="W - 8" [attr.y1]="t.y" [attr.y2]="t.y" stroke="var(--border)" stroke-dasharray="3 4" />
        <text [attr.x]="L - 6" [attr.y]="t.y + 4" text-anchor="end" font-size="10" fill="var(--muted)">{{ t.label }}</text>
      }
      @if (refLine() !== null) {
        <line [attr.x1]="L" [attr.x2]="W - 8" [attr.y1]="refY()" [attr.y2]="refY()" stroke="var(--danger)" stroke-dasharray="5 4" opacity=".7" />
      }
      @if (area()) { <path [attr.d]="area()" [attr.fill]="'url(#' + gid + ')'" /> }
      @if (line()) { <path [attr.d]="line()" fill="none" [attr.stroke]="color()" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" /> }
      @if (hover() >= 0 && pts()[hover()]; as p) {
        <line [attr.x1]="p.x" [attr.x2]="p.x" [attr.y1]="T" [attr.y2]="height() - B" stroke="var(--muted)" stroke-dasharray="3 3" />
        <circle [attr.cx]="p.x" [attr.cy]="p.y" r="5" [attr.fill]="color()" stroke="var(--surface)" stroke-width="2" />
        <g [attr.transform]="'translate(' + tipX(p.x) + ',' + (T + 2) + ')'">
          <rect width="104" height="38" rx="8" fill="var(--text)" opacity=".92" />
          <text x="52" y="16" text-anchor="middle" font-size="13" font-weight="700" fill="var(--surface)">{{ p.v }} {{ unit() }}</text>
          <text x="52" y="31" text-anchor="middle" font-size="10" fill="var(--surface)" opacity=".75">{{ labels()[hover()] }}</text>
        </g>
      } @else if (pts().length === 0) {
        <text [attr.x]="W / 2" [attr.y]="height() / 2" text-anchor="middle" font-size="12" fill="var(--muted)">Pas de données</text>
      }
    </svg>`,
})
export class LineChart {
  readonly W = 600; readonly L = 38; readonly T = 8; readonly B = 20;
  values = input<(number | null)[]>([]);
  labels = input<string[]>([]);
  color = input('#0e9aa7');
  height = input(150);
  unit = input('');
  refLine = input<number | null>(null);
  hover = signal(-1);
  gid = 'g' + Math.random().toString(36).slice(2, 8);

  private nums = computed(() => this.values().filter((v): v is number => v !== null && v !== undefined));
  private lo = computed(() => { const n = this.nums(); if (!n.length) return 0; const m = Math.min(...n, this.refLine() ?? Infinity); return Math.floor(m - (Math.max(...n) - m) * 0.1 - 1); });
  private hi = computed(() => { const n = this.nums(); if (!n.length) return 1; const m = Math.max(...n, this.refLine() ?? -Infinity); return Math.ceil(m + (m - Math.min(...n)) * 0.1 + 1); });
  private y = (v: number) => { const h = this.height() - this.T - this.B; return this.T + h - ((v - this.lo()) / ((this.hi() - this.lo()) || 1)) * h; };

  pts = computed(() => {
    const vals = this.values();
    const n = vals.length;
    const w = this.W - this.L - 8;
    return vals.map((v, i) => (v === null || v === undefined ? null : { x: this.L + (n === 1 ? w / 2 : (i / (n - 1)) * w), y: this.y(v), v, i }))
      .filter((p): p is { x: number; y: number; v: number; i: number } => p !== null);
  });
  line = computed(() => this.pts().map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
  area = computed(() => { const p = this.pts(); return p.length < 2 ? '' : `${this.line()} L${p[p.length - 1].x},${this.height() - this.B} L${p[0].x},${this.height() - this.B} Z`; });
  ticks = computed(() => [0, 0.5, 1].map((k) => { const v = this.lo() + (this.hi() - this.lo()) * k; return { y: this.y(v), label: Math.round(v) }; }));
  refY = computed(() => this.y(this.refLine() ?? 0));
  tipX(x: number): number { return Math.min(Math.max(x - 52, this.L), this.W - 112); }

  onMove(ev: MouseEvent): void {
    const el = ev.currentTarget as SVGElement;
    const rect = el.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * this.W;
    const p = this.pts();
    if (!p.length) return;
    let best = 0;
    for (let i = 1; i < p.length; i++) if (Math.abs(p[i].x - x) < Math.abs(p[best].x - x)) best = i;
    this.hover.set(best);
  }
}

export const UI = [Icon, Avatar, Overlay, ToastHost, CountUp, Donut, Gauge, LineChart] as const;
