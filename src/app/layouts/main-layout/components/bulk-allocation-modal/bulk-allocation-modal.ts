import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AllocationStep } from '../../../../core/services/allocation.service';

export type BulkOrderStatus = 'waiting' | 'active' | 'done' | 'error';

export interface BulkOrderItem {
  orderNumber: string;
  status:      BulkOrderStatus;
  errorMsg?:   string;
  errorStep?:  AllocationStep;
  allocatedQty?:  number;
  requestedQty?:  number;
}

export interface ProgressStep {
  key:      AllocationStep;
  label:    string;
  sublabel: string;
}

@Component({
  selector: 'app-bulk-allocation-modal',
  imports: [CommonModule],
  templateUrl: './bulk-allocation-modal.html',
  styleUrl: './bulk-allocation-modal.scss',
})

export class BulkAllocationModal {

  items        = input.required<BulkOrderItem[]>();
  currentStep  = input<AllocationStep>('CONNECTING');
  errorStep    = input<AllocationStep | null>(null);
  activeIndex  = input<number>(0);
  isLoading = input<boolean>(false);
  totalCount = input<number>(0);

  get doneCount():  number { return this.items().filter(i => i.status === 'done').length; }
  get errorCount(): number { return this.items().filter(i => i.status === 'error').length; }
  get total():      number { return this.items().length; }

  get overallProgressPercent(): number {
    if (this.total === 0) return 0;
    const processed = this.doneCount + this.errorCount;
    return Math.round((processed / this.total) * 100);
  }

  get activeItem(): BulkOrderItem | null {
    return this.items()[this.activeIndex()] ?? null;
  }

  /** Step-level progress % for the currently-animating order */
  get stepProgressPercent(): number {
    if (this.errorStep()) return 0;
    const keys: AllocationStep[] = [
      'CONNECTING', 'FETCHING_INVENTORY', 'VALIDATING_STOCK',
      'DEDUCTING_INVENTORY', 'SAVING_ALLOCATION', 'COMPLETED',
    ];
    const idx = keys.indexOf(this.currentStep());
    return idx < 0 ? 0 : Math.round((idx / (keys.length - 1)) * 100);
  }

  readonly steps: ProgressStep[] = [
    { key: 'CONNECTING',          label: 'Connecting',          sublabel: 'Reaching allocation service'        },
    { key: 'FETCHING_INVENTORY',  label: 'Fetching Inventory',  sublabel: 'Scanning available stock batches'   },
    { key: 'VALIDATING_STOCK',    label: 'Validating Stock',    sublabel: 'Checking quantities & expiry dates' },
    { key: 'DEDUCTING_INVENTORY', label: 'Deducting Inventory', sublabel: 'Reserving stock from warehouse'     },
    { key: 'SAVING_ALLOCATION',   label: 'Saving Allocation',   sublabel: 'Persisting allocation records'      },
    { key: 'COMPLETED',           label: 'Completed',           sublabel: 'All batches allocated successfully' },
  ];

  private readonly STEP_ORDER: AllocationStep[] = [
    'CONNECTING', 'FETCHING_INVENTORY', 'VALIDATING_STOCK',
    'DEDUCTING_INVENTORY', 'SAVING_ALLOCATION', 'COMPLETED',
  ];

  getStepState(step: ProgressStep): 'waiting' | 'active' | 'done' | 'error' {
    const errStep = this.errorStep();
    if (errStep) {
      if (step.key === errStep) return 'error';
      const errIdx  = this.STEP_ORDER.indexOf(errStep);
      const stepIdx = this.STEP_ORDER.indexOf(step.key);
      return stepIdx < errIdx ? 'done' : 'waiting';
    }

    const curIdx  = this.STEP_ORDER.indexOf(this.currentStep());
    const stepIdx = this.STEP_ORDER.indexOf(step.key);
    if (stepIdx < curIdx)  return 'done';
    if (stepIdx === curIdx) return 'active';
    return 'waiting';
  }

  get isAllDone(): boolean {
    return this.items().length > 0 &&
           this.items().every(i => i.status === 'done' || i.status === 'error');
  }

  get summaryLine(): string {
    if (this.isLoading()) return 'Submitting orders to allocation service…';
    if (!this.isAllDone)  return `Order ${this.activeIndex() + 1} of ${this.total}`;
    if (this.errorCount === 0) return `All ${this.doneCount} orders allocated successfully`;
    if (this.doneCount === 0)  return `All ${this.errorCount} orders failed`;
    return `${this.doneCount} succeeded · ${this.errorCount} failed`;
  }

  trackByOrder(_: number, item: BulkOrderItem): string { return item.orderNumber; }

}
