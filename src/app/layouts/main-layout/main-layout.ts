import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpParams } from '@angular/common/http';
import { NotificationContainer } from '../../shared/ui-notifications/notification-container';
import { Order } from '../../shared/models/order.model';
import { DashboardSummary } from '../../shared/models/dashboard.model';
import { DashboardService } from '../../core/services/dashboard.service';
import { OrdersService } from '../../core/services/orders.service';

import { DashboardHeader } from './components/dashboard-header/dashboard-header';
import { DashboardTitleBar } from './components/dashboard-title-bar/dashboard-title-bar';
import { OrdersTable } from './components/orders-table/orders-table';
import { MainLayoutStateService } from '../../core/services/main-layout-state.service';
import { KpiSidebar } from './components/kpi-sidebar/kpi-sidebar';
import { AnalyticsSidebar } from './components/analytics-sidebar/analytics-sidebar';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-main-layout',
  imports: [
    CommonModule,
    NotificationContainer,
    DashboardHeader,
    DashboardTitleBar,
    KpiSidebar,
    OrdersTable,
    AnalyticsSidebar,
  ],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
})

export class MainLayout implements OnInit, OnDestroy {

  private dashboardService = inject(DashboardService);
  private ordersService    = inject(OrdersService);
  private mainLayoutStateService = inject(MainLayoutStateService)

  kpis   = signal<DashboardSummary | null>(null);
  allOrders = signal<Order[]>([]);
  isLoading = signal<boolean>(false);

  today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  private subs = new Subscription();

  ngOnInit(): void {
    this.loadKpis();
    this.loadAllOrders();

    // ── Dashboard refresh (after allocation etc.) ───────────────────────────
    const refreshSub = this.mainLayoutStateService.refresh$.subscribe(() => {
      this.loadKpis();
      this.loadAllOrders();
    });

    this.subs.add(refreshSub);
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  // ── Internal ──────────────────────────────────────────────────────────────
  private loadAllOrders(): void {
    this.isLoading.set(true);
    // Fetch all orders with a large page size (adjust if needed; assumes backend allows large sizes)
    // If backend enforces max size, you may need to fetch multiple pages in a loop
    const params = new HttpParams()
      .set('page', '0')
      .set('size', '100000'); // Large number to fetch all

    this.ordersService.getOrders("", params).subscribe({
      next: (res: any) => {
        const page = res.data as {
          content:       any[];
          totalElements: number;
          totalPages:    number;
        };
        this.allOrders.set(
          page.content.map((o: any) => ({ id: o.orderNumber, ...o }))
        );
        this.isLoading.set(false);
      },
      error: () => { this.isLoading.set(false); },
    });
  }

  private loadKpis(): void {
    this.dashboardService.getSummary().subscribe((res: any) => {
      this.kpis.set(res.data);
    });
  }
}


