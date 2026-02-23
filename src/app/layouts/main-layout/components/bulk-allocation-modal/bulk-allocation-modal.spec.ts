import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BulkAllocationModal } from './bulk-allocation-modal';

describe('BulkAllocationModal', () => {
  let component: BulkAllocationModal;
  let fixture: ComponentFixture<BulkAllocationModal>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BulkAllocationModal]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BulkAllocationModal);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
