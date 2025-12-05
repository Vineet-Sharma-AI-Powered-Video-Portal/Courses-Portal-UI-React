// utils/BookmarkEventBus.ts
type EventCallback = (event: string, data: any) => void;

class BookmarkEventBus {
  private subscribers: Map<string, EventCallback[]> = new Map();

  emit(event: string, data: any) {
    console.log(`[BookmarkEventBus] Emitting event: ${event}`, data);
    const callbacks = this.subscribers.get(event) || [];
    callbacks.forEach(callback => {
      try {
        callback(event, data);
      } catch (error) {
        console.error(`Error in event callback for ${event}:`, error);
      }
    });
  }

  subscribe(event: string, callback: EventCallback) {
    if (!this.subscribers.has(event)) {
      this.subscribers.set(event, []);
    }
    this.subscribers.get(event)!.push(callback);
    
    console.log(`[BookmarkEventBus] Subscribed to event: ${event}`);

    return () => {
      this.unsubscribe(event, callback);
    };
  }

  private unsubscribe(event: string, callback: EventCallback) {
    const callbacks = this.subscribers.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  clear(event?: string) {
    if (event) {
      this.subscribers.delete(event);
    } else {
      this.subscribers.clear();
    }
  }

  // New helper methods for debugging
  getAllEvents(): string[] {
    return Array.from(this.subscribers.keys());
  }

  getListenerCount(event: string): number {
    return this.subscribers.get(event)?.length || 0;
  }
}

export const bookmarkEventBus = new BookmarkEventBus();

// Make it globally available for debugging
declare global {
  interface Window {
    BookmarkEventBus: BookmarkEventBus;
  }
}

if (typeof window !== 'undefined') {
  window.BookmarkEventBus = bookmarkEventBus;
}