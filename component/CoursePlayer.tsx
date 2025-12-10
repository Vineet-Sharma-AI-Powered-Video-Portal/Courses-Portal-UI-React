'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import ReactPlayer from 'react-player';
import { Button } from 'primereact/button';
import VideoList from './VideoList';
import Transcript from './Transcript';
import { courseService } from '@/services/courseService';
import { fetchWithAuth } from '@/utils/fetchWithAuth';
import { useAuth } from '@/context/AuthContext';
import { bookmarkEventBus } from '@/utils/BookmarkEventBus';

export default function CoursePlayer({ course, userId, courseId }) {
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('videos');
  const playerRef = useRef(null);
  const [active, setActive] = useState({});
  const [videos, setVideos] = useState([]);
  const [firstVideoLoaded, setFirstVideoLoaded] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [sectionTitle, setSectionTitle] = useState('');
  
  // For bookmarking
  const [currentTranscriptText, setCurrentTranscriptText] = useState('');
  const [currentTranscriptPosition, setCurrentTranscriptPosition] = useState('00:00');
  const [parsedTranscript, setParsedTranscript] = useState([]);
  
  // For auto-play and bookmark refresh
  const [bookmarksUpdated, setBookmarksUpdated] = useState(0);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  
  // Auto-play confirmation state
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [nextVideoData, setNextVideoData] = useState(null);
  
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
      try {
        const res = await fetchWithAuth(`http://192.168.1.8:8000/api/v1/courses/${courseId}/contents`);
        
        if (!res.ok) throw new Error('Failed to fetch videos');
        const data = await res.json();
        setVideos(data);
        
        if (data.length > 0 && !active._id) {
          const firstVideo = data[0];
          setActive(firstVideo);
          setCourseTitle(firstVideo.courseTitle || '');
          setSectionTitle(firstVideo.section || '');
          setCurrentVideoIndex(0);
          setFirstVideoLoaded(true);
          
          // Emit video change event for chat component
          const event = new CustomEvent('video-changed', {
            detail: { contentId: firstVideo._id }
          });
          window.dispatchEvent(event);
        }
      } catch (err) {
        console.error('Error loading videos for auto-play:', err);
      }
    };

    loadVideosForAutoPlay();
  }, [courseId, userId]);

  // Load transcript for current video
  useEffect(() => {
    const loadTranscript = async () => {
      if (!active._id) return;

      try {
        const res = await fetchWithAuth(
          `http://192.168.1.8:8000/api/v1/course-contents/${active._id}`,
          {
            method: 'GET',
            headers: {
              'Custom-Header': 'my_custom_value',
            },
          }
        );
        
        if (res.ok) {
          const data = await res.json();
          const transcriptText = data.lessonTranscript || '';
          
          // Parse VTT transcript
          const parsed = parseVTT(transcriptText);
          setParsedTranscript(parsed);
          
          // Update current transcript chunk
          updateCurrentTranscriptChunk(currentTime, parsed);
        }
      } catch (err) {
        console.error('Error fetching transcript', err);
        setParsedTranscript([]);
      }
    };

    loadTranscript();
  }, [active._id, token]);

  // Listen for bookmark events
  useEffect(() => {
    console.log('CoursePlayer: Setting up bookmark event listeners for course:', courseId);
    
    // Listen for play-from-bookmark events
    const handlePlayFromBookmark = (event, data) => {
      console.log('CoursePlayer: Received play-from-bookmark event:', data);
      
      if (data.courseId === courseId && data.timestamp) {
        const timestamp = data.timestamp;
        console.log(`CoursePlayer: Playing from bookmark timestamp: ${timestamp}`);
        
        const timestampToSeconds = (timestampStr: string) => {
          try {
            const parts = timestampStr.split(':').map(Number);
            if (parts.length === 2) {
              return parts[0] * 60 + parts[1];
            } else if (parts.length === 3) {
              return parts[0] * 3600 + parts[1] * 60 + parts[2];
            }
            return 0;
          } catch (error) {
            console.error('Error converting timestamp:', error);
            return 0;
          }
        };

        const seconds = timestampToSeconds(timestamp);
        console.log('CoursePlayer: Converted to seconds:', seconds);
        
        if (seconds > 0 && playerRef.current) {
          console.log('CoursePlayer: Seeking to', seconds, 'seconds');
          
          setTimeout(() => {
            if (playerRef.current) {
              playerRef.current.seekTo(seconds, 'seconds');
              setCurrentTime(seconds);
              setPlaying(true);
              
              if (parsedTranscript.length > 0) {
                updateCurrentTranscriptChunk(seconds);
              }
              
              console.log('CoursePlayer: Successfully sought to position');
              
              setTimeout(() => {
                const videoPlayer = document.querySelector('.video-player-container');
                if (videoPlayer) {
                  videoPlayer.scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'start' 
                  });
                }
              }, 100);
            }
          }, 50);
        }
      }
    };
    
    // NEW: Listen for set-video-details events
    const handleSetVideoDetails = (event, data) => {
      console.log('CoursePlayer: Received set-video-details event:', data);
      
      if (data.courseId === courseId) {
        // Update the title and section display
        setCourseTitle(data.bookmarkTitle || '');
        //setSectionTitle(data.sectionId || ''); TODO - disabled as Section Title not comming from Event 

        // If we have contentId, try to find and set the active video
        if (data.contentId && videos.length > 0) {
          const video = videos.find(v => v._id === data.contentId);
          if (video) {
            setActive(video);
            const newIndex = videos.findIndex(v => v._id === data.contentId);
            setCurrentVideoIndex(newIndex);
            setPlaying(true);
          }
        }
      }
    };
    
    const unsubscribePlay = bookmarkEventBus.subscribe('play-from-bookmark', handlePlayFromBookmark);
    const unsubscribeDetails = bookmarkEventBus.subscribe('set-video-details', handleSetVideoDetails);
    
    return () => {
      console.log('CoursePlayer: Cleaning up bookmark event listeners');
      unsubscribePlay();
      unsubscribeDetails();
    };
  }, [courseId, videos]);

  // Listen for chat seek requests
  useEffect(() => {
    const handleSeekRequest = (event) => {
      if (event.detail?.timestamp) {
        handleSeekFromChat(event.detail.timestamp);
      }
    };

    window.addEventListener('seek-to-timestamp', handleSeekRequest);
    
    return () => {
      window.removeEventListener('seek-to-timestamp', handleSeekRequest);
    };
  }, []);

  // Parse VTT format transcript
  const parseVTT = (text) => {
    if (!text) return [];
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const entries = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes('-->')) {
        const [start, end] = lines[i].split('-->').map((t) => t.trim());
        const caption = lines[i + 1] || '';
        entries.push({ start: toSeconds(start), end: toSeconds(end), text: caption });
      }
    }
    return entries;
  };

  const toSeconds = (time) => {
    const parts = time.split(':').map(parseFloat);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return parts[0] * 60 + (parts[1] || 0);
  };

  const formatTimestamp = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Convert timestamp to seconds for seeking
  const timestampToSeconds = (timestamp) => {
    const [mins, secs] = timestamp.split(':').map(Number);
    return mins * 60 + secs;
  };

  // Update current transcript chunk
  const updateCurrentTranscriptChunk = (time, transcript = parsedTranscript) => {
    if (!transcript.length) {
      setCurrentTranscriptText('');
      setCurrentTranscriptPosition(formatTimestamp(time));
      return;
    }

    const currentEntry = transcript.find(entry => 
      time >= entry.start && time <= entry.end
    );

    if (currentEntry) {
      setCurrentTranscriptText(currentEntry.text);
      setCurrentTranscriptPosition(formatTimestamp(currentEntry.start));
    } else {
      const previousEntries = transcript.filter(entry => entry.end < time);
      if (previousEntries.length > 0) {
        const latestEntry = previousEntries[previousEntries.length - 1];
        setCurrentTranscriptText(latestEntry.text);
        setCurrentTranscriptPosition(formatTimestamp(latestEntry.start));
      } else {
        setCurrentTranscriptText('');
        setCurrentTranscriptPosition(formatTimestamp(time));
      }
    }
  };

  // Handle play from bookmark tag (timestamp like "00:41")
  const handlePlayFromBookmark = (timestamp) => {
    if (!playerRef.current) return;
    
    try {
      const seconds = timestampToSeconds(timestamp);
      playerRef.current.seekTo(seconds, 'seconds');
      setCurrentTime(seconds);
      setPlaying(true);
      
      updateCurrentTranscriptChunk(seconds);
      
      console.log(`Playing from bookmark timestamp: ${timestamp} (${seconds}s)`);
      
      const videoPlayer = document.querySelector('.video-player-container');
      if (videoPlayer) {
        videoPlayer.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'start' 
        });
      }
    } catch (error) {
      console.error('Error seeking to bookmark timestamp:', error);
    }
  };

  // Handle seek from chat
  const handleSeekFromChat = (timestamp) => {
    if (!playerRef.current) return;
    
    try {
      const seconds = timestampToSeconds(timestamp);
      playerRef.current.seekTo(seconds, 'seconds');
      setCurrentTime(seconds);
      setPlaying(true);
      
      updateCurrentTranscriptChunk(seconds);
      
      console.log(`Chat requested seek to: ${timestamp} (${seconds}s)`);
    } catch (error) {
      console.error('Error seeking to chat timestamp:', error);
    }
  };

  // Auto-play first video when ready
  useEffect(() => {
    if (firstVideoLoaded && active._id) {
      const timer = setTimeout(() => {
        setPlaying(true);
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [firstVideoLoaded, active._id]);

  // Update transcript as video plays
  useEffect(() => {
    if (playing && parsedTranscript.length > 0) {
      updateCurrentTranscriptChunk(currentTime);
    }
  }, [currentTime, playing]);

  // Save progress to continueWatching collection
  const saveProgress = async () => {
    if (!active._id || !courseId || !userId || !playing) {
      return;
    }

    const now = Date.now();
    const timeSinceLastSave = now - lastSaveTimeRef.current;

    if (timeSinceLastSave < 30000) {
      return;
    }

    try {
      console.log(active)
      const progressData = {
        userId,
        courseId,
        sectionId: active.sectionId || active._id,
        contentId: active._id,
        courseFolder: active.courseTitle || 'Unknown Course',
        courseTitle: course?.title || active.courseTitle || 'Unknown Course',
        sectionTitle: active.section || 'Unknown Section',
        videoTitle: active.title || active.videoFilename || 'Untitled Video',
        videoFile: active.videoFilename || '',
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
          ipAddress: '127.0.0.1',
          isMobile: /iPhone|iPad|iPod|Android/i.test(typeof window !== 'undefined' ? window.navigator.userAgent : ''),
          isTablet: /iPad|Android/i.test(typeof window !== 'undefined' ? window.navigator.userAgent : '') && !/Mobile/i.test(typeof window !== 'undefined' ? window.navigator.userAgent : ''),
          isDesktop: !/iPhone|iPad|iPod|Android/i.test(typeof window !== 'undefined' ? window.navigator.userAgent : '')
        }
      };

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
    
    const newIndex = videos.findIndex(v => v._id === video._id);
    setCurrentVideoIndex(newIndex);
    
    setActive(video);
    setCourseTitle(video.courseTitle || '');
    setSectionTitle(video.section || '');
    setCurrentTime(0);
    lastSaveTimeRef.current = 0;
    setPlaying(true);
    setFirstVideoLoaded(false);

    // Emit event for chat component to load transcript
    const event = new CustomEvent('video-changed', {
      detail: { contentId: video._id }
    });
    window.dispatchEvent(event);
  };

  const handleSeek = (time) => {
    if (playerRef.current) {
      playerRef.current.seekTo(time, 'seconds');
      setCurrentTime(time);
      updateCurrentTranscriptChunk(time);
    }
  };

  const handlePlayPause = () => {
    setPlaying(!playing);
  };

  // Handle video end with confirmation for auto-play
  const handleVideoEnd = useCallback(() => {
    saveProgress();
    
    if (currentVideoIndex < videos.length - 1) {
      const nextVideo = videos[currentVideoIndex + 1];
      setNextVideoData(nextVideo);
      setShowConfirmDialog(true);
    } else {
      console.log('No more videos to auto-play');
    }
  }, [currentVideoIndex, videos, saveProgress]);

  // Confirm and play next video
  const confirmNextVideo = () => {
    if (nextVideoData) {
      console.log('Auto-playing next video:', nextVideoData.title);
      
      setCurrentVideoIndex(currentVideoIndex + 1);
      setActive(nextVideoData);
      setCourseTitle(nextVideoData.courseTitle || '');
      setSectionTitle(nextVideoData.section || '');
      setCurrentTime(0);
      lastSaveTimeRef.current = 0;
      setPlaying(true);
      setFirstVideoLoaded(false);
      
      // Emit video change event for chat
      const event = new CustomEvent('video-changed', {
        detail: { contentId: nextVideoData._id }
      });
      window.dispatchEvent(event);
    }
    setShowConfirmDialog(false);
    setNextVideoData(null);
  };

  // Cancel auto-play next video
  const cancelNextVideo = () => {
    setShowConfirmDialog(false);
    setNextVideoData(null);
  };

  // Save progress on unmount
  useEffect(() => {
    return () => {
      saveProgress();
    };
  }, []);

  // Handler for bookmark updates from VideoList
  const handleBookmarkUpdate = () => {
    setBookmarksUpdated(prev => prev + 1);
    console.log('Bookmark updated, triggering refresh');
  };

  const SIDEBAR_PERCENT = '30%';
  const SIDEBAR_MAX_WIDTH = 420;
  const COLLAPSED_WIDTH = 36;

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
    <div className="video-player-container" style={{ padding: 16, width: '100%', margin: 0, boxSizing: 'border-box', overflowX: 'hidden' }}>
      {/* Auto-play Confirmation Dialog */}
      {showConfirmDialog && nextVideoData && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '24px',
            borderRadius: '8px',
            maxWidth: '400px',
            width: '90%',
            textAlign: 'center',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
          }}>
            <h3 style={{ marginTop: 0, marginBottom: '16px', color: '#333' }}>
              Play Next Video?
            </h3>
            <p style={{ marginBottom: '20px', color: '#666', fontSize: '14px' }}>
              Would you like to play "{nextVideoData.title || nextVideoData.videoFilename}"?
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={confirmNextVideo}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: '500',
                  transition: 'background-color 0.2s',
                }}
                onMouseOver={(e) => e.target.style.backgroundColor = '#0056b3'}
                onMouseOut={(e) => e.target.style.backgroundColor = '#007bff'}
              >
                Yes, Play Next
              </button>
              <button
                onClick={cancelNextVideo}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: '500',
                  transition: 'background-color 0.2s',
                }}
                onMouseOver={(e) => e.target.style.backgroundColor = '#545b62'}
                onMouseOut={(e) => e.target.style.backgroundColor = '#6c757d'}
              >
                No, Stay Here
              </button>
            </div>
            <p style={{ marginTop: '16px', fontSize: '12px', color: '#999' }}>
              You can change auto-play settings in preferences.
            </p>
          </div>
        </div>
      )}

      <div style={{ marginBottom: 12, textAlign: 'left', fontWeight: 700, fontSize: 16 }}>
        {/* UPDATED: Display course title and section from state */}
        {/* {sectionTitle && <div style={{ fontSize: '14px', color: '#666', marginBottom: '4px' }}>{sectionTitle}</div>}
        {sectionTitle && <div style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>{sectionTitle}</div>} */}
        <div>
          { sectionTitle} - { active.title}
        </div>
        
        <div>
          { active.title}
        </div>
        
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
              handleVideoEnd();
            }}
            onReady={() => {
              if (firstVideoLoaded && !playing) {
                setPlaying(true);
              }
            }}
          />
          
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
                    index={currentVideoIndex}
                    handleVideoClick={handleVideoClick}
                    courseId={courseId}
                    userId={userId}
                    activeVideoId={active._id}
                    currentTranscriptText={currentTranscriptText}
                    currentTranscriptPosition={currentTranscriptPosition}
                    onBookmarkUpdate={handleBookmarkUpdate}
                    videos={videos}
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