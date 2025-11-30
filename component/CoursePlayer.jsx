'use client';
import { useState, useRef, useEffect } from 'react';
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
  const [playing, setPlaying] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('videos');
  const playerRef = useRef(null);
  const [active, setActive] = useState({});
  const [videos, setVideos] = useState([]);
  const [firstVideoLoaded, setFirstVideoLoaded] = useState(false);
  
  // Progress tracking refs
  const lastSaveTimeRef = useRef(0);
  const { token } = useAuth();
  
  const videoBaseURL = `http://192.168.1.8:4000/api/video/${active.courseTitle}/${active.section}/`;
  
  const videoUrl =
    active.youTubeURL ||
    active.youTubePlayListURL ||
    `${videoBaseURL}/${active.videoFilename}` ||
    'https://samplelib.com/lib/preview/mp4/sample-5s.mp4';

  // Load videos when component mounts
  useEffect(() => {
    const loadVideosForAutoPlay = async () => {
      if (!active._id) {
        try {
          const res = await fetchWithAuth(`http://192.168.1.8:8000/api/v1/courses/${courseId}/contents`);
          
          if (!res.ok) throw new Error('Failed to fetch videos');
          const data = await res.json();
          setVideos(data);
          
          if (data.length > 0) {
            const firstVideo = data[0];
            setActive(firstVideo);
            setFirstVideoLoaded(true);
          }
        } catch (err) {
          console.error('Error loading videos for auto-play:', err);
        }
      }
    };

    loadVideosForAutoPlay();
  }, [courseId, userId, active._id]);

  // Auto-play first video when ready
  useEffect(() => {
    if (firstVideoLoaded && active._id) {
      const timer = setTimeout(() => {
        setPlaying(true);
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [firstVideoLoaded, active._id]);

  // Save progress to continueWatching collection
  const saveProgress = async () => {
    if (!active._id || !courseId || !userId || !playing) {
      return;
    }

    const now = Date.now();
    const timeSinceLastSave = now - lastSaveTimeRef.current;

    // Only save if 30 seconds have passed since last save
    if (timeSinceLastSave < 30000) {
      return;
    }

    try {
      const progressData = {
        userId,
        courseId,
        sectionId: active.sectionId || active._id,
        contentId: active._id,
        // Required fields from ContinueWatching type
        courseTitle: course?.title || active.courseTitle || 'Unknown Course',
        sectionTitle: active.section || 'Unknown Section',
        videoTitle: active.title || active.videoFilename || 'Untitled Video',
        videoFile: active.videoFilename || '',
        // Original fields
        title: active.videoFilename || active.title || 'Untitled Video',
        description: active.description || `Video from ${course?.title || 'Unknown Course'}`,
        thumbnail: active.thumbnail || course?.courseImg || '',
        currentTime: Math.floor(currentTime),
        duration: Math.floor(duration),
        progressPercentage: duration > 0 ? Math.round((currentTime / duration) * 100) : 0,
        lastWatchedAt: new Date().toISOString(),
        completed: duration > 0 && currentTime >= duration * 0.95,
        isActive: true,
        deviceInfo: {
          platform: typeof window !== 'undefined' ? window.navigator.platform : 'Unknown',
          browser: typeof window !== 'undefined' ? getBrowserName() : 'Unknown',
          deviceType: getDeviceType(),
          userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'Unknown',
          ipAddress: '127.0.0.1', // This would typically come from your backend
          isMobile: /iPhone|iPad|iPod|Android/i.test(typeof window !== 'undefined' ? window.navigator.userAgent : ''),
          isTablet: /iPad|Android/i.test(typeof window !== 'undefined' ? window.navigator.userAgent : '') && !/Mobile/i.test(typeof window !== 'undefined' ? window.navigator.userAgent : ''),
          isDesktop: !/iPhone|iPad|iPod|Android/i.test(typeof window !== 'undefined' ? window.navigator.userAgent : '')
        }
      };

      //console.log('Saving progress at:', Math.floor(currentTime), 'seconds');
      //console.log('Progress data:', progressData);
      await courseService.updateContinueWatchingProgress(progressData);
      lastSaveTimeRef.current = now;
      
    } catch (error) {
      console.error('Failed to save progress:', error);
    }
  };

  // Helper function to get browser name
  const getBrowserName = () => {
    if (typeof window === 'undefined') return 'Unknown';
    
    const userAgent = window.navigator.userAgent;
    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Edge';
    return 'Unknown';
  };

  // Helper function to get device type
  const getDeviceType = () => {
    if (typeof window === 'undefined') return 'Desktop';
    
    const userAgent = window.navigator.userAgent;
    if (/Mobile/i.test(userAgent)) return 'Mobile';
    if (/Tablet|iPad/i.test(userAgent)) return 'Tablet';
    return 'Desktop';
  };

  // Video player event handlers
  const handleProgress = (state) => {
    setCurrentTime(state.playedSeconds);
    
    // Save progress every 30 seconds only when playing
    if (playing) {
      saveProgress();
    }
  };

  const handleDuration = (duration) => {
    setDuration(duration);
  };

  const handleVideoClick = async (video) => {
    // Save progress for current video before switching
    await saveProgress();
    
    setActive(video);
    setCurrentTime(0);
    lastSaveTimeRef.current = 0; // Reset timer for new video
    setPlaying(true);
    setFirstVideoLoaded(false);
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

  // Save progress when video ends
  useEffect(() => {
    if (duration > 0 && currentTime >= duration * 0.95) {
      saveProgress();
    }
  }, [currentTime, duration]);

  // Save progress on unmount
  useEffect(() => {
    return () => {
      saveProgress();
    };
  }, []);

  const SIDEBAR_PERCENT = '30%';
  const SIDEBAR_MAX_WIDTH = 420;
  const COLLAPSED_WIDTH = 36;

  // Progress display component
  const ProgressIndicator = () => {
    const timeSinceLastSave = Date.now() - lastSaveTimeRef.current;
    const secondsUntilNextSave = Math.max(0, Math.ceil((30000 - timeSinceLastSave) / 1000));
    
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
        <div>Progress: {duration > 0 ? Math.round((currentTime / duration) * 100) : 0}%</div>
        <div style={{ fontSize: 10, opacity: 0.8 }}>
          Last Saved: {lastSaveTimeRef.current > 0 ? `${Math.floor(timeSinceLastSave / 1000)}s ago` : 'Never'}
        </div>
        <div style={{ fontSize: 10, opacity: 0.8 }}>
          Next Save: {playing ? `${secondsUntilNextSave}s` : 'Paused'}
        </div>
      </div>
    );
  };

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
              setCurrentTime(duration);
              saveProgress();
            }}
            onReady={() => {
              if (firstVideoLoaded && !playing) {
                setPlaying(true);
              }
            }}
          />
          <ProgressIndicator />
          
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
                    index={index}
                    handleVideoClick={handleVideoClick}
                    courseId={courseId}
                    userId={userId}
                    activeVideoId={active._id}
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