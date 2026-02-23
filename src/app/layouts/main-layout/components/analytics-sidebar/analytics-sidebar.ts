import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-analytics-sidebar',
  imports: [],
  templateUrl: './analytics-sidebar.html',
  styleUrl: './analytics-sidebar.scss',
})
export class AnalyticsSidebar {
  open = signal(false);
  toggle(): void { this.open.update(v => !v); }
  close():  void { this.open.set(false); }
}

