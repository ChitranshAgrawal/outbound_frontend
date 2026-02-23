import { Component, input, output, signal, computed, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Order } from '../../../../shared/models/order.model';
import { TablePagination } from '../table-pagination/table-pagination';
import { OrderDetailModal } from '../order-detail-modal/order-detail-modal';
import { AllocationProgressModal } from '../allocation-progress-modal/allocation-progress-modal';
import { BulkAllocationModal, BulkOrderItem } from '../bulk-allocation-modal/bulk-allocation-modal';
import { ToastContainer } from '../toast-container/toast-container';
import { AllocationService, AllocationStep, AllocationError, BulkAllocationApiResponse } from '../../../../core/services/allocation.service';
import { ToastService } from '../../../../core/services/toast.service';
import { MainLayoutStateService } from '../../../../core/services/main-layout-state.service';

/** Emitted whenever page / size / filters change — parent fetches fresh data */
export interface OrderTableQuery {
  page:        number;   // 1-based for UI; parent converts to 0-based for backend
  size:        number;
  status:      string;   // '' | 'PENDING' | 'PARTIAL' | 'COMPLETED'
  dateFilter:  string;   // '' | 'today' | 'thisWeek' | 'thisMonth' | 'custom'
  dateFrom:    string;   // ISO date yyyy-MM-dd for custom range start
  dateTo:      string;   // ISO date yyyy-MM-dd for custom range end
  search:      string;   // free-text — parent may ignore; used for local highlight
}

@Component({
  selector: 'app-orders-table',
  imports: [
    FormsModule,
    CommonModule,
    TablePagination,
    OrderDetailModal,
    AllocationProgressModal,
    BulkAllocationModal,
    ToastContainer,
  ],
  templateUrl: './orders-table.html',
})
export class OrdersTable {

  private allocationService = inject(AllocationService);
  private toastService      = inject(ToastService);
  private mainLayoutState   = inject(MainLayoutStateService);

  // ── Data inputs (fed by MainLayout from backend response) ─────────────────
  /** Full list of all orders fetched from the backend */
  allOrders      = input<Order[]>([]);
  /** Whether an API call is in progress (shows skeleton/loading state) */
  isLoading      = input<boolean>(false);

  // ── Filters (all client-side now) ─────────────────────────────────────────
  searchQuery      = signal('');    // client-side free-text search
  statusFilter     = signal('');    // '' | 'PENDING' | 'PARTIAL' | 'COMPLETED'
  dateFilter       = signal('');    // '' | 'today' | 'thisWeek' | 'thisMonth' | 'custom'
  dateFrom         = signal('');
  dateTo           = signal('');
  showFilterPanel  = signal(false);

  // ── Pagination state (fully client-side) ──────────────────────────────────
  currentPage = signal(1);   // 1-based for display
  pageSize    = signal(10);

  // ── Derived pagination values (from filtered data) ────────────────────────
  totalPages = computed(() => Math.max(1, Math.ceil(this.filteredOrders().length / this.pageSize())));

  pageStart = computed(() => {
    if (this.filteredOrders().length === 0) return 0;
    return (this.currentPage() - 1) * this.pageSize() + 1;
  });

  pageEnd = computed(() =>
    Math.min(this.currentPage() * this.pageSize(), this.filteredOrders().length)
  );

  /**
   * Client-side filtered orders based on all filters: search, status, date range.
   */
  filteredOrders = computed(() => {
    let orders = this.allOrders();

    // Apply status filter
    if (this.statusFilter()) {
      orders = orders.filter(o => o.status === this.statusFilter());
    }

    // Apply date filter
    const { from, to } = this.resolveDateRange(this.dateFilter(), this.dateFrom(), this.dateTo());
    if (from && to) {
      orders = orders.filter(o => {
        const createdAt = new Date(o.createdAt);
        return createdAt >= from && createdAt <= to;
      });
    }

    // Apply search filter
    const q = this.searchQuery().toLowerCase().trim();
    if (q) {
      orders = orders.filter(o =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.skuCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q)
      );
    }

    return orders;
  });

  /** The rows shown in the table — client-side paginated slice */
  pagedOrders = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    const end = start + this.pageSize();
    return this.filteredOrders().slice(start, end);
  });

  // ── Active filter pills ───────────────────────────────────────────────────
  readonly STATUS_LABELS: Record<string, string> = {
    PENDING: 'Pending', PARTIAL: 'Partial', COMPLETED: 'Completed',
  };

  readonly DATE_LABELS: Record<string, string> = {
    today: 'Today', thisWeek: 'This Week', thisMonth: 'This Month', custom: 'Custom Range',
  };

  activeFilters = computed(() => {
    const pills: { key: string; label: string; clear: () => void }[] = [];

    if (this.statusFilter())
      pills.push({
        key:   'status',
        label: `Status: ${this.STATUS_LABELS[this.statusFilter()] ?? this.statusFilter()}`,
        clear: () => { this.statusFilter.set(''); this.currentPage.set(1); },
      });

    if (this.dateFilter()) {
      const lbl = this.dateFilter() === 'custom' && this.dateFrom() && this.dateTo()
        ? `${this.dateFrom()} → ${this.dateTo()}`
        : this.DATE_LABELS[this.dateFilter()] ?? this.dateFilter();
      pills.push({
        key:   'date',
        label: `Date: ${lbl}`,
        clear: () => { this.dateFilter.set(''); this.dateFrom.set(''); this.dateTo.set(''); this.currentPage.set(1); },
      });
    }

    return pills;
  });

  clearAllFilters(): void {
    this.statusFilter.set('');
    this.dateFilter.set('');
    this.dateFrom.set('');
    this.dateTo.set('');
    this.currentPage.set(1);
  }

  // ── Pagination handlers ───────────────────────────────────────────────────
  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.selectedIds.set(new Set());   // clear selection when navigating pages
  }

  onPageSizeChange(size: number): void {
    this.pageSize.set(size);
    this.currentPage.set(1);
    this.selectedIds.set(new Set());
  }

  // ── Filter setters (called from HTML) — always reset to page 1 ─────────
  setStatusFilter(v: string):     void { this.statusFilter.set(v);     this.currentPage.set(1); }
  setDateFilter(v: string):       void { this.dateFilter.set(v);       this.currentPage.set(1); }
  setDateFrom(v: string):         void { this.dateFrom.set(v);         this.currentPage.set(1); }
  setDateTo(v: string):           void { this.dateTo.set(v);           this.currentPage.set(1); }
  setSearch(v: string):           void { this.searchQuery.set(v);      this.currentPage.set(1); }

  // ── Selection ─────────────────────────────────────────────────────────────
  selectedIds = signal<Set<number>>(new Set());

  private selectableOnPage = computed(() =>
    this.pagedOrders().filter(o => o.status !== 'COMPLETED')
  );

  isAllPageSelected = computed(() => {
    const selectable = this.selectableOnPage();
    return selectable.length > 0 && selectable.every(o => o.id !== undefined && this.selectedIds().has(o.id));
  });

  isIndeterminate = computed(() => {
    const selectable = this.selectableOnPage();
    const count = selectable.filter(o => o.id !== undefined && this.selectedIds().has(o.id)).length;
    return count > 0 && count < selectable.length;
  });

  isSelected(id: number): boolean { return this.selectedIds().has(id); }

  toggleRow(order: Order): void {
    if (order.status === 'COMPLETED' || order.id === undefined) return;
    const next = new Set(this.selectedIds());
    next.has(order.id) ? next.delete(order.id) : next.add(order.id);
    this.selectedIds.set(next);
  }

  toggleAllOnPage(checked: boolean): void {
    const next = new Set(this.selectedIds());
    this.selectableOnPage().forEach(o => {
      if (o.id !== undefined) {
        checked ? next.add(o.id) : next.delete(o.id);
      }
    });
    this.selectedIds.set(next);
  }

  get selectedCount(): number { return this.selectedIds().size; }
  clearSelection(): void      { this.selectedIds.set(new Set()); }

  get selectedOrders(): Order[] {
    const ids = this.selectedIds();
    return this.allOrders().filter(o => o.id !== undefined && ids.has(o.id) && o.status !== 'COMPLETED');
  }

  // ── Detail Modal ──────────────────────────────────────────────────────────
  selectedOrder = signal<Order | null>(null);

  openModal(order: Order): void { this.selectedOrder.set(order); }
  closeModal(): void            { this.selectedOrder.set(null); }

  // ── Shared allocation step state (used by both single + bulk modal) ────────
  allocatingOrder     = signal<Order | null>(null);
  allocationStep      = signal<AllocationStep>('CONNECTING');
  allocationErrorStep = signal<AllocationStep | null>(null);

  private readonly STEP_SEQUENCE: AllocationStep[] = [
    'CONNECTING', 'FETCHING_INVENTORY', 'VALIDATING_STOCK',
    'DEDUCTING_INVENTORY', 'SAVING_ALLOCATION', 'COMPLETED',
  ];

  /**
   * Runs a single allocation and resolves when fully done (including UI settle time).
   * Drives allocationStep / allocationErrorStep signals directly.
   * The bulk flow reads those same signals — no effect() needed.
   */
  

  // ── Single allocation (row Allocate button) — UNCHANGED ─────────────────
  isBulkRunning   = signal(false);
  isBulkLoading   = signal(false);   // true while the bulk API call is in flight

  allocate(order: Order): void {
    if (order.status === 'COMPLETED') return;
    this.runBulkFlow([order]);
  }

  // ── Bulk allocation ───────────────────────────────────────────────────────
  bulkItems       = signal<BulkOrderItem[]>([]);
  bulkActiveIndex = signal(0);

  async allocateSelected(): Promise<void> {
    const orders = this.selectedOrders;
    if (orders.length === 0) return;
    this.clearSelection();
    this.runBulkFlow(orders);
  }

  private async runBulkFlow(orders: Order[]) : Promise<void> {
    // ── Phase 1: show modal immediately with all orders as "waiting" ──────
    const orderNumbers = orders.map(o => o.orderNumber);
    this.bulkItems.set(orders.map(o => ({ orderNumber: o.orderNumber, status: 'waiting' as const })));
    this.isBulkLoading.set(true);
    this.isBulkRunning.set(true);
    this.clearSelection();

    // ── Phase 2: single API call for all orders ───────────────────────────
    let apiResponse: BulkAllocationApiResponse;

    try {
      apiResponse = await new Promise((resolve, reject) => {
        this.allocationService.allocateBulk(orderNumbers).subscribe({
          next:  res => resolve(res),
          error: err => resolve(err as BulkAllocationApiResponse),
        });
      });
    } catch {
      apiResponse = {
        totalOrders:  orders.length,
        successCount: 0,
        failureCount: orders.length,
        results: orders.map(o => ({
          orderNumber: o.orderNumber,
          success:     false,
          message:     'Network error — allocation service unreachable.',
        })),
      };
    }

    this.isBulkLoading.set(false);

    // Build a lookup map for quick access
    const resultMap = new Map(
      (apiResponse.results ?? []).map(r => [r.orderNumber, r])
    );

    let doneCount  = 0;
    let errorCount = 0;

    // ── Phase 3: animate each order's result sequentially ─────────────────
    for (let i = 0; i < orders.length; i++) {
      const order  = orders[i];
      const result = resultMap.get(order.orderNumber);

      this.bulkActiveIndex.set(i);
      this.allocationStep.set('CONNECTING');
      this.allocationErrorStep.set(null);

      // Mark as active
      this.bulkItems.update(items =>
        items.map((item, idx) => idx === i ? { ...item, status: 'active' as const } : item)
      );

      if (result?.success) {
        // ── Happy path: play steps forward ────────────────────────────────
        await this.playStepsForward();
        doneCount++;
        this.bulkItems.update(items =>
          items.map((item, idx) =>
            idx === i ? {
              ...item,
              status:       'done'  as const,
              allocatedQty: result.allocation?.allocatedQty,
              requestedQty: result.allocation?.requestedQty,
            } : item
          )
        );
      } else {
        // ── Failed: show steps up to failure point, then error ─────────────
        const errorMsg  = this.cleanErrorMessage(result?.message ?? 'Allocation failed.');
        const errorStep = this.allocationService.parseResultToErrorStep(result?.message ?? '');

        await this.playStepsToError(errorStep);

        // Update item with error info so modal shows it
        this.bulkItems.update(items =>
          items.map((item, idx) =>
            idx === i ? { ...item, status: 'active' as const, errorMsg } : item
          )
        );

        // Hold error state visible for 2s
        await this.pause(2000);

        errorCount++;
        this.bulkItems.update(items =>
          items.map((item, idx) =>
            idx === i ? { ...item, status: 'error' as const, errorMsg } : item
          )
        );

        this.allocationErrorStep.set(null);
      }

      // Brief pause between orders (unless last one)
      if (i < orders.length - 1) {
        await this.pause(500);
      }
    }

    // ── Phase 4: wrap up ──────────────────────────────────────────────────
    // Hold the completed state briefly so user can read results
    await this.pause(1800);

    this.isBulkRunning.set(false);
    this.mainLayoutState.triggerRefresh();

    const msg = errorCount === 0
      ? `All ${doneCount} orders allocated successfully.`
      : doneCount === 0
        ? `All ${errorCount} orders failed to allocate.`
        : `${doneCount} succeeded, ${errorCount} failed.`;

    errorCount === 0
      ? this.toastService.success('Bulk Allocation Complete', msg)
      : doneCount === 0
        ? this.toastService.error('Bulk Allocation Failed', msg)
        : this.toastService.error('Bulk Allocation Partial', msg);
  }

  /**
   * Plays step animation forward through all 6 steps at realistic speed.
   * Resolves when COMPLETED is shown.
   */
  private playStepsForward(): Promise<void> {
    return new Promise(resolve => {
      const timings = [0, 500, 1000, 1600, 2300, 3000];
      const steps   = this.STEP_SEQUENCE;
      timings.forEach((delay, i) => {
        setTimeout(() => {
          this.allocationStep.set(steps[i]);
          if (i === steps.length - 1) setTimeout(resolve, 400);
        }, delay);
      });
    });
  }

  /**
   * Plays steps forward until it reaches the errorStep, then sets error state.
   * Resolves after error is displayed.
   */
  private playStepsToError(errorStep: AllocationStep): Promise<void> {
    return new Promise(resolve => {
      const steps   = this.STEP_SEQUENCE;
      const errIdx  = steps.indexOf(errorStep);
      const timings = [0, 500, 1000, 1600, 2300];

      let lastTimer = 0;
      for (let i = 0; i <= errIdx && i < timings.length; i++) {
        const delay = timings[i];
        lastTimer = delay;
        setTimeout(() => {
          this.allocationStep.set(steps[i]);
        }, delay);
      }

      // Show error step after reaching it
      setTimeout(() => {
        this.allocationErrorStep.set(errorStep);
        this.allocationStep.set(errorStep);
        resolve();
      }, lastTimer + 400);
    });
  }

  private pause(ms: number): Promise<void> {
    return new Promise(r => setTimeout(r, ms));
  }

  /** Strips backend prefix like "Allocation failed for order ORD-XXX: " */
  private cleanErrorMessage(raw: string): string {
    const colonIdx = raw.indexOf(': ');
    if (colonIdx > -1 && colonIdx < 60) return raw.substring(colonIdx + 2);
    return raw;
  }

  // ── Status helpers ────────────────────────────────────────────────────────
  getAllocQtyClass(order: Order): string {
    if (order.allocatedQty === 0)                 return 'text-slate-400';
    if (order.allocatedQty >= order.requestedQty) return 'text-emerald-600';
    return 'text-amber-500';
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      PENDING:   'bg-amber-50 text-amber-700 border border-amber-200/60',
      PARTIAL:   'bg-blue-50 text-blue-700 border border-blue-200/60',
      COMPLETED: 'bg-emerald-50 text-emerald-700 border border-emerald-200/60',
    };
    return map[status] ?? 'bg-slate-100 text-slate-600';
  }

  getStatusDotClass(status: string): string {
    const map: Record<string, string> = {
      PENDING:   'bg-amber-400',
      PARTIAL:   'bg-blue-500',
      COMPLETED: 'bg-emerald-500',
    };
    return map[status] ?? 'bg-slate-400';
  }

  /**
   * Resolves a dateFilter + optional dateFrom/dateTo pair into Date objects
   * for client-side filtering.
   */
  private resolveDateRange(
    df: string, dateFrom: string, dateTo: string
  ): { from: Date | null; to: Date | null } {
    if (!df) return { from: null, to: null };

    const now   = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (df === 'today') {
      const end = new Date(today); end.setHours(23, 59, 59, 999);
      return { from: today, to: end };
    }

    if (df === 'thisWeek') {
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      const end = new Date(); end.setHours(23, 59, 59, 999);
      return { from: weekStart, to: end };
    }

    if (df === 'thisMonth') {
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const end = new Date(); end.setHours(23, 59, 59, 999);
      return { from: monthStart, to: end };
    }

    if (df === 'custom' && dateFrom && dateTo) {
      const start = new Date(dateFrom); start.setHours(0, 0, 0);
      const end   = new Date(dateTo);   end.setHours(23, 59, 59);
      return { from: start, to: end };
    }

    return { from: null, to: null };
  }
}




