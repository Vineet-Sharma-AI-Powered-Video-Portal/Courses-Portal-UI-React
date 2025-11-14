'use client';
import React, { useEffect, useState, useMemo } from 'react';

export default function VideoList({ index, handleVideoClick, bookmarks, toggleBookmark, isBookmarked, course }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('token'); // auth token if needed

  //const token = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2OTBlYjMxYWMxYjExYTVkYTAyNGE3YzgiLCJlbWFpbCI6Im0udmluZWV0c2hhcm1hQGdtYWlsLmNvbSIsImlzX2FkbWluIjpmYWxzZSwiZXhwIjoxNzYyODY0NzUzfQ.-NmDJaO9iyy92b4Xb7TUlojjsbYyeUwZ26UR30ff-5E`
  useEffect(() => {
    console.log(token);
    const fetchVideos = async () => {
      try {
        //const token = localStorage.getItem('token'); // auth token if needed
        //const res = await fetch(`http://localhost:8000/api/v1/courses`,
        //Filter fields
        const res = await fetch(`http://localhost:8000/api/v1/courses/${course}/contents`, 
            {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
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
  }, []);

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
            console.log(video.sectionId);
            const bookmarked = isBookmarked(video.sectionId, video._id);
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
