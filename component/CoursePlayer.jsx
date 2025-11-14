'use client';
import { useState, useRef, useEffect } from 'react';
import ReactPlayer from 'react-player';
import { Button } from 'primereact/button';
import VideoList from './VideoList';
import Transcript from './Transcript';

export default function CoursePlayer({ userId = '690eb31ac1b11a5da024a7c8', courseId }) {
  const [index, setIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('videos');
  const [bookmarks, setBookmarks] = useState([]);
  const playerRef = useRef(null);
  const [active, setActive] = useState({});

  const videoBaseURL = `http://localhost:4000/api/video/${active.courseTitle}/${active.section}/`;
  const videoUrl =
    active.youTubeURL ||
    active.youTubePlayListURL ||
    `${videoBaseURL}/${active.videoFilename}` ||
    'https://samplelib.com/lib/preview/mp4/sample-5s.mp4';

  const token = localStorage.getItem('token'); // auth token if needed

    // --- video player progress ---
  const handleProgress = (state) => setCurrentTime(state.playedSeconds);
  // --- video click ---
  const handleVideoClick = (i) => {
    //active = i;
    setActive(i);
    //console.log(i);
    //setIndex(i);
    setPlaying(false);
    setTimeout(() => setPlaying(true), 80);
  };

  // --- bookmark functions ---
  const isBookmarked = (sectionId, contentId) =>
    {
    console.log(`${sectionId} - ${contentId}`)
      bookmarks.some((b) => b.sectionId === sectionId && b.contentId === contentId && b.isActive);
    }

  const toggleBookmark = async (video) => {
    console.log(video)
    try {
      const existing = bookmarks.find(
        (b) => b.sectionId === video.sectionId && b.contentId === video._id
      );

      if (existing) {
        await fetch(`http://localhost:8000/api/v1/bookmarks/${existing._id}`, { method: 'DELETE' });
        setBookmarks((prev) => prev.filter((b) => b._id !== existing._id));
      } else {
        const payload = {
          userId,
          courseId: video.courseId,
          sectionId: video._id,
          contentId: video._id,
          title: video.title,
          isActive: true,
        };
        const res = await fetch(`http://localhost:8000/api/v1/bookmarks`, {
          method: 'POST',
          headers: {
             'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
           },
          body: JSON.stringify(payload),
        });
        const newB = await res.json();
        setBookmarks((prev) => [...prev, newB]);
      }
    } catch (err) {
      console.error('Bookmark toggle failed', err);
    }
  };

  const SIDEBAR_PERCENT = '30%';
  const SIDEBAR_MAX_WIDTH = 420;
  const COLLAPSED_WIDTH = 36;

  return (
    <div style={{ padding: 16, width: '100%', margin: 0, boxSizing: 'border-box', overflowX: 'hidden' }}>
      <div style={{ marginBottom: 12, textAlign: 'left', fontWeight: 700, fontSize: 18 }}>
        {active.section} <br /> Lesson: {active.videoFilename || active.title || '—'}
      </div>

      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'stretch', height: 520 }}>
        {/* Player */}
        <div style={{ flex: 1, background: 'black', borderRadius: 8, overflow: 'hidden', position: 'relative' }}>
          <ReactPlayer
            ref={playerRef}
            url={videoUrl}
            playing={playing}
            controls
            width="100%"
            height="100%"
            onProgress={handleProgress}
          />
        </div>

        {/* Sidebar */}
        <div
          style={{
            width: sidebarOpen ? SIDEBAR_PERCENT : COLLAPSED_WIDTH,
            maxWidth: sidebarOpen ? SIDEBAR_MAX_WIDTH : COLLAPSED_WIDTH,
            transition: 'width 260ms ease, max-width 260ms ease',
            display: 'flex',
            flexDirection: 'column',
            borderLeft: '1px solid #e6e6e6',
            overflow: 'hidden',
            background: sidebarOpen ? '#fff' : '#f5f5f5',
          }}
        >
          {sidebarOpen ? (
            <>
              {/* Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderBottom: '1px solid #eee',
                  background: '#fafafa',
                  flexShrink: 0,
                }}
              >
                <div style={{ fontWeight: 600 }}>Course Sidebar</div>
                <Button icon="pi pi-angle-left" className="p-button-text" onClick={() => setSidebarOpen(false)} />
              </div>

              {/* Tabs */}
              <div style={{ display: 'flex', gap: 8, padding: '8px 10px', borderBottom: '1px solid #eee' }}>
                <button
                  onClick={() => setActiveTab('videos')}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 6,
                    border: 'none',
                    background: activeTab === 'videos' ? '#eef6ff' : 'transparent',
                    cursor: 'pointer',
                    fontWeight: activeTab === 'videos' ? 700 : 500,
                  }}
                >
                  Video List
                </button>
                <button
                  onClick={() => setActiveTab('transcript')}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 6,
                    border: 'none',
                    background: activeTab === 'transcript' ? '#eef6ff' : 'transparent',
                    cursor: 'pointer',
                    fontWeight: activeTab === 'transcript' ? 700 : 500,
                  }}
                >
                  Lesson Transcript
                </button>
              </div>

              {/* Content */}
              <div style={{ flex: 1, overflow: 'auto', padding: 10 }}>
                {activeTab === 'videos' && (
                  <VideoList
                    index={index}
                    handleVideoClick={handleVideoClick}
                    bookmarks={bookmarks}
                    toggleBookmark={toggleBookmark}
                    isBookmarked={isBookmarked}
                    course = {courseId}
                  />
                )}

                {activeTab === 'transcript' && (
                  <Transcript
                    active={active}
                    currentTime={currentTime}
                    handleSeek={(time) => playerRef.current.seekTo(time, 'seconds')}
                    token={token}
                  />
                )}
              </div>
            </>
          ) : (
            <div
              style={{
                width: COLLAPSED_WIDTH,
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Button
                icon="pi pi-angle-right"
                className="p-button-rounded p-button-text"
                onClick={() => setSidebarOpen(true)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}