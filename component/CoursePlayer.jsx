'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import ReactPlayer from 'react-player';
import { Button } from 'primereact/button';
import VideoList from './VideoList';
import Transcript from './Transcript';
import { courseService } from '@/services/courseService';

export default function CoursePlayer({ course, userId, courseId}) {
  const [index, setIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('videos');
  const playerRef = useRef(null);
  const [active, setActive] = useState({});
  const progressIntervalRef = useRef(null);
  const lastSavedTimeRef = useRef(0);
  //alert("Course Player " + userId)
  //const videoBaseURL = `http://localhost:4000/api/video/${active.courseTitle}/${active.section}/`;
  const videoBaseURL = `http://192.168.1.8:4000/api/video/${active.courseTitle}/${active.section}/`;
  
  const videoUrl =
    active.youTubeURL ||
    active.youTubePlayListURL ||
    `${videoBaseURL}/${active.videoFilename}` ||
    'https://samplelib.com/lib/preview/mp4/sample-5s.mp4';

    //userId = '691c7c20cd9a938e4f8b1592';
  // Save progress to continueWatching collection
  const saveProgress = useCallback(async () => {
    if (!active._id || !courseId || !userId || currentTime === lastSavedTimeRef.current) {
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
        completed: duration > 0 && currentTime >= duration * 0.95, // 95% watched considered completed
        isActive: true,
      };

      await courseService.updateContinueWatchingProgress(progressData);
      lastSavedTimeRef.current = currentTime;
      
    } catch (error) {
      console.error('Failed to save progress:', error);
    }
  }, [active, courseId, userId, currentTime, duration, course]);

  // Set up progress saving interval
  useEffect(() => {
    if (playing && duration > 0) {
      // Clear existing interval
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }

      // Set up new interval to save every 60 seconds
      // progressIntervalRef.current = setInterval(() => {
      //   saveProgress();
      // }, 5000); // 60 seconds

      // Save immediately when starting to play
      //saveProgress();

      return () => {
        if (progressIntervalRef.current) {
          clearInterval(progressIntervalRef.current);
        }
      };
    }
  }, [playing, duration, saveProgress]);

  // Save progress when component unmounts or video changes
  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      // Save final progress when leaving
      saveProgress();
    };
  }, [saveProgress]);

  // Load previous progress when video changes
  useEffect(() => {
    const loadPreviousProgress = async () => {
      if (!active._id || !courseId || !userId) return;

      try {
        const progress = await courseService.getContinueWatchingProgress(courseId, userId);
        if (progress && progress.contentId === active._id) {
          // Seek to the last watched position
          if (playerRef.current && progress.currentTime > 0) {
            playerRef.current.seekTo(progress.currentTime, 'seconds');
            setCurrentTime(progress.currentTime);
            lastSavedTimeRef.current = progress.currentTime;
          }
        }
      } catch (error) {
        console.error('Failed to load previous progress:', error);
      }
    };

    loadPreviousProgress();
  }, [active._id, courseId, userId]);

  // Video player event handlers
  const handleProgress = (state) => {
    setCurrentTime(state.playedSeconds);
  };

  const handleDuration = (duration) => {
    setDuration(duration);
  };

  const handleVideoClick = async (video) => {
    // Save progress for current video before switching
    await saveProgress();
    
    // Reset progress tracking for new video
    setActive(video);
    setCurrentTime(0);
    lastSavedTimeRef.current = 0;
    setPlaying(false);
    
    setTimeout(() => {
      setPlaying(true);
    }, 80);
  };

  const handleSeek = (time) => {
    if (playerRef.current) {
      playerRef.current.seekTo(time, 'seconds');
      setCurrentTime(time);
      // Save progress immediately after seeking
      //setTimeout(saveProgress, 1000);
    }
  };

  const SIDEBAR_PERCENT = '30%';
  const SIDEBAR_MAX_WIDTH = 420;
  const COLLAPSED_WIDTH = 36;

  // Progress display component
  const ProgressIndicator = () => (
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
      {lastSavedTimeRef.current > 0 && (
        <div style={{ fontSize: 10, opacity: 0.8 }}>
          Saved: {Math.floor(lastSavedTimeRef.current)}s
        </div>
      )}
    </div>
  );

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
            onEnded={() => {
              // Mark as completed when video ends
              setCurrentTime(duration);
              saveProgress();
            }}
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