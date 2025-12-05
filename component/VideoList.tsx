'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { fetchWithAuth } from '@/utils/fetchWithAuth';
import { useAuth } from '@/context/AuthContext';
import { courseService } from '@/services/courseService';

export default function VideoList({ index, handleVideoClick, courseId, userId, activeVideoId }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarks, setBookmarks] = useState([]);
  const { token, user, isAuthenticated } = useAuth();

  console.log('VideoList props - activeVideoId:', activeVideoId); // Debug log

  useEffect(() => {
    const fetchVideos = async () => {
      setLoading(true);
      try {
        const res = await fetchWithAuth(`http://192.168.1.8:8000/api/v1/courses/${courseId}/contents`);
        
        if (!res.ok) throw new Error('Failed to fetch videos');
        const data = await res.json();
        setItems(data);
        console.log('Videos loaded:', data.length); // Debug log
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

      if (existing) {
        await fetchWithAuth(`http://192.168.1.8:8000/api/v1/bookmarks/${existing._id}`, {
          method: 'PUT',
          body: `{"isActive": ${!existing.isActive}, "userId":"${userId}"}`
        });

        setBookmarks(prev =>
          prev.map(b =>
            b._id.toString() === existing._id.toString()
              ? { ...b, isActive: !b.isActive }
              : b
          )
        );
      } else {
        const payload = {
          userId,
          courseId: video.courseId,
          sectionId: video._id,
          contentId: video._id,
          title: video.title,
          isActive: true,
        };

        const res = await fetchWithAuth(`http://192.168.1.8:8000/api/v1/bookmarks`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const newBookmark = await res.json();
        setBookmarks((prev) => [...prev, newBookmark]);
      }
    } catch (err) {
      console.error('Bookmark toggle failed', err);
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
            
            //console.log('Video:', video._id, 'isActive:', isActive); // Debug log
            // TODO - Too Many calls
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