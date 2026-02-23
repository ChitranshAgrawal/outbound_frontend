import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ApiService } from './api.service';

export interface BatchAllocationDetail {
  batchNo:  string;
  quantity: number | null;
  allocatedQty: number;
  expiryDate: string;
  mrp: number;
}

export interface AllocationResponse {
  orderNumber:  string;
  requestedQty: number;
  allocatedQty: number;
  status:       string;
  allocations:  BatchAllocationDetail[];
}

export interface AllocationError {
  step:    AllocationStep;
  message: string;
  raw?:    string;
}

export interface BulkOrderResult {
  orderNumber: string;
  success:     boolean;
  message:     string;
  allocation?: AllocationResponse;
}

export interface BulkAllocationApiResponse {
  totalOrders:  number;
  successCount: number;
  failureCount: number;
  results:      BulkOrderResult[];
}

export type AllocationStep =
  | 'CONNECTING'
  | 'FETCHING_INVENTORY'
  | 'VALIDATING_STOCK'
  | 'DEDUCTING_INVENTORY'
  | 'SAVING_ALLOCATION'
  | 'COMPLETED';

@Injectable({ providedIn: 'root' })
export class AllocationService {

  // private http = inject(HttpClient);
  // private readonly BASE = '/api';
  private api = inject(ApiService);

  allocate(orderNumber: string): Observable<AllocationResponse> {
    // return this.http.post<{ data: AllocationResponse }>(
    //   `${this.BASE}/allocate`,
    //   { orderNumber }
    // )
    return this.api.post<{ data: AllocationResponse }>(`/${orderNumber}/allocate`, {})
    .pipe(
      map(res => res.data),
      catchError(err => {
        const allocationError = this.parseError(err);
        return throwError(() => allocationError);
      })
    );
  }

  allocateBulk(orderNumbers: string[]): Observable<BulkAllocationApiResponse> {
    return this.api.post<{ data: BulkAllocationApiResponse }>(
      `/allocate/bulk`,
      {orderNumbers}
    ).pipe(
      map(res => res.data),
      catchError(err => {
        // If the whole bulk call fails (network / 500), fabricate per-order errors
        const errMsg = this.parseBulkNetworkError(err);
        const fallback: BulkAllocationApiResponse = {
          totalOrders:  orderNumbers.length,
          successCount: 0,
          failureCount: orderNumbers.length,
          results: orderNumbers.map(on => ({
            orderNumber: on,
            success:     false,
            message:     errMsg,
          })),
        };
        return throwError(() => fallback);
      })
    );
  }

  private parseBulkNetworkError(err: any): string {
    if (err?.status === 0)   return 'Cannot reach the server. Check your network connection.';
    if (err?.status === 404) return 'Bulk allocation endpoint not found (404). Check API configuration.';
    if (err?.status === 500) return 'Internal server error during bulk allocation.';
    return err?.error?.message ?? err?.message ?? 'Unexpected error during bulk allocation.';
  }

  parseResultToErrorStep(message: string): AllocationStep {
    if (!message) return 'CONNECTING';
    const m = message.toLowerCase();
    if (m.includes('order not found'))             return 'CONNECTING';
    if (m.includes('already completed'))           return 'VALIDATING_STOCK';
    if (m.includes('already fully allocated'))     return 'VALIDATING_STOCK';
    if (m.includes('no valid inventory'))          return 'FETCHING_INVENTORY';
    if (m.includes('insufficient stock'))          return 'FETCHING_INVENTORY';
    if (m.includes('deduction failed') || m.includes('deduct')) return 'DEDUCTING_INVENTORY';
    if (m.includes('persist') || m.includes('saving'))          return 'SAVING_ALLOCATION';
    return 'CONNECTING';
  }

  private parseError(err: any): AllocationError {
    const message: string = err?.error?.message ?? err?.message ?? 'An unexpected error occurred';

    // Map backend exception messages to the correct step
    if (message.includes('Order not found'))
      return { step: 'CONNECTING',          message: 'Order not found. It may have been removed.' };

    if (message.includes('already completed'))
      return { step: 'VALIDATING_STOCK',    message: 'This order is already fully completed.' };

    if (message.includes('already fully allocated'))
      return { step: 'VALIDATING_STOCK',    message: 'This order is already fully allocated.' };

    if (message.includes('No valid inventory'))
      return { step: 'FETCHING_INVENTORY',  message: 'No valid inventory batches available for this SKU.' };

    if (message.includes('Insufficient stock'))
      return { step: 'FETCHING_INVENTORY',  message: 'Insufficient stock — no quantity could be allocated.' };

    if (message.includes('Inventory Deduction Failed') || message.includes('bulk deduction failed'))
      return { step: 'DEDUCTING_INVENTORY', message: 'Failed to deduct inventory. ' + message };

    if (err.status === 0)
      return { step: 'CONNECTING',          message: 'Cannot reach the server. Check your connection.' };

    if (err.status === 404)
      return { step: 'CONNECTING',          message: 'Allocation endpoint not found (404).' };

    if (err.status === 500)
      return { step: 'SAVING_ALLOCATION',   message: 'Internal server error during allocation.' };

    return { step: 'CONNECTING', message, raw: JSON.stringify(err?.error) };
  }
}



