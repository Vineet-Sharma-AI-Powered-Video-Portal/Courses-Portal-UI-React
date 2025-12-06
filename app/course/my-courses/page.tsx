'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import ReactPlayer from 'react-player';
import CourseBookmarks from '@/component/CourseBookmarks';
import { courseService } from '@/services/courseService';
import { useAuth } from '@/context/AuthContext';
import { bookmarkEventBus } from '@/utils/BookmarkEventBus';
import { Card } from 'primereact/card';
import { Button } from 'primereact/button';
import { Badge } from 'primereact/badge';
import { ProgressSpinner } from 'primereact/progressspinner';
import { Toast } from 'primereact/toast';
import { Slider } from 'primereact/slider';
import { ContinueWatching } from '@/types/course';

interface ContinueWatchingItem extends ContinueWatching {
  course?: {
    _id: string;
    title: string;
    courseImg?: string;
    folderName?: string;
    totalVideos?: number;
    sectionCount?: number;
  };
  videoDetails?: {
    title?: string;
    section?: string;
    videoFilename?: string;
    youTubeURL?: string;
    youTubePlayListURL?: string;
    lessonDescription?: string;
  };
  courseFolder?: string; // Added for video URL construction
}

interface BookmarkPlayEvent {
  courseId: string;
  timestamp: string;
  contentId?: string;
  sectionId?: string;
  bookmarkTitle?: string;
}

export default function MyCoursesPage() {
  const { user, isAuthenticated } = useAuth();
  const [continueWatching, setContinueWatching] = useState<ContinueWatchingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const [selectedContent, setSelectedContent] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<ContinueWatchingItem | null>(null);
  const [playerReady, setPlayerReady] = useState(false);
  const [bookmarksUpdated, setBookmarksUpdated] = useState(0);
  const [bookmarkVideoNotFound, setBookmarkVideoNotFound] = useState(false);
  const [bookmarkVideoTitle, setBookmarkVideoTitle] = useState<string>('');
  
  // Video player states
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [playerHeight, setPlayerHeight] = useState(400);
  const [isSeeking, setIsSeeking] = useState(false);
  const [hasSeeked, setHasSeeked] = useState(false);
  const [pendingBookmarkSeek, setPendingBookmarkSeek] = useState<{
    timestamp: string;
    seconds: number;
  } | null>(null);
  
  const playerRef = useRef<any>(null);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const toast = useRef<Toast>(null);
  const videoSelectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load continue watching data
  const loadContinueWatching = useCallback(async () => {
    if (!isAuthenticated || !user?._id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const items = await courseService.getContinueWatchingByUserId(user._id);
      
      const transformedItems: ContinueWatchingItem[] = items.map(item => ({
        ...item,
        course: {
          _id: item.courseId,
          title: item.courseTitle || 'Untitled Course',
          folderName: item.courseTitle || '',
          courseImg: item.thumbnail,
        },
        videoDetails: {
          title: item.videoTitle || item.title,
          section: item.sectionTitle,
          videoFilename: item.videoFile,
        },
        courseFolder: item.courseFolder || item.courseTitle?.replace(/\s+/g, '_') || 'unknown' // Add course folder
      }));
      
      setContinueWatching(transformedItems);

      // Set first video as selected only on initial load
      if (transformedItems.length > 0 && !selectedCourse && !selectedVideo) {
        const firstItem = transformedItems[0];
        setSelectedCourse(firstItem.courseId);
        setSelectedContent(firstItem.contentId);
        setSelectedVideo(firstItem);
        setCurrentTime(firstItem.currentTime || 0);
        setHasSeeked(false);
        setPlayerReady(true);
        setBookmarkVideoNotFound(false);
      }
    } catch (error) {
      console.error('Error loading continue watching:', error);
      setContinueWatching([]);
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to load continue watching data',
        life: 3000
      });
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user]);

  // Update player height based on container
  useEffect(() => {
    const updatePlayerHeight = () => {
      if (playerContainerRef.current) {
        const width = playerContainerRef.current.offsetWidth;
        const height = Math.min(width * 9/16, 500);
        setPlayerHeight(height);
      }
    };

    updatePlayerHeight();
    window.addEventListener('resize', updatePlayerHeight);
    
    return () => {
      window.removeEventListener('resize', updatePlayerHeight);
      if (videoSelectTimeoutRef.current) {
        clearTimeout(videoSelectTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    loadContinueWatching();
  }, [loadContinueWatching]);

  // Group continue watching by course
  const groupedByCourse = continueWatching.reduce((acc, item) => {
    const courseId = item.courseId;
    if (!acc[courseId]) {
      acc[courseId] = {
        course: item.course || {
          _id: courseId,
          title: item.courseTitle || 'Untitled Course',
          courseImg: item.thumbnail,
        },
        videos: []
      };
    }
    acc[courseId].videos.push(item);
    return acc;
  }, {} as Record<string, { course: any, videos: ContinueWatchingItem[] }>);

  // Find video by contentId
  const findVideoByContentId = useCallback((contentId: string): ContinueWatchingItem | null => {
    for (const courseId in groupedByCourse) {
      const video = groupedByCourse[courseId].videos.find(v => v.contentId === contentId);
      if (video) return video;
    }
    return null;
  }, [groupedByCourse]);

  // Calculate overall progress for a course
  const calculateCourseProgress = (videos: ContinueWatchingItem[]) => {
    if (videos.length === 0) return 0;
    
    const totalDuration = videos.reduce((sum, video) => sum + (video.duration || 0), 0);
    const watchedDuration = videos.reduce((sum, video) => {
      const progress = Math.min(video.currentTime || 0, video.duration || 0);
      return sum + progress;
    }, 0);
    
    return totalDuration > 0 ? Math.round((watchedDuration / totalDuration) * 100) : 0;
  };

  // Handle video selection
  const handleVideoSelect = useCallback((courseId: string, contentId: string, video: ContinueWatchingItem) => {
    // Clear any existing timeout
    if (videoSelectTimeoutRef.current) {
      clearTimeout(videoSelectTimeoutRef.current);
    }

    setSelectedCourse(courseId);
    setSelectedContent(contentId);
    setSelectedVideo(video);
    setCurrentTime(video.currentTime || 0);
    setHasSeeked(false);
    setPendingBookmarkSeek(null);
    setBookmarkVideoNotFound(false);
    setPlaying(false);
    
    // Set player ready immediately
    setPlayerReady(true);
    
    // Wait a moment before playing to allow ReactPlayer to mount
    videoSelectTimeoutRef.current = setTimeout(() => {
      setPlaying(true);
    }, 500);
  }, []);

  // Handle bookmark play from bookmark event
  const handleBookmarkPlay = useCallback((event: BookmarkPlayEvent) => {
    console.log('Bookmark play event received:', event);
    
    // If we have contentId, find and select that video
    if (event.contentId) {
      const targetVideo = findVideoByContentId(event.contentId);
      if (targetVideo) {
        console.log('Found video for bookmark:', targetVideo);
        handleVideoSelect(targetVideo.courseId, targetVideo.contentId, targetVideo);
        
        // Convert timestamp to seconds
        const seconds = timestampToSeconds(event.timestamp);
        setPendingBookmarkSeek({ timestamp: event.timestamp, seconds });
        setBookmarkVideoNotFound(false);
        
        toast.current?.show({
          severity: 'info',
          summary: 'Playing from Bookmark',
          detail: `Loading video and seeking to ${event.timestamp}`,
          life: 3000
        });
      } else {
        console.warn('Video not found for contentId:', event.contentId);
        setBookmarkVideoNotFound(true);
        setBookmarkVideoTitle(event.bookmarkTitle || 'Bookmarked Video');
        
        toast.current?.show({
          severity: 'warn',
          summary: 'Video Not in Continue Watching',
          detail: 'The bookmarked video is not in your continue watching list',
          life: 5000
        });
        
        // Start playing anyway with current video if available
        if (selectedVideo) {
          const seconds = timestampToSeconds(event.timestamp);
          performSeek(seconds);
          
          toast.current?.show({
            severity: 'info',
            summary: 'Playing Current Video Instead',
            detail: `Seeking to ${event.timestamp} in current video`,
            life: 3000
          });
        }
      }
    } else if (selectedVideo) {
      // If no contentId but we have a selected video, just seek in current video
      const seconds = timestampToSeconds(event.timestamp);
      performSeek(seconds);
      setBookmarkVideoNotFound(false);
      
      toast.current?.show({
        severity: 'info',
        summary: 'Seeking in Current Video',
        detail: `Seeking to ${event.timestamp}`,
        life: 3000
      });
    } else {
      setBookmarkVideoNotFound(true);
      setBookmarkVideoTitle(event.bookmarkTitle || 'Bookmarked Video');
      
      toast.current?.show({
        severity: 'warn',
        summary: 'No Video Selected',
        detail: 'Please select a video first to play from bookmark',
        life: 3000
      });
    }
  }, [selectedVideo, findVideoByContentId, handleVideoSelect]);

  // Perform seek operation
  const performSeek = useCallback((seconds: number) => {
    setIsSeeking(true);
    if (playerRef.current) {
      playerRef.current.seekTo(seconds, 'seconds');
      setCurrentTime(seconds);
      setPlaying(true);
    }
    setTimeout(() => setIsSeeking(false), 100);
  }, []);

  // Handle pending bookmark seek after video loads
  useEffect(() => {
    if (pendingBookmarkSeek && selectedVideo && playerReady) {
      console.log('Executing pending bookmark seek:', pendingBookmarkSeek);
      setTimeout(() => {
        performSeek(pendingBookmarkSeek.seconds);
        setPendingBookmarkSeek(null);
      }, 1000);
    }
  }, [pendingBookmarkSeek, selectedVideo, playerReady, performSeek]);

  // Handle bookmark updates
  const handleBookmarkUpdate = () => {
    setBookmarksUpdated(prev => prev + 1);
  };

  // Listen for bookmark events
  useEffect(() => {
    console.log('Setting up bookmark event listeners...');

    const unsubscribe = bookmarkEventBus.subscribe('bookmark-updated', (event, data) => {
      if (selectedCourse === data.courseId) {
        handleBookmarkUpdate();
      }
    });

    const handlePlayFromBookmark = (event: any, data: BookmarkPlayEvent) => {
      console.log('Received play-from-bookmark event:', data);
      handleBookmarkPlay(data);
    };

    // Also listen for set-video-details events which might contain contentId
    const handleSetVideoDetails = (event: any, data: any) => {
      console.log('Received set-video-details event:', data);
      if (data.contentId && data.courseId === selectedCourse) {
        // This event might be used to set video context before playing
        const targetVideo = findVideoByContentId(data.contentId);
        if (targetVideo) {
          setSelectedVideo(targetVideo);
        }
      }
    };

    const unsubscribePlay = bookmarkEventBus.subscribe('play-from-bookmark', handlePlayFromBookmark);
    const unsubscribeDetails = bookmarkEventBus.subscribe('set-video-details', handleSetVideoDetails);

    return () => {
      unsubscribe();
      unsubscribePlay();
      unsubscribeDetails();
    };
  }, [selectedCourse, handleBookmarkPlay, findVideoByContentId]);

  // Format time display
  const formatTime = (seconds: number): string => {
    if (!seconds && seconds !== 0) return '0:00';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  // Convert timestamp to seconds
  const timestampToSeconds = (timestamp: string): number => {
    try {
      const parts = timestamp.split(':').map(Number);
      if (parts.length === 2) {
        return parts[0] * 60 + parts[1];
      } else if (parts.length === 3) {
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
      }
      return 0;
    } catch {
      return 0;
    }
  };

  // Get video URL from continue watching data - UPDATED VERSION
  const getVideoUrl = (): string => {
    if (!selectedVideo) return '';
    
    // Check if we have YouTube URL in video details
    if (selectedVideo.videoDetails?.youTubeURL) {
      return selectedVideo.videoDetails.youTubeURL;
    }
    
    if (selectedVideo.videoDetails?.youTubePlayListURL) {
      return selectedVideo.videoDetails.youTubePlayListURL;
    }
    
    // Check for local video file - UPDATED PATH
    const course = groupedByCourse[selectedVideo.courseId]?.course;
    const videoFilename = selectedVideo.videoDetails?.videoFilename || selectedVideo.videoFile;
    
    if (course && videoFilename) {
      const baseUrl = process.env.NEXT_PUBLIC_VIDEO_URL || 'http://192.168.1.8:4000/api/video';
      // Updated path structure: /courseFolder/sectionTitle/videoFilename
      return `${baseUrl}/${selectedVideo.courseFolder}/${selectedVideo.sectionTitle}/${videoFilename}`;
    }
    
    // Fallback to sample video for testing
    return 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
  };

  // Get video title
  const getVideoTitle = (): string => {
    if (!selectedVideo) return 'Select a video';
    
    return selectedVideo.videoDetails?.title || 
           selectedVideo.videoTitle || 
           selectedVideo.title || 
           'Untitled Video';
  };

  // Get video section
  const getVideoSection = (): string => {
    if (!selectedVideo) return '';
    
    return selectedVideo.videoDetails?.section || 
           selectedVideo.sectionTitle || 
           '';
  };

  // Get video description
  const getVideoDescription = (): string => {
    if (!selectedVideo) return '';
    
    return selectedVideo.videoDetails?.lessonDescription || 
           selectedVideo.description || 
           '';
  };

  // Handle player events
  const handleProgress = (state: any) => {
    if (!isSeeking) {
      setCurrentTime(state.playedSeconds);
    }
  };

  const handleDuration = (duration: number) => {
    setDuration(duration);
  };

  const handleSeek = useCallback((seconds: number) => {
    performSeek(seconds);
  }, [performSeek]);

  // Handle initial seek to resume position
  const handlePlayerReady = useCallback(() => {
    console.log('Player ready callback triggered');
    
    // First, handle any pending bookmark seek
    if (pendingBookmarkSeek) {
      console.log('Handling pending bookmark seek on player ready:', pendingBookmarkSeek);
      setTimeout(() => {
        performSeek(pendingBookmarkSeek.seconds);
        setPendingBookmarkSeek(null);
      }, 500);
    }
    // Otherwise, seek to resume position if needed
    else if (selectedVideo && selectedVideo.currentTime > 0 && !hasSeeked) {
      console.log('Seeking to resume position:', selectedVideo.currentTime);
      performSeek(selectedVideo.currentTime);
      setHasSeeked(true);
    }
    
    // Start playing
    setPlaying(true);
  }, [selectedVideo, hasSeeked, pendingBookmarkSeek, performSeek]);

  const handleVolumeChange = (value: number) => {
    setVolume(value / 100);
    if (value === 0) {
      setMuted(true);
    } else {
      setMuted(false);
    }
  };

  const toggleMute = () => {
    if (muted) {
      setMuted(false);
      setVolume(0.8);
    } else {
      setMuted(true);
      setVolume(0);
    }
  };

  const togglePlay = () => {
    setPlaying(!playing);
  };

  // Handle seeking on progress bar click
  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const seconds = percentage * duration;
    handleSeek(seconds);
  };

  // Handle bookmark play from CourseBookmarks component
  const handleBookmarkPlayFromComponent = useCallback((timestamp: string) => {
    if (selectedVideo) {
      const seconds = timestampToSeconds(timestamp);
      performSeek(seconds);
      setBookmarkVideoNotFound(false);
      
      toast.current?.show({
        severity: 'info',
        summary: 'Playing from Bookmark',
        detail: `Seeking to ${timestamp} in current video`,
        life: 3000
      });
    } else {
      setBookmarkVideoNotFound(true);
      setBookmarkVideoTitle('Bookmarked Video');
      
      toast.current?.show({
        severity: 'warn',
        summary: 'No Video Selected',
        detail: 'Please select a video first',
        life: 3000
      });
    }
  }, [selectedVideo, performSeek]);

  if (loading) {
    return (
      <div className="flex justify-content-center align-items-center min-h-screen">
        <ProgressSpinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="p-4">
        <Toast ref={toast} />
        <div className="text-center py-8">
          <h2 className="text-2xl font-bold mb-4">Please Sign In</h2>
          <p className="text-color-secondary mb-6">Sign in to view your courses and continue watching.</p>
          <Button 
            label="Sign In" 
            icon="pi pi-sign-in"
            className="p-button-primary"
            onClick={() => window.location.href = '/auth/login'}
          />
        </div>
      </div>
    );
  }

  if (continueWatching.length === 0) {
    return (
      <div className="p-4">
        <Toast ref={toast} />
        <div className="text-center py-8">
          <h2 className="text-2xl font-bold mb-4">No Courses in Progress</h2>
          <p className="text-color-secondary mb-6">You haven't started watching any courses yet.</p>
          <Button 
            label="Browse Courses" 
            icon="pi pi-search"
            className="p-button-primary"
            onClick={() => window.location.href = '/'}
          />
        </div>
      </div>
    );
  }

  const videoUrl = getVideoUrl();
  const videoTitle = getVideoTitle();
  const videoSection = getVideoSection();
  const videoDescription = getVideoDescription();

  return (
    <div className="p-4">
      <Toast ref={toast} />
      
      <div className="mb-4">
        <h1 className="text-3xl font-bold m-0">My Courses</h1>
        <p className="text-color-secondary m-0 mt-2">Continue watching your courses</p>
      </div>

      <div className="flex flex-column lg:flex-row gap-4">
        {/* Left Panel - Continue Watching List (30%) */}
        <div className="lg:w-3 flex-shrink-0">
          <Card className="h-full" title="Continue Watching">
            <div className="h-full overflow-y-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
              {Object.entries(groupedByCourse).map(([courseId, { course, videos }]) => {
                const courseProgress = calculateCourseProgress(videos);
                return (
                  <div key={courseId} className="mb-4">
                    {/* Course Header */}
                    <div className="mb-3 p-3 surface-50 border-round">
                      <div className="flex align-items-center justify-content-between mb-2">
                        <h3 className="font-semibold text-base m-0 line-clamp-1">{course.title}</h3>
                        <Badge 
                          value={videos.length} 
                          className="ml-2" 
                          severity="info"
                        />
                      </div>
                      
                      <div className="flex align-items-center justify-content-between text-sm text-color-secondary mb-2">
                        <span>Progress: {courseProgress}%</span>
                        <span>{videos.filter(v => v.completed).length}/{videos.length} completed</span>
                      </div>
                      
                      {/* Course Progress Bar */}
                      <div className="w-full bg-gray-200 border-round" style={{ height: '4px' }}>
                        <div 
                          className="bg-primary border-round"
                          style={{ 
                            height: '4px', 
                            width: `${courseProgress}%`,
                            transition: 'width 0.3s ease'
                          }}
                        />
                      </div>
                    </div>

                    {/* Videos List */}
                    <div className="ml-2">
                      {videos.map((video) => {
                        const progressPercentage = video.duration > 0 
                          ? Math.round((video.currentTime / video.duration) * 100)
                          : 0;
                        const isSelected = selectedCourse === courseId && selectedContent === video.contentId;
                        
                        return (
                          <div
                            key={video._id}
                            className={`p-3 mb-2 border-round cursor-pointer transition-all transition-duration-150 ${isSelected ? 'surface-hover border-1 border-primary' : 'surface-0 border-1 surface-border hover:surface-hover'}`}
                            onClick={() => handleVideoSelect(courseId, video.contentId, video)}
                          >
                            <div className="flex align-items-center justify-content-between mb-2">
                              <span className="font-medium text-sm line-clamp-1 flex-1">
                                {video.videoDetails?.title || video.videoTitle || video.title}
                              </span>
                              <span className="text-xs text-color-secondary ml-2 whitespace-nowrap">
                                {formatTime(video.currentTime || 0)} / {formatTime(video.duration || 0)}
                              </span>
                            </div>
                            
                            <div className="flex align-items-center gap-2 text-xs text-color-secondary mb-2">
                              <span>{progressPercentage}% watched</span>
                              <span>•</span>
                              <span>Last: {new Date(video.lastWatchedAt).toLocaleDateString()}</span>
                            </div>
                            
                            {/* Video Progress Bar */}
                            <div className="w-full bg-gray-200 border-round mb-2" style={{ height: '3px' }}>
                              <div 
                                className="bg-green-500 border-round"
                                style={{ 
                                  height: '3px', 
                                  width: `${progressPercentage}%`
                                }}
                              />
                            </div>
                            
                            <Button 
                              icon="pi pi-play"
                              label={`Resume from ${formatTime(video.currentTime || 0)}`}
                              className="p-button-outlined p-button-sm w-full"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleVideoSelect(courseId, video.contentId, video);
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right Panel - Player and Bookmarks (70%) */}
        <div className="lg:w-9 flex flex-column gap-4">
          {/* Top Section: Progress Summary */}
          <Card title="Progress Summary">
            <div className="grid">
              <div className="col-12 md:col-4">
                <div className="text-center p-3 bg-blue-50 border-round">
                  <div className="text-3xl font-bold text-blue-600">
                    {continueWatching.length}
                  </div>
                  <div className="text-color-secondary">Videos in Progress</div>
                </div>
              </div>
              <div className="col-12 md:col-4">
                <div className="text-center p-3 bg-green-50 border-round">
                  <div className="text-3xl font-bold text-green-600">
                    {continueWatching.filter(v => v.completed).length}
                  </div>
                  <div className="text-color-secondary">Completed Videos</div>
                </div>
              </div>
              <div className="col-12 md:col-4">
                <div className="text-center p-3 bg-purple-50 border-round">
                  <div className="text-3xl font-bold text-purple-600">
                    {Object.keys(groupedByCourse).length}
                  </div>
                  <div className="text-color-secondary">Active Courses</div>
                </div>
              </div>
            </div>
          </Card>

          {/* Middle Section: Standalone Video Player */}
          {selectedVideo && playerReady && (
            <Card id="video-player-section" title="Video Player">
              {/* Bookmark Video Not Found Warning */}
              {bookmarkVideoNotFound && (
                <div className="mb-4 p-3 bg-yellow-50 border-round border-yellow-200">
                  <div className="flex align-items-center gap-3">
                    <i className="pi pi-exclamation-triangle text-yellow-600 text-xl"></i>
                    <div>
                      <h4 className="font-bold text-yellow-800 m-0">Note: Playing Current Video</h4>
                      <p className="text-yellow-700 m-0 mt-1">
                        "{bookmarkVideoTitle}" is not in your continue watching list. 
                        Playing current video instead.
                      </p>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="mb-4">
                <div className="flex align-items-center justify-content-between">
                  <h3 className="text-xl font-bold m-0">
                    {videoTitle}
                  </h3>
                  <span className="text-color-secondary">
                    {selectedVideo.courseTitle}
                  </span>
                </div>
                <p className="text-color-secondary mt-2">
                  {videoSection} • Position: {formatTime(currentTime)} / {formatTime(duration)}
                </p>
              </div>

              {/* Video Player Container */}
              <div 
                ref={playerContainerRef}
                className="border-round overflow-hidden bg-black relative"
                style={{ minHeight: `${playerHeight}px` }}
              >
                <ReactPlayer
                  ref={playerRef}
                  key={`${selectedVideo.contentId}-${selectedVideo.currentTime}`}
                  url={videoUrl}
                  playing={playing}
                  controls={false}
                  width="100%"
                  height="100%"
                  volume={volume}
                  muted={muted}
                  onProgress={handleProgress}
                  onDuration={handleDuration}
                  onReady={handlePlayerReady}
                  onError={(e: any) => {
                    console.error('ReactPlayer error:', e);
                    toast.current?.show({
                      severity: 'error',
                      summary: 'Player Error',
                      detail: 'Failed to load video. Please try another video.',
                      life: 5000
                    });
                  }}
                  config={{
                    file: {
                      attributes: {
                        controlsList: 'nodownload',
                        disablePictureInPicture: true,
                      }
                    }
                  }}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                  }}
                />
                
                {/* Custom Play/Pause Overlay */}
                {!playing && (
                  <div 
                    className="absolute top-0 left-0 w-full h-full flex align-items-center justify-content-center"
                    style={{ background: 'rgba(0,0,0,0.5)', cursor: 'pointer' }}
                    onClick={togglePlay}
                  >
                    <div className="p-5 bg-white-alpha-20 border-circle">
                      <i className="pi pi-play text-6xl text-white"></i>
                    </div>
                  </div>
                )}
              </div>

              {/* Custom Controls */}
              <div className="mt-4 p-3 surface-50 border-round">
                <div className="flex align-items-center justify-content-between mb-3">
                  <div className="flex align-items-center gap-3">
                    <Button
                      icon={playing ? "pi pi-pause" : "pi pi-play"}
                      className="p-button-rounded"
                      onClick={togglePlay}
                    />
                    <Button
                      icon={muted ? "pi pi-volume-off" : "pi pi-volume-up"}
                      className="p-button-rounded p-button-secondary"
                      onClick={toggleMute}
                    />
                    <span className="text-sm font-medium">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                  </div>
                  
                  <div className="flex align-items-center gap-3">
                    <i className={`pi ${muted ? 'pi-volume-off' : 'pi-volume-up'} text-color-secondary`}></i>
                    <Slider
                      value={volume * 100}
                      onChange={(e) => handleVolumeChange(e.value as number)}
                      className="w-20"
                      min={0}
                      max={100}
                    />
                  </div>
                </div>

                {/* Progress Bar */}
                <div 
                  className="w-full bg-gray-300 border-round cursor-pointer relative" 
                  style={{ height: '8px' }}
                  onClick={handleProgressClick}
                >
                  <div 
                    className="bg-primary border-round absolute top-0 left-0 h-full"
                    style={{ 
                      width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%`,
                      transition: 'width 0.1s linear'
                    }}
                  />
                </div>

                {/* Progress Text */}
                <div className="flex justify-content-between mt-2 text-sm text-color-secondary">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              {/* Video Info */}
              {videoDescription && (
                <div className="mt-4 p-3 surface-50 border-round">
                  <h4 className="font-bold mb-2">Description</h4>
                  <p className="text-sm text-color-secondary line-height-3">
                    {videoDescription}
                  </p>
                </div>
              )}
            </Card>
          )}

          {/* Bottom Section: Bookmarks & Notes */}
          {selectedCourse && (
            <Card 
              title="Bookmarks & Notes"
              header={
                <div className="flex align-items-center justify-content-between">
                  <span>Bookmarks & Notes</span>
                  <div className="flex align-items-center gap-3">
                    <span className="text-sm text-color-secondary">
                      Course: {groupedByCourse[selectedCourse]?.course?.title}
                    </span>
                    <Button 
                      icon="pi pi-refresh"
                      className="p-button-text p-button-sm"
                      tooltip="Refresh bookmarks"
                      onClick={handleBookmarkUpdate}
                    />
                  </div>
                </div>
              }
            >
              <div className="border-round overflow-hidden">
                <CourseBookmarks 
                  courseId={selectedCourse}
                  onPlayFromBookmark={handleBookmarkPlayFromComponent}
                  bookmarksUpdated={bookmarksUpdated}
                />
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}