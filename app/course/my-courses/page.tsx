'use client';

import { useEffect, useState, useRef } from 'react';
import ReactPlayer from 'react-player';
import { ProgressBar } from 'primereact/progressbar';
import { courseService } from '@/services/courseService';
import { useAuth } from '@/context/AuthContext';

interface ContinueWatchingItem {
  _id: string;
  userId: string;
  courseId: string;
  sectionId: string;
  contentId: string;
  courseTitle: string;
  sectionTitle: string;
  videoTitle: string;
  videoFile: string;
  title: string;
  description: string;
  thumbnail: string;
  currentTime: number;
  duration: number;
  progressPercentage: number;
  lastWatchedAt: string;
  completed: boolean;
  isActive: boolean;
  deviceInfo: any;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

interface GroupedCourse {
  courseId: string;
  courseTitle: string;
  items: ContinueWatchingItem[];
}

export default function MyCoursesPage() {
  const [groupedCourses, setGroupedCourses] = useState<GroupedCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<ContinueWatchingItem | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const playerRef = useRef(null);
  const { user } = useAuth();

  useEffect(() => {
    const loadContinueWatchingCourses = async () => {
      if (!user?._id) {
        setLoading(false);
        setError('User not authenticated');
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        const continueWatchingItems = await courseService.getContinueWatchingByUserId(user._id);
        
        // Group by courseId
        const grouped = continueWatchingItems.reduce((acc: GroupedCourse[], item) => {
          const existingCourse = acc.find(group => group.courseId === item.courseId);
          
          if (existingCourse) {
            existingCourse.items.push(item);
          } else {
            acc.push({
              courseId: item.courseId,
              courseTitle: item.courseTitle || 'Unknown Course',
              items: [item]
            });
          }
          return acc;
        }, []);
        
        setGroupedCourses(grouped);
        
        // Auto-select first video if available
        if (grouped.length > 0 && grouped[0].items.length > 0) {
          setSelectedVideo(grouped[0].items[0]);
        }
      } catch (err) {
        console.error('Error loading continue watching courses:', err);
        setError('Failed to load your courses. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadContinueWatchingCourses();
  }, [user?._id]);

  const handleVideoClick = (video: ContinueWatchingItem) => {
    setSelectedVideo(video);
    setPlaying(true);
    setCurrentTime(video.currentTime || 0);
  };

  const handleProgress = (state: any) => {
    setCurrentTime(state.playedSeconds);
  };

  const handleDuration = (duration: number) => {
    setDuration(duration);
  };

  const formatProgressTime = (seconds: number): string => {
    if (!seconds || seconds === 0) return '0:00';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string): string => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Unknown date';
    }
  };

  const getVideoUrl = (video: ContinueWatchingItem) => {
    // You'll need to adjust this URL based on your video storage structure
    const baseURL = process.env.NEXT_PUBLIC_CONTENT_URL || 'http://192.168.1.8:4000/api/video';
    console.log(`${baseURL}/${video.courseTitle}/${video.sectionTitle}/${video.videoFile}`);
    return `${baseURL}/${video.courseTitle}/${video.sectionTitle}/${video.videoFile}`;
  };

  if (loading) {
    return (
      <div className="flex h-screen">
        <div className="flex justify-center items-center w-full">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen">
        <div className="flex justify-center items-center w-full">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <div className="text-red-800 mb-4">{error}</div>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Left Sidebar - Continue Watching List (30%) */}
      <div className="w-1/3 bg-white border-r border-gray-200 overflow-y-auto">
        <div className="p-4 border-b border-gray-200">
          <h1 className="text-xl font-bold text-gray-900">Continue Watching</h1>
          <p className="text-sm text-gray-600 mt-1">
            {groupedCourses.length} course{groupedCourses.length !== 1 ? 's' : ''} in progress
          </p>
        </div>

        {groupedCourses.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 p-4 text-center">
            <div className="text-gray-400 mb-3">
              <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-md font-medium text-gray-900 mb-1">No courses in progress</h3>
            <p className="text-gray-500 text-sm">Start watching courses to see them here.</p>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            {groupedCourses.map((group) => (
              <div key={group.courseId} className="bg-gray-50 rounded-lg p-3">
                <h3 className="font-semibold text-gray-900 mb-2 text-sm">
                  {group.courseTitle}
                </h3>
                <div className="space-y-2">
                  {group.items.map((item) => (
                    <div
                      key={item._id}
                      className={`p-2 rounded cursor-pointer transition-colors ${
                        selectedVideo?._id === item._id
                          ? 'bg-blue-100 border border-blue-300'
                          : 'bg-white border border-gray-200 hover:bg-gray-50'
                      }`}
                      onClick={() => handleVideoClick(item)}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="font-medium text-gray-900 text-sm leading-tight">
                          {item.videoTitle}
                        </h4>
                        <span className={`text-xs px-1 py-0.5 rounded ${
                          item.completed 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {item.completed ? '✓' : '▶'}
                        </span>
                      </div>
                      
                      <div className="flex justify-between text-xs text-gray-600 mb-1">
                        <span>{item.progressPercentage}%</span>
                        <span>
                          {formatProgressTime(item.currentTime)} / {formatProgressTime(item.duration)}
                        </span>
                      </div>
                      
                      <ProgressBar 
                        value={item.progressPercentage} 
                        showValue={false}
                        style={{ height: '4px' }}
                        className="border-round"
                      />
                      
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-xs text-gray-500">
                          {formatDate(item.lastWatchedAt)}
                        </span>
                        <span className="text-xs text-gray-500">
                          {item.sectionTitle}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right Content - Video Player (70%) */}
      <div className="flex-1 flex flex-col">
        {selectedVideo ? (
          <>
            {/* Video Player */}
            <div className="flex-1 bg-black relative">
              <ReactPlayer
                ref={playerRef}
                url={getVideoUrl(selectedVideo)}
                playing={playing}
                controls
                width="100%"
                height="100%"
                onProgress={handleProgress}
                onDuration={handleDuration}
                onReady={() => {
                  // Seek to the saved position when player is ready
                  if (playerRef.current && selectedVideo.currentTime > 0) {
                    playerRef.current.seekTo(selectedVideo.currentTime, 'seconds');
                  }
                }}
              />
              
              {/* Progress Overlay */}
              <div className="absolute top-4 left-4 bg-black bg-opacity-70 text-white p-2 rounded text-sm">
                <div>Progress: {duration > 0 ? Math.round((currentTime / duration) * 100) : 0}%</div>
                <div className="text-xs opacity-80">
                  {formatProgressTime(currentTime)} / {formatProgressTime(duration)}
                </div>
              </div>
            </div>

            {/* Video Info */}
            <div className="bg-white border-t border-gray-200 p-4">
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                {selectedVideo.videoTitle}
              </h2>
              <div className="grid grid-cols-3 gap-4 text-sm text-gray-600">
                <div>
                  <span className="font-semibold">Course:</span> {selectedVideo.courseTitle}
                </div>
                <div>
                  <span className="font-semibold">Section:</span> {selectedVideo.sectionTitle}
                </div>
                <div>
                  <span className="font-semibold">Progress:</span> {selectedVideo.progressPercentage}%
                </div>
              </div>
            </div>
          </>
        ) : (
          // Empty state when no video is selected
          <div className="flex-1 flex flex-col items-center justify-center bg-gray-100">
            <div className="text-center">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a video to play</h3>
              <p className="text-gray-600">Choose a video from your continue watching list to start playing.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}