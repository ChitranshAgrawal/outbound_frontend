import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

/**
 * Shared bus for dashboard-level events.
 * Any component can call triggerRefresh() and MainLayout will
 * re-fetch KPIs + orders without reloading the page.
 */
@Injectable({ providedIn: 'root' })
export class MainLayoutStateService {

  private _refresh$ = new Subject<void>();

  /** MainLayout subscribes to this */
  readonly refresh$ = this._refresh$.asObservable();

  triggerRefresh(): void {
    this._refresh$.next();
  }
}




