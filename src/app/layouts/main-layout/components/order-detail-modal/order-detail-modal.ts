import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Order } from '../../../../shared/models/order.model';

@Component({
  selector: 'app-order-detail-modal',
  imports: [CommonModule],
  templateUrl: './order-detail-modal.html',
  styleUrl: './order-detail-modal.scss',
})
export class OrderDetailModal {

  order  = input.required<Order>();
  close  = output<void>();

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).hasAttribute('data-backdrop')) {
      this.close.emit();
    }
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

  getAllocRatio(order: Order): number {
    if (!order.requestedQty) return 0;
    return Math.min(100, Math.round((order.allocatedQty / order.requestedQty) * 100));
  }

  getAllocBarClass(order: Order): string {
    const r = this.getAllocRatio(order);
    if (r === 0)   return 'bg-slate-300';
    if (r < 100)   return 'bg-amber-400';
    return 'bg-emerald-500';
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      PENDING:   'Pending',
      PARTIAL:   'Partially Completed',
      COMPLETED: 'Completed',
    };
    return map[status] ?? status;
  }

}



