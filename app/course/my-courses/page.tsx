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
import { Tooltip } from 'primereact/tooltip';
import { ContinueWatching } from '@/types/course';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';

interface ContinueWatchingItem extends ContinueWatching {
  course?: {
    _id: string;
    title: string;
    courseImg?: string;
    folderName?: string;
  };
  videoDetails?: {
    title?: string;
    section?: string;
    videoFilename?: string;
    youTubeURL?: string;
    youTubePlayListURL?: string;
    lessonDescription?: string;
  };
  courseFolder?: string;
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
  const [collapsedCourses, setCollapsedCourses] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'description' | 'bookmarks'>('description');

  // Video player states
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [playerHeight, setPlayerHeight] = useState(400);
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
        courseFolder: item.courseFolder || item.courseTitle?.replace(/\s+/g, '_') || 'unknown'
      }));

      setContinueWatching(transformedItems);

      if (transformedItems.length > 0 && !selectedCourse && !selectedVideo) {
        const firstItem = transformedItems[0];
        setSelectedCourse(firstItem.courseId);
        setSelectedContent(firstItem.contentId);
        setSelectedVideo(firstItem);
        setCurrentTime(firstItem.currentTime || 0);
        setHasSeeked(false);
        setPlayerReady(true);
        setBookmarkVideoNotFound(false);
        setPlaying(false);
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

  // Update player height
  useEffect(() => {
    const updatePlayerHeight = () => {
      if (playerContainerRef.current) {
        const width = playerContainerRef.current.offsetWidth;
        const height = Math.min(width * 9 / 16, 500);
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

  // Toggle course collapse state
  const toggleCourseCollapse = (courseId: string) => {
    setCollapsedCourses(prev => {
      const newSet = new Set(prev);
      if (newSet.has(courseId)) {
        newSet.delete(courseId);
      } else {
        newSet.add(courseId);
      }
      return newSet;
    });
  };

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

  // Group videos by section
  const getGroupedVideosBySection = (videos: ContinueWatchingItem[]) => {
    return videos.reduce((acc, video) => {
      const section = video.sectionTitle || video.videoDetails?.section || 'Uncategorized';
      if (!acc[section]) {
        acc[section] = [];
      }
      acc[section].push(video);
      return acc;
    }, {} as Record<string, ContinueWatchingItem[]>);
  };

  // Find video by contentId
  const findVideoByContentId = useCallback((contentId: string): ContinueWatchingItem | null => {
    for (const courseId in groupedByCourse) {
      const video = groupedByCourse[courseId].videos.find(v => v.contentId === contentId);
      if (video) return video;
    }
    return null;
  }, [groupedByCourse]);

  // Calculate course progress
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

    setPlayerReady(true);

    videoSelectTimeoutRef.current = setTimeout(() => {
      setPlaying(true);
      if (playerRef.current && video.currentTime > 0) {
        playerRef.current.seekTo(video.currentTime, 'seconds');
        setCurrentTime(video.currentTime);
      }
    }, 300);
  }, []);

  // Handle bookmark play
  const handleBookmarkPlay = useCallback((event: BookmarkPlayEvent) => {
    console.log('Bookmark play event received:', event);

    if (event.contentId) {
      const targetVideo = findVideoByContentId(event.contentId);
      if (targetVideo) {
        handleVideoSelect(targetVideo.courseId, targetVideo.contentId, targetVideo);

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
        setBookmarkVideoNotFound(true);
        setBookmarkVideoTitle(event.bookmarkTitle || 'Bookmarked Video');

        toast.current?.show({
          severity: 'warn',
          summary: 'Video Not in Continue Watching',
          detail: 'The bookmarked video is not in your continue watching list',
          life: 5000
        });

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
    if (playerRef.current) {
      playerRef.current.seekTo(seconds, 'seconds');
      setCurrentTime(seconds);
      setPlaying(true);
    }
  }, []);

  // Handle pending bookmark seek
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

    const handleSetVideoDetails = (event: any, data: any) => {
      console.log('Received set-video-details event:', data);
      if (data.contentId && data.courseId === selectedCourse) {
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

  // Get video URL
  const getVideoUrl = (): string => {
    if (!selectedVideo) return '';

    if (selectedVideo.videoDetails?.youTubeURL) {
      return selectedVideo.videoDetails.youTubeURL;
    }

    if (selectedVideo.videoDetails?.youTubePlayListURL) {
      return selectedVideo.videoDetails.youTubePlayListURL;
    }

    const course = groupedByCourse[selectedVideo.courseId]?.course;
    const videoFilename = selectedVideo.videoDetails?.videoFilename || selectedVideo.videoFile;

    if (course && videoFilename) {
      const baseUrl = process.env.NEXT_PUBLIC_VIDEO_URL || 'http://192.168.1.8:4000/api/video';
      return `${baseUrl}/${selectedVideo.courseFolder}/${selectedVideo.sectionTitle}/${videoFilename}`;
    }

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
    setCurrentTime(state.playedSeconds);
  };

  const handleDuration = (duration: number) => {
    setDuration(duration);
  };

  const handlePlayerReady = useCallback(() => {
    console.log('Player ready callback triggered');

    if (pendingBookmarkSeek) {
      console.log('Handling pending bookmark seek on player ready:', pendingBookmarkSeek);
      setTimeout(() => {
        performSeek(pendingBookmarkSeek.seconds);
        setPendingBookmarkSeek(null);
      }, 500);
    }
    else if (selectedVideo && selectedVideo.currentTime > 0 && !hasSeeked) {
      console.log('Seeking to resume position:', selectedVideo.currentTime);
      performSeek(selectedVideo.currentTime);
      setHasSeeked(true);
    }
    else if (selectedVideo) {
      setTimeout(() => {
        setPlaying(true);
      }, 300);
    }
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

  // Calculate summary stats
  const totalVideosInProgress = continueWatching.length;
  const totalCompletedVideos = continueWatching.filter(v => v.completed).length;
  const totalActiveCourses = Object.keys(groupedByCourse).length;

  return (
    <div className="p-4" style={{ 
      height: 'calc(100vh - 100px)',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <Toast ref={toast} />
      <ConfirmDialog />

      {/* Slim Header - Fixed height */}
      <div className="mb-4" style={{ flexShrink: 0 }}>
        <div className="flex flex-column sm:flex-row sm:align-items-center justify-content-between gap-3">
          <div>
            <h1 className="text-2xl font-bold m-0">My Courses</h1>
            <p className="text-color-secondary m-0 mt-1 text-sm">Continue watching your courses</p>
          </div>

          {/* Embedded Progress Summary */}
          <div className="mt-2 sm:mt-0">
            <div className="flex gap-2">
              <div className="text-center p-2 bg-blue-50 border-round" style={{ minWidth: '100px' }}>
                <div className="text-xl font-bold text-blue-600">
                  {totalVideosInProgress}
                </div>
                <div className="text-xs text-color-secondary">In Progress</div>
              </div>
              <div className="text-center p-2 bg-green-50 border-round" style={{ minWidth: '100px' }}>
                <div className="text-xl font-bold text-green-600">
                  {totalCompletedVideos}
                </div>
                <div className="text-xs text-color-secondary">Completed</div>
              </div>
              <div className="text-center p-2 bg-purple-50 border-round" style={{ minWidth: '100px' }}>
                <div className="text-xl font-bold text-purple-600">
                  {totalActiveCourses}
                </div>
                <div className="text-xs text-color-secondary">Active Courses</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Will scroll if needed */}
      <div className="flex flex-column lg:flex-row gap-4" style={{ 
        flex: 1,
        minHeight: 0,
        overflow: 'hidden'
      }}>
        {/* Left Panel - Fixed with scroll */}
        <div className="lg:w-3" style={{ 
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0
        }}>
          <Card className="h-full" style={{ 
            display: 'flex',
            flexDirection: 'column',
            overflow: 'auto'
          }}>
            <div style={{ 
              flex: 1,
              overflowY: 'auto',
              overflowX: 'hidden',
              minHeight: 0,
              scrollbarWidth: 'thin',
              scrollbarColor: '#c1c1c1 transparent'
            }}
            className="custom-scrollbar"
            >
              <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                  width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                  background: transparent;
                  border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                  background-color: #c1c1c1;
                  border-radius: 10px;
                  border: 2px solid transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                  background-color: #a8a8a8;
                }
              `}</style>
              {Object.entries(groupedByCourse).map(([courseId, { course, videos }]) => {
                const courseProgress = calculateCourseProgress(videos);
                const isCollapsed = collapsedCourses.has(courseId);
                const groupedVideosBySection = getGroupedVideosBySection(videos);

                return (
                  <div key={courseId} className="mb-3">
                    {/* Course Header */}
                    <div
                      className="p-3 border-round"
                      style={{
                        cursor: 'pointer',
                        background: 'linear-gradient(135deg, #f08649ff 0%, #f86d11ff 100%)',
                        transition: 'all 0.3s ease',
                        border: '1px solid #1e40af',
                        boxShadow: '0 2px 8px rgba(59, 130, 246, 0.15)',
                        position: 'relative',
                        overflow: 'hidauton'
                      }}
                      onClick={() => toggleCourseCollapse(courseId)}
                    >
                      <div className="relative z-2">
                        <div className="flex align-items-center justify-content-between">
                          <div className="flex align-items-center gap-2 flex-1">
                            <i className={`pi pi-chevron-${isCollapsed ? 'right' : 'down'} text-white`}
                              style={{ fontSize: '1rem' }}></i>
                            <Tooltip target={`.course-title-${courseId}`} position="top" />
                            <h3
                              className={`course-title-${courseId} font-semibold text-sm m-0`}
                              style={{
                                color: 'white',
                                fontWeight: '600',
                                fontSize: '0.95rem',
                                textShadow: '0 1px 2px rgba(0,0,0,0.2)',
                                lineHeight: '1.3',
                                height: '2.6em',
                                overflow: 'hidden',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical'
                              }}
                              data-pr-tooltip={course.title}
                            >
                              {course.title}
                            </h3>
                            <Badge
                              value={videos.length}
                              className="ml-2 flex-shrink-0"
                              style={{
                                fontWeight: '600',
                                background: 'rgba(255,255,255,0.2)',
                                color: 'white',
                                border: '1px solid rgba(255,255,255,0.3)',
                                fontSize: '0.75rem',
                                padding: '0.25rem 0.5rem'
                              }}
                            />
                          </div>

                          <div className="text-sm text-white font-bold flex align-items-center gap-1 flex-shrink-0">
                            <span>{courseProgress}%</span>
                            <i className="pi pi-chart-line text-xs" style={{ opacity: 0.9 }}></i>
                          </div>
                        </div>

                        {/* Slim progress indicator */}
                        <div className="w-full mt-2 flex align-items-center gap-2">
                          <div className="flex-1 bg-blue-800 bg-opacity-40 border-round" style={{ height: '4px' }}>
                            <div
                              className="bg-white border-round"
                              style={{
                                height: '4px',
                                width: `${courseProgress}%`,
                                transition: 'width 0.3s ease',
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Videos List - only show if course is not collapsed */}
                    {!isCollapsed && (
                      <div className="ml-2 mt-2">
                        {Object.entries(groupedVideosBySection).map(([sectionName, sectionVideos]) => (
                          <div key={sectionName} className="mb-2">
                            {/* Section Header */}
                            <div className="mb-1 pl-2">
                              <div className="flex align-items-center gap-1">
                                <i className="pi pi-folder text-primary-500 text-xs"></i>
                                <span className="text-xs font-semibold text-color-secondary">
                                  {sectionName}
                                </span>
                                <Badge
                                  value={sectionVideos.length}
                                  severity="info"
                                  size="small"
                                />
                              </div>
                            </div>

                            {/* Videos in this section */}
                            {sectionVideos.map((video) => {
                              const progressPercentage = video.duration > 0
                                ? Math.round((video.currentTime / video.duration) * 100)
                                : 0;
                              const isSelected = selectedCourse === courseId && selectedContent === video.contentId;

                              return (
                                <div
                                  key={video._id}
                                  className={`p-2 mb-1 border-round cursor-pointer transition-all transition-duration-150 ${isSelected ? 'bg-primary-50 border-1 border-primary-300' : 'surface-0 border-1 surface-border hover:surface-hover'}`}
                                  onClick={() => handleVideoSelect(courseId, video.contentId, video)}
                                >
                                  <div className="flex align-items-center justify-content-between">
                                    <span className="font-medium text-xs line-clamp-1 flex-1">
                                      {video.videoDetails?.title || video.videoTitle || video.title}
                                    </span>
                                    <span className="text-xs text-color-secondary ml-1 whitespace-nowrap">
                                      {formatTime(video.currentTime || 0)}/{formatTime(video.duration || 0)}
                                    </span>
                                  </div>

                                  <div className="flex align-items-center gap-1 text-xs text-color-secondary mt-1">
                                    <span className="flex align-items-center gap-1">
                                      <i className="pi pi-chart-bar text-2xs"></i>
                                      <span>{progressPercentage}%</span>
                                    </span>
                                    <span>•</span>
                                    <span className="flex align-items-center gap-1">
                                      <i className="pi pi-clock text-2xs"></i>
                                      <span>{new Date(video.lastWatchedAt).toLocaleDateString()}</span>
                                    </span>
                                  </div>

                                  {/* Video Progress Bar */}
                                  <div className="w-full bg-gray-200 border-round mt-1" style={{ height: '2px' }}>
                                    <div
                                      className="bg-green-500 border-round"
                                      style={{
                                        height: '2px',
                                        width: `${progressPercentage}%`
                                      }}
                                    />
                                  </div>

                                  {/* Small resume icon button */}
                                  <div className="flex justify-content-end mt-1">
                                    <button
                                      className="p-button p-component p-button-text p-button-sm flex align-items-center gap-1"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleVideoSelect(courseId, video.contentId, video);
                                      }}
                                      style={{
                                        padding: '0.125rem 0.375rem',
                                        color: '#3B82F6',
                                        fontSize: '0.75rem'
                                      }}
                                      title="Resume from last position"
                                    >
                                      <i className="pi pi-play text-xs"></i>
                                      <span className="text-xs">Resume</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right Panel - Fixed with scroll */}
        <div className="lg:w-9" style={{ 
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0
        }}>
          {selectedVideo && playerReady && (
            <Card className="h-full" style={{ 
              display: 'flex',
              flexDirection: 'column',
              overflow: 'auto'
            }}>
              {/* Bookmark Video Not Found Warning */}
              {bookmarkVideoNotFound && (
                <div className="mb-3 p-2 bg-yellow-50 border-round border-yellow-200" style={{ flexShrink: 0 }}>
                  <div className="flex align-items-center gap-2">
                    <i className="pi pi-exclamation-triangle text-yellow-600 text-lg"></i>
                    <div>
                      <h4 className="font-bold text-yellow-800 m-0 text-sm">Note: Playing Current Video</h4>
                      <p className="text-yellow-700 m-0 mt-1 text-xs">
                        "{bookmarkVideoTitle}" is not in your continue watching list.
                        Playing current video instead.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Video Info Header */}
              <div className="mb-4" style={{ flexShrink: 0 }}>
                <div style={{ textAlign: 'left', fontWeight: 700, fontSize: 16, marginBottom: 12 }}>
                  <div>
                    {videoSection && <div style={{ fontSize: '14px', color: '#666', marginBottom: '4px' }}>{videoSection}</div>}
                    <div style={{ fontSize: '12px', color: '#999', marginBottom: '4px' }}>{selectedVideo.courseTitle}</div>
                  </div>
                  <div>
                    {videoTitle}
                  </div>
                </div>
              </div>

              {/* Video Player Container - Fixed aspect ratio */}
              <div
                ref={playerContainerRef}
                style={{
                  background: 'black',
                  borderRadius: 8,
                  overflow: 'hidden',
                  position: 'relative',
                  height: playerHeight,
                  minHeight: '300px',
                  maxHeight: '520px',
                  flexShrink: 0
                }}
              >
                <ReactPlayer
                  ref={playerRef}
                  key={`${selectedVideo.contentId}-${selectedVideo.currentTime}`}
                  url={videoUrl}
                  playing={playing}
                  controls={true}
                  width="100%"
                  height="100%"
                  volume={volume}
                  muted={muted}
                  onProgress={handleProgress}
                  onDuration={handleDuration}
                  onReady={handlePlayerReady}
                  onEnded={() => {
                    setCurrentTime(duration);
                    if (selectedVideo && user?._id) {
                      courseService.updateContinueWatchingProgress({
                        userId: user._id,
                        courseId: selectedVideo.courseId,
                        contentId: selectedVideo.contentId,
                        currentTime: duration,
                        duration: duration,
                        lastWatchedAt: new Date().toISOString(),
                        completed: true
                      });
                    }
                  }}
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
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'rgba(0,0,0,0.5)',
                      cursor: 'pointer'
                    }}
                    onClick={togglePlay}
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

              {/* Tab Navigation and Content - Scrollable */}
              <div className="mt-4" style={{ 
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                overflow: 'hidden'
              }}>
                <div className="bg-surface-card p-2" style={{ flexShrink: 0 }}>
                  <div className="flex flex-wrap gap-1 justify-center">
                    <button
                      onClick={() => setActiveTab('description')}
                      className={`
                        p-button p-component p-button-text 
                        flex align-items-center gap-2 px-4 py-2
                        transition-all transition-duration-200
                        ${activeTab === 'description'
                          ? 'bg-primary-600 text-white shadow-sm font-semibold'
                          : 'bg-surface-ground text-color-secondary hover:bg-surface-hover hover:text-primary-600'
                        }
                      `}
                      style={{
                        border: 'none',
                        borderRadius: '20px',
                        outline: 'none'
                      }}
                    >
                      <i className={`pi pi-info-circle text-sm ${activeTab === 'description' ? 'text-white' : ''}`}></i>
                      <span className="p-button-label whitespace-nowrap text-sm">
                        Description
                      </span>
                    </button>
                    
                    <button
                      onClick={() => setActiveTab('bookmarks')}
                      className={`
                        p-button p-component p-button-text 
                        flex align-items-center gap-2 px-4 py-2
                        transition-all transition-duration-200
                        ${activeTab === 'bookmarks'
                          ? 'bg-primary-600 text-white shadow-sm font-semibold'
                          : 'bg-surface-ground text-color-secondary hover:bg-surface-hover hover:text-primary-600'
                        }
                      `}
                      style={{
                        border: 'none',
                        borderRadius: '20px',
                        outline: 'none'
                      }}
                    >
                      <i className={`pi pi-bookmark text-sm ${activeTab === 'bookmarks' ? 'text-white' : ''}`}></i>
                      <span className="p-button-label whitespace-nowrap text-sm">
                        Bookmarks
                      </span>
                    </button>
                  </div>
                </div>

                {/* Tab Content - Scrollable */}
                <div style={{ 
                  flex: 1,
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  minHeight: 0,
                  scrollbarWidth: 'thin',
                  scrollbarColor: '#c1c1c1 transparent'
                }}
                className="custom-scrollbar"
                >
                  {activeTab === 'description' ? (
                    videoDescription ? (
                      <div className="p-4 border-round surface-50 mt-4">
                        <h4 className="font-bold mb-3 text-lg">Video Description</h4>
                        <div className="text-sm text-color-secondary line-height-3 whitespace-pre-wrap">
                          {videoDescription}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 border-round surface-50 text-center mt-4">
                        <p className="text-color-secondary m-0">No description available for this video.</p>
                      </div>
                    )
                  ) : (
                    <div className="p-4 border-round surface-50 mt-4">
                      <div className="flex align-items-center justify-content-between mb-3">
                        <h4 className="font-bold m-0 text-lg">Bookmarks & Notes</h4>
                        <div className="flex align-items-center gap-2">
                          <span className="text-xs text-color-secondary">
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
                      {selectedCourse && (
                        <CourseBookmarks
                          courseId={selectedCourse}
                          onPlayFromBookmark={handleBookmarkPlayFromComponent}
                          bookmarksUpdated={bookmarksUpdated}
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}