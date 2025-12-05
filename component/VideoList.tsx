'use client';
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { fetchWithAuth } from '@/utils/fetchWithAuth';
import { useAuth } from '@/context/AuthContext';
import { courseService } from '@/services/courseService';
import { showToast } from '@/component/ToastProvider';
import { bookmarkEventBus } from '@/utils/BookmarkEventBus';

export default function VideoList({ 
  index, 
  handleVideoClick, 
  courseId, 
  userId, 
  activeVideoId,
  currentTranscriptText = '',
  currentTranscriptPosition = '00:00',
  onBookmarkUpdate,
  videos
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarks, setBookmarks] = useState([]);
  const { token, user, isAuthenticated } = useAuth();
  const [activeVideo, setActiveVideo] = useState(activeVideoId);

  // Update active video when prop changes
  useEffect(() => {
    setActiveVideo(activeVideoId);
  }, [activeVideoId]);

  useEffect(() => {
    if (videos && videos.length > 0) {
      setItems(videos);
      setLoading(false);
    } else {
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
    }
  }, [courseId, token, videos]);

  // Load bookmarks - wrapped in useCallback to prevent infinite re-renders
  const loadBookmarks = useCallback(async () => {
    if (!courseId || !userId) {
      setBookmarks([]);
      return;
    }

    try {
      const existingBookmarks = await courseService.getSectionBookmarks(courseId, userId);
      setBookmarks(existingBookmarks || []);
      console.log('Bookmarks loaded:', existingBookmarks?.length || 0);
    } catch (err) {
      console.error('Failed to load bookmarks', err);
    }
  }, [courseId, userId, token]);

  // Initial load of bookmarks
  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

  // Listen for bookmark state changes
  useEffect(() => {
    console.log('VideoList: Setting up bookmark event listeners for course:', courseId);
    
    // Handle bookmark deletion
    const handleBookmarkDeleted = (event, data) => {
      console.log('VideoList: Received bookmark-deleted event:', data);
      
      if (data.courseId === courseId) {
        // Refresh bookmarks to get updated state
        loadBookmarks();
      }
    };

    // Handle bookmark state changes (active/inactive)
    const handleBookmarkStateChanged = (event, data) => {
      console.log('VideoList: Received bookmark-state-changed event:', data);
      
      if (data.courseId === courseId) {
        // Refresh bookmarks to get updated state
        loadBookmarks();
      }
    };

    // Handle bookmark updates
    const handleBookmarkUpdated = (event, data) => {
      console.log('VideoList: Received bookmark-updated event:', data);
      
      if (data.courseId === courseId) {
        // Refresh bookmarks to get updated state
        loadBookmarks();
      }
    };

    // Handle bookmark additions
    const handleBookmarkAdded = (event, data) => {
      console.log('VideoList: Received bookmark-added event:', data);
      
      if (data.courseId === courseId) {
        // Refresh bookmarks to get updated state
        loadBookmarks();
      }
    };

    // Subscribe to all bookmark events
    const unsubscribeDeleted = bookmarkEventBus.subscribe('bookmark-deleted', handleBookmarkDeleted);
    const unsubscribeStateChanged = bookmarkEventBus.subscribe('bookmark-state-changed', handleBookmarkStateChanged);
    const unsubscribeUpdated = bookmarkEventBus.subscribe('bookmark-updated', handleBookmarkUpdated);
    const unsubscribeAdded = bookmarkEventBus.subscribe('bookmark-added', handleBookmarkAdded);
    const unsubscribeSetActive = bookmarkEventBus.subscribe('set-active-video', (event, data) => {
      console.log('VideoList: Received set-active-video event:', data);
      
      if (data.courseId === courseId && data.contentId) {
        setActiveVideo(data.contentId);
        
        const videoElement = document.querySelector(`[data-video-id="${data.contentId}"]`);
        if (videoElement) {
          videoElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    });

    return () => {
      unsubscribeDeleted();
      unsubscribeStateChanged();
      unsubscribeUpdated();
      unsubscribeAdded();
      unsubscribeSetActive();
    };
  }, [courseId, loadBookmarks]);

  const isBookmarked = (contentId) => {
    // Check if any active bookmark exists for this content
    return bookmarks.some((b) => 
      b.contentId === contentId && 
      b.isActive === true
    );
  };

  const toggleBookmark = async (video) => {
    if (!userId) {
      console.warn('Cannot toggle bookmark without auth token');
      return;
    }

    try {
      const existing = bookmarks.find(
        (b) => b.sectionId === video._id
      );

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

        // Update local state immediately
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
        
        // Update local state immediately
        setBookmarks((prev) => [...prev, newBookmark]);
        
        showToast('success', 'Bookmark Created', `New bookmark saved for "${video.title}"`);
      }
      
      if (bookmarkEventData) {
        bookmarkEventBus.emit(eventType, bookmarkEventData);
      }
      
      setTimeout(() => {
        showToast('info', 'Bookmark Management', 'Bookmarks can be managed at the bookmark page');
      }, 1500);
      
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
            const isActive = activeVideo === video._id;
            
            return (
              <div
                key={video._id}
                data-video-id={video._id}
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
                  transition: 'all 0.2s ease',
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
                    transition: 'color 0.3s ease',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleBookmark(video);
                  }}
                  aria-label={bookmarked ? "Remove bookmark" : "Add bookmark"}
                  title={bookmarked ? "Bookmarked - Click to update" : "Click to bookmark"}
                />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}