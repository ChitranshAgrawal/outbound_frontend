import { Component, input, signal, inject, computed, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Order } from '../../../../shared/models/order.model';
import { OrderExportService, ExportRange } from '../../../../core/services/order-export.service';
import { ToastService } from '../../../../core/services/toast.service';

interface CalendarDay {
  date: Date;
  inMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  isInRange: boolean;
  isStart: boolean;
  isEnd: boolean;
}

@Component({
  selector: 'app-export-button',
  imports: [CommonModule, FormsModule],
  templateUrl: './export-button.html',
  styleUrls: ['./export-button.scss'],
})
export class ExportButton {
  orders = input.required<Order[]>();

  private exportService = inject(OrderExportService);
  private toast = inject(ToastService);
  private elRef = inject(ElementRef);

  // Dropdown state
  isOpen = signal(false);
  selectedRange = signal<ExportRange | null>(null);
  isExporting = signal(false);

  // Date range state
  rangeStart = signal<Date | null>(null);
  rangeEnd = signal<Date | null>(null);

  // Calendar state
  calendarYear = signal(new Date().getFullYear());
  calendarMonth = signal(new Date().getMonth());

  calendarTitle = computed(() => {
    const d = new Date(this.calendarYear(), this.calendarMonth(), 1);
    return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  });

  readonly WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  calendarDays = computed<CalendarDay[]>(() => {
    const year = this.calendarYear();
    const month = this.calendarMonth();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrev = new Date(year, month, 0).getDate();
    const days: CalendarDay[] = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      days.push(this.makeDay(new Date(year, month - 1, daysInPrev - i), false, today));
    }

    for (let d = 1; d <= daysInMonth; d++) {
      days.push(this.makeDay(new Date(year, month, d), true, today));
    }

    for (let d = 1; d <= 42 - days.length; d++) {
      days.push(this.makeDay(new Date(year, month + 1, d), false, today));
    }

    return days;
  });

  private makeDay(date: Date, inMonth: boolean, today: Date): CalendarDay {
    const start = this.rangeStart();
    const end = this.rangeEnd();
    const t = date.getTime();

    return {
      date,
      inMonth,
      isToday: date.getTime() === today.getTime(),
      isSelected: start?.getTime() === t || end?.getTime() === t,
      isInRange: !!(start && end && t > start.getTime() && t < end.getTime()),
      isStart: start?.getTime() === t,
      isEnd: end?.getTime() === t,
    };
  }

  prevMonth(): void {
    if (this.calendarMonth() === 0) {
      this.calendarMonth.set(11);
      this.calendarYear.update(y => y - 1);
    } else {
      this.calendarMonth.update(m => m - 1);
    }
  }

  nextMonth(): void {
    if (this.calendarMonth() === 11) {
      this.calendarMonth.set(0);
      this.calendarYear.update(y => y + 1);
    } else {
      this.calendarMonth.update(m => m + 1);
    }
  }

  selectDay(day: CalendarDay): void {
    if (!day.inMonth) return;

    const d = new Date(day.date);
    d.setHours(0, 0, 0, 0);

    const start = this.rangeStart();
    const end = this.rangeEnd();

    if (!start || (start && end)) {
      this.rangeStart.set(d);
      this.rangeEnd.set(null);
    } else {
      if (d < start) {
        this.rangeStart.set(d);
        this.rangeEnd.set(start);
      } else {
        this.rangeEnd.set(d);
      }
    }
  }

  formatDate(d: Date | null): string {
    if (!d) return '';
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  open(): void {
    this.isOpen.set(true);
    this.selectedRange.set(null);
    this.rangeStart.set(null);
    this.rangeEnd.set(null);
    this.calendarYear.set(new Date().getFullYear());
    this.calendarMonth.set(new Date().getMonth());
  }

  close(): void {
    this.isOpen.set(false);
  }

  selectRange(range: ExportRange): void {
    this.selectedRange.set(range);
  }

  @HostListener('document:click', ['$event'])
  onDocClick(e: MouseEvent): void {
    if (this.isOpen() && !this.elRef.nativeElement.contains(e.target)) {
      this.close();
    }
  }

  canExport = computed(() => {
    const r = this.selectedRange();
    if (!r) return false;
    if (r === 'range') return !!(this.rangeStart() && this.rangeEnd());
    return true;
  });

  exportCount = computed(() => {
    const r = this.selectedRange();
    if (!r) return 0;

    if (r === 'all') return this.orders().length;

    if (r === 'today') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return this.orders().filter(o => new Date(o.createdAt) >= today).length;
    }

    if (r === 'range' && this.rangeStart() && this.rangeEnd()) {
      const start = this.rangeStart()!;
      const end = new Date(this.rangeEnd()!);
      end.setHours(23, 59, 59, 999);

      return this.orders().filter(o => {
        const d = new Date(o.createdAt);
        return d >= start && d <= end;
      }).length;
    }

    return 0;
  });

  async doExport(): Promise<void> {
    const r = this.selectedRange();
    if (!r || !this.canExport()) return;

    this.isExporting.set(true);
    try {
      await this.exportService.export(
        r,
        this.rangeStart() ?? undefined,
        this.rangeEnd() ?? undefined
      );

      this.toast.success('Export Successful', `${this.exportCount()} orders downloaded as Excel.`);
      this.close();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not generate the Excel file. Please try again.';
      this.toast.error('Export Failed', message);
    } finally {
      this.isExporting.set(false);
    }
  }
}



