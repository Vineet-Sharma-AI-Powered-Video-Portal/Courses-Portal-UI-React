'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import ReactPlayer from 'react-player';
import { Button } from 'primereact/button';
import VideoList from './VideoList';
import Transcript from './Transcript';
import { courseService } from '@/services/courseService';
import { fetchWithAuth } from '@/utils/fetchWithAuth';
import { useAuth } from '@/context/AuthContext';

export default function CoursePlayer({ course, userId, courseId}) {
  const [index, setIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false); // Start with false, will auto-play first video
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('videos');
  const playerRef = useRef(null);
  const [active, setActive] = useState({});
  const [videos, setVideos] = useState([]); // Store videos list for auto-playing first video
  const [firstVideoLoaded, setFirstVideoLoaded] = useState(false); // Track if first video is loaded
  const progressIntervalRef = useRef(null);
  const lastSavedTimeRef = useRef(0);
  const lastSaveTimeRef = useRef(0); // Track when we last saved
  const { token } = useAuth();
  
  const videoBaseURL = `http://192.168.1.8:4000/api/video/${active.courseTitle}/${active.section}/`;
  
  const videoUrl =
    active.youTubeURL ||
    active.youTubePlayListURL ||
    `${videoBaseURL}/${active.videoFilename}` ||
    'https://samplelib.com/lib/preview/mp4/sample-5s.mp4';

  // Load videos when component mounts - only for auto-playing first video
  useEffect(() => {
    const loadVideosForAutoPlay = async () => {
      // Only load if we don't have an active video and need to auto-play first video
      if (!active._id) {
        try {
          const res = await fetchWithAuth(`http://192.168.1.8:8000/api/v1/courses/${courseId}/contents`);
          
          if (!res.ok) throw new Error('Failed to fetch videos');
          const data = await res.json();
          setVideos(data);
          
          // Auto-select first video if available
          if (data.length > 0) {
            const firstVideo = data[0];
            setActive(firstVideo);
            setFirstVideoLoaded(true);
            
            // Load previous progress for first video
            if (courseId && userId) {
              const loadPreviousProgress = async () => {
                try {
                  const progress = await courseService.getContinueWatchingProgress(courseId, userId);
                  if (progress && progress.contentId === firstVideo._id) {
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
            }
          }
        } catch (err) {
          console.error('Error loading videos for auto-play:', err);
        }
      }
    };

    loadVideosForAutoPlay();
  }, [courseId, userId, active._id]); // Only run if no active video

  // Auto-play first video when it's loaded and ready
  useEffect(() => {
    if (firstVideoLoaded && active._id) {
      // Small delay to ensure player is ready
      const timer = setTimeout(() => {
        setPlaying(true);
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [firstVideoLoaded, active._id]);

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
      lastSaveTimeRef.current = Date.now(); // Update last save time
      
    } catch (error) {
      console.error('Failed to save progress:', error);
    }
  }, [active, courseId, userId, currentTime, duration, course]);

  // Set up progress saving interval - CHANGED TO 10 SECONDS
  useEffect(() => {
    if (playing && duration > 0) {
      // Clear existing interval
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }

      // Set up new interval to save every 10 seconds instead of 5
      progressIntervalRef.current = setInterval(() => {
        const now = Date.now();
        // Only save if at least 10 seconds have passed since last save
        if (now - lastSaveTimeRef.current >= 10000) {
          saveProgress();
        }
      }, 10000); // Check every 10 seconds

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
    lastSaveTimeRef.current = 0; // Reset save timer
    setPlaying(true); // Auto-play when user selects a video
    setFirstVideoLoaded(false); // Reset first video flag since user is manually selecting
  };

  const handleSeek = (time) => {
    if (playerRef.current) {
      playerRef.current.seekTo(time, 'seconds');
      setCurrentTime(time);
    }
  };

  const handlePlayPause = () => {
    setPlaying(!playing);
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

  // Loading state for videos
  if (videos.length === 0 && !active._id) {
    return (
      <div style={{ padding: 16, width: '100%', margin: 0, boxSizing: 'border-box', overflowX: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
          <div>Loading course content...</div>
        </div>
      </div>
    );
  }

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
            onReady={() => {
              // Auto-play when player is ready (for first video)
              if (firstVideoLoaded && !playing) {
                setPlaying(true);
              }
            }}
          />
          <ProgressIndicator />
          
          {/* Play/Pause overlay for better UX */}
          {!playing && currentTime === 0 && (
            <div 
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(0,0,0,0.3)',
                cursor: 'pointer'
              }}
              onClick={handlePlayPause}
            >
              <div style={{
                width: 80,
                height: 80,
                background: 'rgba(255,255,255,0.9)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 24,
                color: '#000'
              }}>
                ▶
              </div>
            </div>
          )}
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
                    activeVideoId={active._id} // Pass active video to highlight it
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