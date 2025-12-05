'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { fetchWithAuth } from '@/utils/fetchWithAuth';
import { useAuth } from '@/context/AuthContext';
import { courseService } from '@/services/courseService';
import { showToast } from '@/component/ToastProvider';

// Bookmark Event Bus (can be moved to separate file)
type BookmarkEvent = 'bookmark-added' | 'bookmark-updated' | 'bookmark-deleted';
type BookmarkEventHandler = (event: BookmarkEvent, data?: any) => void;

class BookmarkEventBus {
  private listeners: Map<BookmarkEvent, Set<BookmarkEventHandler>> = new Map();

  subscribe(event: BookmarkEvent, handler: BookmarkEventHandler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(handler);
    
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

export const bookmarkEventBus = new BookmarkEventBus();

export default function VideoList({ 
  index, 
  handleVideoClick, 
  courseId, 
  userId, 
  activeVideoId,
  currentTranscriptText = '',
  currentTranscriptPosition = '00:00',
  onBookmarkUpdate
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarks, setBookmarks] = useState([]);
  const { token, user, isAuthenticated } = useAuth();

  console.log('VideoList props - activeVideoId:', activeVideoId);

  useEffect(() => {
    const fetchVideos = async () => {
      setLoading(true);
      try {
        const res = await fetchWithAuth(`http://192.168.1.8:8000/api/v1/courses/${courseId}/contents`);
        
        if (!res.ok) throw new Error('Failed to fetch videos');
        const data = await res.json();
        setItems(data);
        console.log('Videos loaded:', data.length);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchVideos();
  }, [courseId, token]);

  useEffect(() => {
    const loadBookmarks = async () => {
      if (!courseId || !userId) {
        setBookmarks([]);
        return;
      }

      try {
        const existingBookmarks = await courseService.getSectionBookmarks(courseId, userId);
        setBookmarks(existingBookmarks || []);
      } catch (err) {
        console.error('Failed to load bookmarks', err);
      }
    };

    loadBookmarks();
  }, [courseId, userId, token]);

  const isBookmarked = (contentId) =>
    bookmarks.some((b) => b.contentId === contentId && b.isActive);

  const toggleBookmark = async (video) => {
    if (!userId) {
      console.warn('Cannot toggle bookmark without auth token');
      return;
    }

    try {
      const existing = bookmarks.find(
        (b) => b.sectionId === video._id
      );

      // Check if tag with same text already exists
      const tagAlreadyExists = existing?.tags?.some(tag => 
        tag.text.trim() === currentTranscriptText.trim() && 
        currentTranscriptText.trim() !== ''
      );

      if (tagAlreadyExists) {
        showToast('info', 'Tag Already Exists', 'This transcript text is already bookmarked');
        return;
      }

      let bookmarkEventData = null;
      let eventType: 'bookmark-added' | 'bookmark-updated' = 'bookmark-added';

      if (existing) {
        // UPDATE EXISTING BOOKMARK - Can't delete, only update
        const updatedTags = [
          ...(existing.tags || []), 
          {
            position: currentTranscriptPosition,
            text: currentTranscriptText || `Bookmarked at ${currentTranscriptPosition}`
          }
        ];
        
        const response = await fetchWithAuth(`http://192.168.1.8:8000/api/v1/bookmarks/${existing._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ 
            tags: updatedTags,
            position: video.index + 1,
            isActive: true,
            userId
          })
        });

        const updatedBookmark = await response.json();
        bookmarkEventData = updatedBookmark;
        eventType = 'bookmark-updated';

        setBookmarks(prev =>
          prev.map(b =>
            b._id.toString() === existing._id.toString()
              ? { 
                  ...b, 
                  tags: updatedTags, 
                  position: video.index + 1,
                  isActive: true 
                }
              : b
          )
        );
        
        showToast('success', 'Bookmark Updated', `Added tag to existing bookmark for "${video.title}"`);
      } else {
        // CREATE NEW BOOKMARK
        const payload = {
          userId,
          courseId: video.courseId || courseId,
          sectionId: video._id,
          contentId: video._id,
          title: video.title || 'Untitled Video',
          position: video.index + 1,
          tags: [{
            position: currentTranscriptPosition,
            text: currentTranscriptText || `Bookmarked at ${currentTranscriptPosition}`
          }],
          isActive: true,
        };

        const res = await fetchWithAuth(`http://192.168.1.8:8000/api/v1/bookmarks`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
        const newBookmark = await res.json();
        bookmarkEventData = newBookmark;
        eventType = 'bookmark-added';
        
        setBookmarks((prev) => [...prev, newBookmark]);
        
        showToast('success', 'Bookmark Created', `New bookmark saved for "${video.title}"`);
      }
      
      // EMIT BOOKMARK EVENT
      if (bookmarkEventData) {
        bookmarkEventBus.emit(eventType, bookmarkEventData);
      }
      
      // Show toast message about bookmark management
      setTimeout(() => {
        showToast('info', 'Bookmark Management', 'Bookmarks can be managed at the bookmark page');
      }, 1500);
      
      // Refresh bookmark list via prop callback
      if (onBookmarkUpdate) {
        onBookmarkUpdate();
      }
      
    } catch (err) {
      console.error('Bookmark toggle failed', err);
      showToast('error', 'Error', 'Failed to save bookmark. Please try again.');
    }
  };

  // Group videos by section
  const grouped = useMemo(() => {
    const map = {};
    items.forEach((item, i) => {
      const section = item.section || 'Uncategorized';
      if (!map[section]) map[section] = [];
      map[section].push({ ...item, index: i });
    });
    return map;
  }, [items]);

  if (loading) return <div>Loading videos...</div>;

  return (
    <div>
      {Object.keys(grouped).map((section) => (
        <div key={section} style={{ marginBottom: 12 }}>
          <h4
            style={{
              margin: '8px 0',
              color: '#222',
              borderBottom: '1px solid #eee',
              paddingBottom: 6,
              fontSize: 13,
            }}
          >
            {section}
          </h4>
          {grouped[section].map((video) => {
            const bookmarked = isBookmarked(video._id);
            const isActive = activeVideoId === video._id;
            
            return (
              <div
                key={video._id}
                style={{
                  padding: '8px 10px',
                  marginBottom: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  background: isActive ? '#eef6ff' : 'transparent',
                  fontWeight: isActive ? 700 : 500,
                  color: isActive ? '#003366' : '#0b63b7',
                  borderRadius: 6,
                  border: isActive ? '2px solid #003366' : 'none',
                }}
                onClick={() => handleVideoClick(video)}
                role="button"
                tabIndex={0}
              >
                <span>{video.title}</span>
                <i
                  className={`pi ${bookmarked ? 'pi-bookmark-fill' : 'pi-bookmark'}`}
                  style={{
                    fontSize: 18,
                    color: bookmarked ? '#ffb400' : '#aaa',
                    cursor: 'pointer',
                    marginLeft: 10,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleBookmark(video);
                  }}
                  aria-label="Toggle bookmark"
                />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}