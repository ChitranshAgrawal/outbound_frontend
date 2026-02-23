import { Component, input } from '@angular/core';

export interface KpiCardConfig {
  label:         string;
  value:         string;
  badge:         string;
  badgeClass:    string;
  // Standard card fields (omit for accent/fulfillment card)
  iconColor?:    string;
  iconBg?:       string;
  iconHoverBg?:  string;
  borderHover?:  string;
  svgPath?:      string;
  // Accent (fulfillment) card
  isAccent?:     boolean;
  progressValue?: number;
}

@Component({
  selector: 'app-kpi-card',
  imports: [],
  templateUrl: './kpi-card.html',
  styleUrl: './kpi-card.scss',
})
export class KpiCard {
  config = input.required<KpiCardConfig>();
  compact = input<boolean>(false);
}

