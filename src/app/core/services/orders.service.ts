import { Injectable, inject } from '@angular/core';
import { ApiService } from './api.service';
import { Observable } from 'rxjs';
import { HttpParams } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})

export class OrdersService {

  private api = inject(ApiService);

  getOrders(endpoint: string = '', params?: HttpParams): Observable<any> {
    try { console.debug('OrdersService.getOrders', endpoint, params?.toString?.() ?? params); } catch {}
    return this.api.get<any>(endpoint, { params });
  }

  allocateOrder(orderNumber: string) {
    return this.api.post(`/${orderNumber}/allocate`, {});
  }

  getOrderDetails(orderId: number) {
    return this.api.get(`/${orderId}`);
  }
}

