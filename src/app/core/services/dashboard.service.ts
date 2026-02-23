import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { DashboardSummary } from '../../shared/models/dashboard.model';

@Injectable({
  providedIn: 'root'
})

export class DashboardService {

  private api = inject(ApiService);

  getSummary() {
    return this.api.get('/summary');
  }

  getAnalytics() {
    return this.api.get('/analytics');
  }
}




