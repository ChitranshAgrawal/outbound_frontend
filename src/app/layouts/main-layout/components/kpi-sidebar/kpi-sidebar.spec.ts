import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KpiSidebar } from './kpi-sidebar';

describe('KpiSidebar', () => {
  let component: KpiSidebar;
  let fixture: ComponentFixture<KpiSidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [KpiSidebar]
    })
    .compileComponents();

    fixture = TestBed.createComponent(KpiSidebar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
