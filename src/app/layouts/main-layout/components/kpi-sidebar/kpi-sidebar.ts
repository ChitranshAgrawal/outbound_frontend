import { Component, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardSummary } from '../../../../shared/models/dashboard.model';
import { KpiStrip } from '../kpi-strip/kpi-strip';

@Component({
  selector: 'app-kpi-sidebar',
  imports: [
    CommonModule,
    KpiStrip,
  ],
  templateUrl: './kpi-sidebar.html',
  styleUrl: './kpi-sidebar.scss',
})
export class KpiSidebar {
  kpis = input<DashboardSummary | null>(null);
  open = signal(false);

  toggle(): void { this.open.update(v => !v); }
  close():  void { this.open.set(false); }
}



