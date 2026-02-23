import { Injectable, signal } from '@angular/core';

export type NotificationVariant = 'success' | 'error' | 'info' | 'warning';

export interface Notification {
  id: number;
  title?: string;
  message: string;
  variant: NotificationVariant;
  createdAt: number;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private counter = 0;
  private readonly durationMs = 4000;
  private readonly maxVisible = 4;

  readonly notifications = signal<Notification[]>([]);

  show(message: string, variant: NotificationVariant = 'info', title?: string) {
    const id = ++this.counter;
    const createdAt = Date.now();

    const next: Notification = { id, message, variant, title, createdAt };

    this.notifications.update((current) => {
      const updated = [next, ...current];
      return updated.slice(0, this.maxVisible);
    });

    window.setTimeout(() => {
      this.dismiss(id);
    }, this.durationMs);
  }

  dismiss(id: number) {
    this.notifications.update((current) => current.filter((n) => n.id !== id));
  }

  clearAll() {
    this.notifications.set([]);
  }
}

