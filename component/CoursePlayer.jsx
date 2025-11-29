'use client';
import { useState, useRef, useEffect } from 'react';
import ReactPlayer from 'react-player';
import { Button } from 'primereact/button';
import VideoList from './VideoList';
import Transcript from './Transcript';
import { courseService } from '@/services/courseService';

export default function CoursePlayer({ course, userId, courseId }) {
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('videos');
  const [active, setActive] = useState({});
  const playerRef = useRef(null);
  
  // Track last API call time
  const lastApiCallRef = useRef(0);

  const videoBaseURL = `http://192.168.1.8:4000/api/video/${active.courseTitle}/${active.section}/`;
  const videoUrl = active.youTubeURL || `${videoBaseURL}/${active.videoFilename}` || 'https://samplelib.com/lib/preview/mp4/sample-5s.mp4';

  // Save progress only if 30 seconds passed since last API call
  const saveProgress = async () => {
    if (!active._id || !courseId || !userId) return;

    const now = Date.now();
    const timeSinceLastCall = now - lastApiCallRef.current;

    // Only save if 30 seconds have passed since last API call
    if (timeSinceLastCall < 30000) {
      return;
    }

    try {
      const progressData = {
        userId,
        courseId,
        sectionId: active.sectionId || active._id,
        contentId: active._id,
        title: active.videoFilename || active.title || 'Untitled Video',
        description: active.description || `Video from ${course?.title || 'Unknown Course'}`,
        thumbnail: active.thumbnail || course?.courseImg || '',
        currentTime: Math.floor(currentTime),
        duration: Math.floor(duration),
        progressPercentage: duration > 0 ? Math.round((currentTime / duration) * 100) : 0,
        lastWatchedAt: new Date().toISOString(),
        completed: duration > 0 && currentTime >= duration * 0.95,
        isActive: true,
      };

      console.log('💾 Saving progress at', Math.floor(currentTime), 'seconds');
      await courseService.updateContinueWatchingProgress(progressData);
      lastApiCallRef.current = now;
      
    } catch (error) {
      console.error('Failed to save progress:', error);
    }
  };

  // Handle video progress - only save every 30 seconds
  const handleProgress = (state) => {
    setCurrentTime(state.playedSeconds);
    
    // Only attempt to save if video is playing
    if (playing) {
      saveProgress();
    }
  };

  const handleDuration = (duration) => {
    setDuration(duration);
  };

  const handleVideoClick = async (video) => {
    // Save current video before switching
    if (active._id) {
      await saveProgress();
    }
    
    setActive(video);
    setCurrentTime(0);
    lastApiCallRef.current = 0; // Reset timer for new video
    setPlaying(true);
  };

  const handleSeek = (time) => {
    if (playerRef.current) {
      playerRef.current.seekTo(time, 'seconds');
      setCurrentTime(time);
    }
  };

  // Save when video ends
  const handleEnded = () => {
    setCurrentTime(duration);
    saveProgress();
  };

  // Save when component unmounts
  useEffect(() => {
    return () => {
      if (active._id) {
        saveProgress();
      }
    };
  }, [active._id]);

  // Load previous progress when video changes
  useEffect(() => {
    const loadPreviousProgress = async () => {
      if (!active._id || !courseId || !userId) return;

      try {
        const progress = await courseService.getContinueWatchingProgress(courseId, userId);
        if (progress && progress.contentId === active._id && playerRef.current) {
          playerRef.current.seekTo(progress.currentTime, 'seconds');
          setCurrentTime(progress.currentTime);
        }
      } catch (error) {
        console.error('Failed to load previous progress:', error);
      }
    };

    loadPreviousProgress();
  }, [active._id, courseId, userId]);

  const SIDEBAR_PERCENT = '30%';
  const SIDEBAR_MAX_WIDTH = 420;
  const COLLAPSED_WIDTH = 36;

  const ProgressIndicator = () => {
    const timeSinceLastSave = Date.now() - lastApiCallRef.current;
    const secondsSinceLastSave = Math.floor(timeSinceLastSave / 1000);
    
    return (
      <div style={{
        position: 'absolute',
        top: 10,
        right: 10,
        background: 'rgba(0,0,0,0.7)',
        color: 'white',
        padding: '4px 8px',
        borderRadius: 4,
        fontSize: 12,
        zIndex: 10,
      }}>
        Progress: {duration > 0 ? Math.round((currentTime / duration) * 100) : 0}%
        <div style={{ fontSize: 10, opacity: 0.8 }}>
          Time: {Math.floor(currentTime)}s
          <br />
          Last API: {secondsSinceLastSave}s ago
        </div>
      </div>
    );
  };

  return (
    <div style={{ padding: 16, width: '100%', margin: 0, boxSizing: 'border-box', overflowX: 'hidden' }}>
      <div style={{ marginBottom: 12, textAlign: 'left', fontWeight: 700, fontSize: 16 }}>
        {active.section} <br /> {active.videoFilename || active.title}
        {duration > 0 && (
          <span style={{ fontSize: 14, fontWeight: 400, color: '#666', marginLeft: 8 }}>
            ({Math.floor(currentTime)}s / {Math.floor(duration)}s)
          </span>
        )}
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
            onDuration={handleDuration}
            onEnded={handleEnded}
          />
          <ProgressIndicator />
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

              <div style={{ flex: 1, overflow: 'auto', padding: 10 }}>
                {activeTab === 'videos' && (
                  <VideoList
                    handleVideoClick={handleVideoClick}
                    courseId={courseId}
                    userId={userId}
                  />
                )}

                {activeTab === 'transcript' && (
                  <Transcript
                    active={active}
                    currentTime={currentTime}
                    handleSeek={handleSeek}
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