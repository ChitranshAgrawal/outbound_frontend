import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams, HttpResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ExportRange = 'today' | 'all' | 'range';
type BackendExportFilter = 'TODAY' | 'ALL' | 'DATE_RANGE';

@Injectable({ providedIn: 'root' })
export class OrderExportService {
  private readonly http = inject(HttpClient);

  private readonly baseUrl = environment.apiBaseUrl;

  async export(range: ExportRange, from?: Date, to?: Date): Promise<void> {
    const filter = this.mapRange(range);

    let params = new HttpParams().set('filter', filter);

    if (filter === 'DATE_RANGE') {
      if (!from || !to) {
        throw new Error('Please select both start and end date.');
      }

      const start = new Date(from);
      const end = new Date(to);

      // normalize date-only params (yyyy-MM-dd)
      const startDate = this.toIsoDate(start);
      const endDate = this.toIsoDate(end);

      params = params.set('startDate', startDate).set('endDate', endDate);
    }

    try {
      const response = await firstValueFrom(
        this.http.get(`${this.baseUrl}/export`, {
          params,
          observe: 'response',
          responseType: 'blob',
        })
      );

      this.downloadBlobResponse(response, range, from, to);
    } catch (error) {
      throw await this.normalizeHttpError(error);
    }
  }

  // ----------------- helpers -----------------

  private mapRange(range: ExportRange): BackendExportFilter {
    switch (range) {
      case 'today':
        return 'TODAY';
      case 'all':
        return 'ALL';
      case 'range':
        return 'DATE_RANGE';
      default:
        return 'ALL';
    }
  }

  private toIsoDate(date: Date): string {
    // local date -> yyyy-MM-dd
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private downloadBlobResponse(
    response: HttpResponse<Blob>,
    range: ExportRange,
    from?: Date,
    to?: Date
  ): void {
    const blob = response.body;
    if (!blob || blob.size === 0) {
      throw new Error('Export failed: empty file received.');
    }

    const contentDisposition = response.headers.get('content-disposition');
    const filename =
      this.extractFilename(contentDisposition) ?? this.fallbackFilename(range, from, to);

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  private extractFilename(contentDisposition: string | null): string | null {
    if (!contentDisposition) return null;

    // Handles:
    // attachment; filename=orders_export_2026-02-23.xlsx
    // attachment; filename="orders_export_2026-02-23.xlsx"
    const match = contentDisposition.match(/filename\*?=(?:UTF-8''|")?([^\";]+)/i);
    if (!match?.[1]) return null;

    const raw = match[1].trim().replace(/"/g, '');
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }

  private fallbackFilename(range: ExportRange, from?: Date, to?: Date): string {
    const fmt = (d: Date) => this.toIsoDate(d);
    if (range === 'today') return `orders_today_${fmt(new Date())}.xlsx`;
    if (range === 'all') return `orders_all_${fmt(new Date())}.xlsx`;
    if (range === 'range' && from && to) return `orders_${fmt(from)}_to_${fmt(to)}.xlsx`;
    return `orders_export.xlsx`;
  }

  private async normalizeHttpError(error: unknown): Promise<Error> {
    if (!(error instanceof HttpErrorResponse)) {
      return new Error('Could not export file. Please try again.');
    }

    // backend may return JSON as Blob on error
    if (error.error instanceof Blob) {
      try {
        const text = await error.error.text();
        const json = JSON.parse(text);
        const message = json?.message || 'Could not export file. Please try again.';
        return new Error(message);
      } catch {
        return new Error('Could not export file. Please try again.');
      }
    }

    const message =
      (error.error && typeof error.error === 'object' && error.error.message) ||
      error.message ||
      'Could not export file. Please try again.';

    return new Error(message);
  }
}

