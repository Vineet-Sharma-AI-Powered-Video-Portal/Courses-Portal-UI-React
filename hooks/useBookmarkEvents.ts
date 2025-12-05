// hooks/useBookmarkEvents.ts
import { useEffect } from 'react';
import { bookmarkEventBus } from '@/utils/BookmarkEventBus';

export const useBookmarkEvents = (
  courseId: string,
  onBookmarksUpdated: () => void,
  onPlayFromBookmark?: (timestamp: string) => void
) => {
  useEffect(() => {
    const unsubscribeAdded = bookmarkEventBus.subscribe('bookmark-added', (event, data) => {
      if (data.courseId === courseId) {
        onBookmarksUpdated();
      }
    });

    const unsubscribeUpdated = bookmarkEventBus.subscribe('bookmark-updated', (event, data) => {
      if (data.courseId === courseId) {
        onBookmarksUpdated();
      }
    });

    const unsubscribeDeleted = bookmarkEventBus.subscribe('bookmark-deleted', (event, data) => {
      if (data.courseId === courseId) {
        onBookmarksUpdated();
      }
    });

    const unsubscribePlay = bookmarkEventBus.subscribe('play-from-bookmark', (event, data) => {
      if (data.courseId === courseId && onPlayFromBookmark) {
        onPlayFromBookmark(data.timestamp);
      }
    });

    return () => {
      unsubscribeAdded();
      unsubscribeUpdated();
      unsubscribeDeleted();
      unsubscribePlay();
    };
  }, [courseId, onBookmarksUpdated, onPlayFromBookmark]);
};