'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { fetchWithAuth } from '@/utils/fetchWithAuth';
import { useAuth } from '@/context/AuthContext';
import { courseService } from '@/services/courseService';

export default function VideoList({ index, handleVideoClick, courseId, userId }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarks, setBookmarks] = useState([]);
  const { token, user, isAuthenticated } = useAuth();
  //userId ='691c7c20cd9a938e4f8b1592';
  //alert("VideoList " + userId +isAuthenticated) ;//= "691c7c20cd9a938e4f8b1592"; 

  
  //const token = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2OTBlYjMxYWMxYjExYTVkYTAyNGE3YzgiLCJlbWFpbCI6Im0udmluZWV0c2hhcm1hQGdtYWlsLmNvbSIsImlzX2FkbWluIjpmYWxzZSwiZXhwIjoxNzYyODY0NzUzfQ.-NmDJaO9iyy92b4Xb7TUlojjsbYyeUwZ26UR30ff-5E`
  useEffect(() => {
    const fetchVideos = async () => {
      // TODO - Need to verify this info
      // if (isAuthenticated) {
      //   setItems([]);
      //   setLoading(false);
      //   return;
      // }
  
      setLoading(true);
      try {
        //const res = await fetchWithAuth(`http://localhost:8000/api/v1/courses/${courseId}/contents`);
        const res = await fetchWithAuth(`http://192.168.1.8:8000/api/v1/courses/${courseId}/contents`);
        
        if (!res.ok) throw new Error('Failed to fetch videos');
        const data = await res.json();
        setItems(data);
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
      // * Check caarefullly with OAuth enabled
      //if (!courseId || !userId || !token) {
      if (!courseId || !userId ) {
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
    //bookmarks.some((b) => b.contentId === contentId );// && b.isActive);
    bookmarks.some((b) => b.contentId === contentId && b.isActive);


  const toggleBookmark = async (video) => {
    //if (!token) {
    if (!userId) {
      console.warn('Cannot toggle bookmark without auth token');
      return;
    }

    try {
      const existing = bookmarks.find(
        (b) => b.sectionId === video._id
      );
        console.log("Update Bookmark");

      if (existing) {
        // TODO - use toggleBookmarkActive in courseService
        await fetchWithAuth(`http://192.168.1.8:8000/api/v1/bookmarks/${existing._id}`, {
          method: 'PUT',
          body: `{"isActive": "${!existing.isActive}", "userId":"${userId}"}`
          }
          
        );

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

        //const res = await fetchWithAuth(`http://localhost:8000/api/v1/bookmarks`, {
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
                  background: video.index === index ? '#eef6ff' : 'transparent',
                  fontWeight: video.index === index ? 700 : 500,
                  color: video.index === index ? '#003366' : '#0b63b7',
                  borderRadius: 6,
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
