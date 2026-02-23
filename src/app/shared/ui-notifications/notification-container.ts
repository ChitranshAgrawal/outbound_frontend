import { Component, computed, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { NotificationService, Notification } from '../../core/services/notification.service';

@Component({
  selector: 'app-notification-container',
  imports: [NgClass],
  templateUrl: './notification-container.html',
  styleUrl: './notification-container.scss',
})
export class NotificationContainer {
  private readonly notificationService = inject(NotificationService);

  readonly items = computed<Notification[]>(() => this.notificationService.notifications());

  trackById(_index: number, item: Notification) {
    return item.id;
  }

  dismiss(id: number) {
    this.notificationService.dismiss(id);
  }
}

