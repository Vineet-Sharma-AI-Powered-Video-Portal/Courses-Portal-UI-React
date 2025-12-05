// utils/BookmarkEventBus.ts
type BookmarkEvent = 'bookmark-added' | 'bookmark-updated' | 'bookmark-deleted' | 'bookmark-play';

type BookmarkEventHandler = (event: BookmarkEvent, data?: any) => void;

class BookmarkEventBus {
  private listeners: Map<BookmarkEvent, Set<BookmarkEventHandler>> = new Map();

  subscribe(event: BookmarkEvent, handler: BookmarkEventHandler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    
    // Return unsubscribe function
    return () => {
      const handlers = this.listeners.get(event);
      if (handlers) {
        handlers.delete(handler);
        if (handlers.size === 0) {
          this.listeners.delete(event);
        }
      }
    };
  }

  emit(event: BookmarkEvent, data?: any) {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(event, data);
        } catch (error) {
          console.error(`Error in event handler for ${event}:`, error);
        }
      });
    }
  }

  unsubscribe(event: BookmarkEvent, handler: BookmarkEventHandler) {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  clear() {
    this.listeners.clear();
  }
}

// Export singleton instance
export const bookmarkEventBus = new BookmarkEventBus();