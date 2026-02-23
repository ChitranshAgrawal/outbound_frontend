import { Component, input } from '@angular/core';
import { Order } from '../../../../shared/models/order.model';
import { ExportButton } from '../export-button/export-button';

@Component({
  selector: 'app-dashboard-title-bar',
  imports: [ExportButton],
  templateUrl: './dashboard-title-bar.html',
  styleUrl: './dashboard-title-bar.scss',
})
export class DashboardTitleBar {
  today = input.required<string>();
  orders = input<Order[]>();
}





