import { Component, computed, input } from '@angular/core';

/** Mini-courbe SVG (sans librairie). */
@Component({
  selector: 'app-sparkline',
  template: `
    <svg [attr.width]="width()" [attr.height]="height()" [attr.viewBox]="'0 0 ' + width() + ' ' + height()">
      <polyline [attr.points]="points()" fill="none" [attr.stroke]="color()" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
    </svg>`,
})
export class Sparkline {
  values = input<number[]>([]);
  color = input('#0d8a8a');
  width = input(160);
  height = input(36);

  points = computed(() => {
    const v = this.values().filter((x) => x != null);
    if (v.length < 2) return '';
    const min = Math.min(...v), max = Math.max(...v), span = max - min || 1;
    const w = this.width(), h = this.height(), pad = 3;
    return v.map((x, i) => `${(i / (v.length - 1)) * (w - 2 * pad) + pad},${h - pad - ((x - min) / span) * (h - 2 * pad)}`).join(' ');
  });
}
