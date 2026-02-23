import { Component, input, computed } from '@angular/core';
import { DashboardSummary } from '../../../../shared/models/dashboard.model';
import { KpiCard, KpiCardConfig } from '../kpi-card/kpi-card';

@Component({
  selector: 'app-kpi-strip',
  imports: [KpiCard],
  templateUrl: './kpi-strip.html',
  styleUrl: './kpi-strip.scss',
})
export class KpiStrip {

  kpis = input<DashboardSummary | null>(null);
  vertical = input<boolean>(false);

  cards = computed<KpiCardConfig[]>(() => {
    const k = this.kpis();
    const total     = k?.totalOrders     ?? 0;
    const completed = k?.completedOrders ?? 0;
    const rate      = total > 0 ? Math.round((completed / total) * 100) : 0;

    return [
      {
        label:       'Total Orders',
        value:       String(k?.totalOrders ?? '—'),
        badge:       'Orders',
        badgeClass:  'text-blue-600 bg-blue-50',
        iconColor:   'text-blue-500',
        iconBg:      'bg-blue-50',
        iconHoverBg: 'group-hover:bg-blue-500',
        borderHover: 'hover:border-blue-300 hover:shadow-blue-100/60',
        svgPath:     'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 10V7',
      },
      {
        label:       'Pending Orders',
        value:       String(k?.pendingOrders ?? '—'),
        badge:       'Pending',
        badgeClass:  'text-amber-600 bg-amber-50',
        iconColor:   'text-amber-500',
        iconBg:      'bg-amber-50',
        iconHoverBg: 'group-hover:bg-amber-400',
        borderHover: 'hover:border-amber-300 hover:shadow-amber-50',
        svgPath:     'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
      },
      {
        label:       'Partially Completed',
        value:       String(k?.partialOrders ?? '—'),
        badge:       'Partial',
        badgeClass:  'text-blue-600 bg-blue-50',
        iconColor:   'text-blue-500',
        iconBg:      'bg-blue-50',
        iconHoverBg: 'group-hover:bg-blue-500',
        borderHover: 'hover:border-blue-300 hover:shadow-blue-100/60',
        svgPath:     'M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2',
      },
      {
        label:       'Completed Orders',
        value:       String(k?.completedOrders ?? '—'),
        badge:       'Completed',
        badgeClass:  'text-emerald-600 bg-emerald-50',
        iconColor:   'text-emerald-500',
        iconBg:      'bg-emerald-50',
        iconHoverBg: 'group-hover:bg-emerald-500',
        borderHover: 'hover:border-emerald-300 hover:shadow-emerald-50',
        svgPath:     'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
      },
      {
        label:       'Total Allocated Qty',
        value:       String(k?.totalAllocatedQuantity ?? '—'),
        badge:       'Allocated',
        badgeClass:  'text-gray-500 bg-gray-50',
        iconColor:   'text-gray-400',
        iconBg:      'bg-gray-50',
        iconHoverBg: 'group-hover:bg-gray-400',
        borderHover: 'hover:border-gray-200 hover:shadow-gray-50',
        svgPath:     'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
      },
      {
        label:        'Fulfillment Rate',
        value:        rate + '%',
        badge:        'Goal 95%',
        badgeClass:   'text-white/80 bg-white/15',
        isAccent:     true,
        progressValue: rate,
      },
    ];
  });

}





