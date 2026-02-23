import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AllocationProgressModal } from './allocation-progress-modal';

describe('AllocationProgressModal', () => {
  let component: AllocationProgressModal;
  let fixture: ComponentFixture<AllocationProgressModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AllocationProgressModal]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AllocationProgressModal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
