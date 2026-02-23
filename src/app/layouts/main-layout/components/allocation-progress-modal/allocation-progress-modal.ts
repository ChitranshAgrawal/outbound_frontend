import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AllocationStep } from '../../../../core/services/allocation.service';

export interface ProgressStep {
  key:      AllocationStep;
  label:    string;
  sublabel: string;
}

export type StepState = 'waiting' | 'active' | 'done' | 'error';

@Component({
  selector: 'app-allocation-progress-modal',
  imports: [CommonModule],
  templateUrl: './allocation-progress-modal.html',
  styleUrl: './allocation-progress-modal.scss',
})
export class AllocationProgressModal {

  currentStep  = input.required<AllocationStep>();
  errorStep    = input<AllocationStep | null>(null);
  orderNumber  = input.required<string>();

  readonly steps: ProgressStep[] = [
    { key: 'CONNECTING',          label: 'Connecting',          sublabel: 'Reaching allocation service'       },
    { key: 'FETCHING_INVENTORY',  label: 'Fetching Inventory',  sublabel: 'Scanning available batches'        },
    { key: 'VALIDATING_STOCK',    label: 'Validating Stock',    sublabel: 'Checking quantities & expiry'      },
    { key: 'DEDUCTING_INVENTORY', label: 'Deducting Inventory', sublabel: 'Reserving stock from batches'      },
    { key: 'SAVING_ALLOCATION',   label: 'Saving Allocation',   sublabel: 'Persisting allocation records'     },
    { key: 'COMPLETED',           label: 'Completed',           sublabel: 'All batches allocated successfully'},
  ];

  private stepIndex = computed(() => {
    const keys = this.steps.map(s => s.key);
    return keys.indexOf(this.currentStep());
  });

  getStepState(step: ProgressStep): StepState {
    const errStep = this.errorStep();
    if (errStep && step.key === errStep)  return 'error';
    if (errStep)                          return 'waiting';

    const curIdx  = this.stepIndex();
    const stepIdx = this.steps.findIndex(s => s.key === step.key);

    if (stepIdx < curIdx)                 return 'done';
    if (stepIdx === curIdx)               return 'active';
    return 'waiting';
  }

  get progressPercent(): number {
    if (this.errorStep()) return 0;
    return Math.round((this.stepIndex() / (this.steps.length - 1)) * 100);
  }

}


