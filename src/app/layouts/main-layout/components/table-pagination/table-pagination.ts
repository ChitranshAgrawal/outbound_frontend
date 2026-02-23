import { Component, input, output, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-table-pagination',
  imports: [FormsModule],
  templateUrl: './table-pagination.html',
  styleUrl: './table-pagination.scss',
})
export class TablePagination {

  // ── Inputs ────────────────────────────────────────────────────────────────
  currentPage = input.required<number>();
  totalPages  = input.required<number>();
  pageSize    = input.required<number>();
  pageStart   = input.required<number>();
  pageEnd     = input.required<number>();
  totalItems  = input.required<number>();

  // ── Outputs ───────────────────────────────────────────────────────────────
  pageChange     = output<number>();
  pageSizeChange = output<number>();

  // ── Page button list ──────────────────────────────────────────────────────
  /**
   * Returns page numbers with -1 as an ellipsis sentinel.
   * E.g. for page 6 of 20: [1, -1, 5, 6, 7, -1, 20]
   */
  visiblePages = computed<number[]>(() => {
    const total = this.totalPages();
    const cur   = this.currentPage();

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages: number[] = [1];

    if (cur > 3)           pages.push(-1);              // left ellipsis

    const rangeStart = Math.max(2, cur - 1);
    const rangeEnd   = Math.min(total - 1, cur + 1);
    for (let p = rangeStart; p <= rangeEnd; p++) pages.push(p);

    if (cur < total - 2)   pages.push(-1);              // right ellipsis

    pages.push(total);
    return pages;
  });

  // ── Handlers ──────────────────────────────────────────────────────────────
  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    this.pageChange.emit(page);
  }

  changePageSize(event: Event): void {
    const size = Number((event.target as HTMLSelectElement).value);
    this.pageSizeChange.emit(size);
  }

}


