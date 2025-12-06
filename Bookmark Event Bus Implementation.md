# Bookmark Event Bus Implementation

## Overview
![documents/React_Event_Bus.jpg](documents/React_Event_Bus.jpg)

The **Bookmark Event Bus** is a custom event-driven communication system that enables seamless interaction between components in the courses portal. It handles bookmark-related actions (create, update, delete, play) and ensures UI components stay synchronized without tight coupling.


## Architecture

```mermaid
graph TB
    A[CourseBookmarks] -->|emit/onPlayFromTag| B[Event Bus]
    C[VideoList] -->|emit/onBookmarkToggle| B
    D[CoursePlayer] -->|listen| B
    E[CourseBookmarks] -->|listen/refresh| B
    
    B -->|play-from-bookmark| D
    B -->|bookmark-added| E
    B -->|bookmark-updated| E
    B -->|bookmark-deleted| E
    
    style A fill:#e1f5fe
    style C fill:#f3e5f5
    style D fill:#e8f5e8
    style E fill:#fff3e0
```

## Core Components

### 1. Event Bus Class (`utils/BookmarkEventBus.ts`)

```typescript
// Core Event Bus Implementation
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
}
```

### 2. Event Types

| Event Type | Emitted By | Listened By | Purpose |
|------------|------------|-------------|---------|
| `play-from-bookmark` | CourseBookmarks | CoursePlayer | Play video from bookmark timestamp |
| `bookmark-added` | VideoList | CourseBookmarks | Refresh bookmark list |
| `bookmark-updated` | CourseBookmarks | CourseBookmarks | Update bookmark UI |
| `bookmark-deleted` | CourseBookmarks | CourseBookmarks | Remove bookmark from UI |

## Implementation Details

### Emitting Events

**From CourseBookmarks (play action):**
```typescript
// component/CourseBookmarks.tsx
const handlePlayFromTag = (position: string, bookmark: SectionBookmark) => {
  const timestamp = position.match(/\[(.*?)\]/)?.[1] || position;
  
  bookmarkEventBus.emit('play-from-bookmark', {
    courseId,
    timestamp,
    position,
    sectionId: bookmark.sectionId?.$oid || bookmark.sectionId,
    contentId: bookmark.contentId?.$oid || bookmark.contentId,
    action: 'play'
  });
};
```

**From VideoList (bookmark creation):**
```typescript
// component/VideoList.tsx
const toggleBookmark = async (video) => {
  // ... bookmark creation logic
  
  // EMIT BOOKMARK EVENT
  if (bookmarkEventData) {
    bookmarkEventBus.emit(eventType, bookmarkEventData);
  }
};
```

### Subscribing to Events

**CoursePlayer listens for play events:**
```typescript
// component/CoursePlayer.tsx
useEffect(() => {
  console.log('CoursePlayer: Setting up bookmark play listener for course:', courseId);
  
  const handlePlayFromBookmark = (event, data) => {
    console.log('CoursePlayer: Received play-from-bookmark event:', data);
    
    if (data.courseId === courseId && data.timestamp) {
      // Handle video switching and seeking
      if (videoId && videoId !== active._id) {
        // Switch to different video
        const targetVideo = videos.find(v => v._id === videoId);
        // ... switch logic
      } else {
        // Seek in current video
        const seconds = timestampToSeconds(timestamp);
        playerRef.current.seekTo(seconds, 'seconds');
      }
    }
  };
  
  const unsubscribe = bookmarkEventBus.subscribe('play-from-bookmark', handlePlayFromBookmark);
  
  return () => unsubscribe();
}, [courseId, videos, active._id]);
```

**CourseBookmarks listens for updates:**
```typescript
// component/CourseBookmarks.tsx
useEffect(() => {
  console.log('CourseBookmarks: Setting up event listeners for course:', courseId);
  
  const unsubscribeAdded = bookmarkEventBus.subscribe('bookmark-added', (event, data) => {
    if (data.courseId === courseId) {
      loadBookmarks(); // Refresh list
    }
  });

  const unsubscribeUpdated = bookmarkEventBus.subscribe('bookmark-updated', (event, data) => {
    if (data.courseId === courseId) {
      loadBookmarks(); // Refresh list
    }
  });

  return () => {
    unsubscribeAdded();
    unsubscribeUpdated();
  };
}, [courseId, loadBookmarks]);
```

## Data Flow

```mermaid
sequenceDiagram
    participant User
    participant CB as CourseBookmarks
    participant EB as EventBus
    participant CP as CoursePlayer
    participant VL as VideoList
    
    User->>CB: Click bookmark tag
    CB->>EB: emit('play-from-bookmark', data)
    EB->>CP: Forward event
    CP->>CP: Check if video switch needed
    alt Different Video
        CP->>CP: Switch to target video
        CP->>CP: Seek to timestamp
        CP->>CP: Update UI (title, section)
    else Same Video
        CP->>CP: Seek to timestamp
    end
    
    User->>VL: Click bookmark icon
    VL->>EB: emit('bookmark-added', data)
    EB->>CB: Forward event
    CB->>CB: Refresh bookmark list
```

## Key Features

### 1. **Loose Coupling**
Components communicate through events without direct dependencies.

### 2. **Course Scoping**
Events include `courseId` to ensure they only affect relevant components.

### 3. **Automatic Cleanup**
Event subscriptions are cleaned up on component unmount.

### 4. **Error Handling**
Wrap callbacks in try-catch to prevent event system crashes.

### 5. **Debug Logging**
Comprehensive logging for development troubleshooting.

## Usage Examples

### Adding a New Event Type

1. **Define the event constant:**
```typescript
const BOOKMARK_EVENTS = {
  PLAY_FROM_BOOKMARK: 'play-from-bookmark',
  BOOKMARK_ADDED: 'bookmark-added',
  BOOKMARK_UPDATED: 'bookmark-updated',
  BOOKMARK_DELETED: 'bookmark-deleted',
  // Add new event here
  BOOKMARK_RATED: 'bookmark-rated'
} as const;
```

2. **Emit the event:**
```typescript
bookmarkEventBus.emit(BOOKMARK_EVENTS.BOOKMARK_RATED, {
  bookmarkId,
  rating,
  courseId
});
```

3. **Subscribe to the event:**
```typescript
useEffect(() => {
  const unsubscribe = bookmarkEventBus.subscribe(
    BOOKMARK_EVENTS.BOOKMARK_RATED, 
    (event, data) => {
      if (data.courseId === courseId) {
        // Handle rating update
      }
    }
  );
  
  return () => unsubscribe();
}, [courseId]);
```

## Best Practices

### 1. **Always Include Course ID**
```typescript
// Good
bookmarkEventBus.emit('play-from-bookmark', {
  courseId: currentCourseId,
  timestamp: '00:45',
  // ... other data
});

// Bad - No course scoping
bookmarkEventBus.emit('play-from-bookmark', {
  timestamp: '00:45'
});
```

### 2. **Clean Up Subscriptions**
```typescript
useEffect(() => {
  const unsubscribe = bookmarkEventBus.subscribe('some-event', handler);
  
  // Always return cleanup function
  return () => unsubscribe();
}, [dependencies]);
```

### 3. **Use Debug Mode in Development**
```typescript
// utils/eventDebugger.ts
export const enableEventDebugging = () => {
  if (process.env.NODE_ENV === 'development') {
    console.log('🔍 Enabling BookmarkEventBus debugging');
    
    const unsubscribe = bookmarkEventBus.subscribe('*', (event, data) => {
      console.group(`📢 Event: ${event}`);
      console.log('Data:', data);
      console.groupEnd();
    });
    
    return unsubscribe;
  }
  
  return () => {};
};
```

### 4. **Handle Errors Gracefully**
```typescript
const handlePlayFromBookmark = (event, data) => {
  try {
    // Event handling logic
  } catch (error) {
    console.error('Error handling play-from-bookmark:', error);
    showToast('error', 'Playback Failed', 'Could not play from bookmark');
  }
};
```

## Troubleshooting

### Common Issues and Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| Events not firing | Component unmounted | Check cleanup in useEffect |
| Wrong video plays | Missing courseId filter | Add `if (data.courseId === currentCourseId)` |
| Memory leak | Unsubscribed subscriptions | Ensure all subscribe calls have cleanup |
| Event duplication | Multiple subscriptions | Check component re-renders |

### Debug Commands
```javascript
// In browser console
window.BookmarkEventBus?.subscribers // View all subscribers
```

## Performance Considerations

1. **Minimal Data Payload:** Only include essential data in events
2. **Selective Subscriptions:** Subscribe only to needed events
3. **Cleanup:** Always unsubscribe on component unmount
4. **Memoization:** Use `useMemo` and `useCallback` for handlers

## Testing

```typescript
// Example test for event bus
describe('BookmarkEventBus', () => {
  beforeEach(() => {
    bookmarkEventBus.clear();
  });

  it('should emit and receive events', () => {
    const mockCallback = jest.fn();
    
    bookmarkEventBus.subscribe('test-event', mockCallback);
    bookmarkEventBus.emit('test-event', { data: 'test' });
    
    expect(mockCallback).toHaveBeenCalledWith('test-event', { data: 'test' });
  });
  
  it('should unsubscribe correctly', () => {
    const mockCallback = jest.fn();
    
    const unsubscribe = bookmarkEventBus.subscribe('test-event', mockCallback);
    unsubscribe();
    bookmarkEventBus.emit('test-event', { data: 'test' });
    
    expect(mockCallback).not.toHaveBeenCalled();
  });
});
```

## Future Enhancements

1. **Event Persistence:** Store events for offline sync
2. **Event Batching:** Batch multiple related events
3. **Priority System:** Add event priority levels
4. **Analytics Integration:** Log events for user behavior analysis
5. **Cross-Tab Communication:** Extend to work across browser tabs

## Conclusion

The Bookmark Event Bus provides a robust, scalable solution for component communication in the courses portal. By implementing this event-driven architecture, we achieve:

- ✅ **Decoupled components** that can evolve independently
- ✅ **Real-time UI synchronization** across the application
- ✅ **Easy debugging** with comprehensive logging
- ✅ **Scalable architecture** for future feature additions
- ✅ **Maintainable codebase** with clear separation of concerns

This pattern can be extended to other areas of the application that require cross-component communication, making it a foundational architectural element.