import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardTitleBar } from './dashboard-title-bar';

describe('DashboardTitleBar', () => {
  let component: DashboardTitleBar;
  let fixture: ComponentFixture<DashboardTitleBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardTitleBar]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DashboardTitleBar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
