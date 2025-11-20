'use client';

import { useEffect, useState } from 'react';
import { ProgressBar } from 'primereact/progressbar';
import { courseService, ContinueWatchingWithCourse } from '@/services/courseService';
import ReactPlayer from 'react-player';
import 'primereact/resources/themes/lara-light-cyan/theme.css';
import 'primereact/resources/primereact.min.css';

export default function MyCoursesPage() {
  const [continueWatchingItems, setContinueWatchingItems] = useState<ContinueWatchingWithCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<ContinueWatchingWithCourse | null>(null);
  const [playing, setPlaying] = useState(false);
  const videoBaseURL = `http://localhost:4000/api/video/`;

  useEffect(() => {
    const loadContinueWatchingCourses = async () => {
      const userID = '691c7c20cd9a938e4f8b1592';
      try {
        setLoading(true);
        setError(null);
        const courses = await courseService.getContinueWatchingByUserId(userID);
        
        setContinueWatchingItems(courses);
        
        // Auto-select the first video if available
        if (courses.length > 0 && !selectedVideo) {
          setSelectedVideo(courses[0]);
        }
      } catch (err) {
        console.error('Error loading continue watching courses:', err);
        setError('Failed to load your courses. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadContinueWatchingCourses();
  }, []);

  const formatProgressTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const handleVideoClick = (video: ContinueWatchingWithCourse) => {
    setSelectedVideo(video);
    setPlaying(true);
  };

  const handleVideoProgress = (state: any) => {
    console.log('Video progress:', state);
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center min-h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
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
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-1">My Courses</h1>
        <p className="text-gray-600">Continue learning from where you left off</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Recently Watched Section - Fixed 30% width */}
        <div className="w-full lg:w-[30%]">
          <section className="mb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Continue Watching</h2>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
                  {continueWatchingItems.length} videos
                </span>
              </div>
            </div>

            {continueWatchingItems.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded border border-dashed border-gray-300">
                <div className="text-gray-400 mb-3">
                  <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-md font-medium text-gray-900 mb-1">No courses in progress</h3>
                <p className="text-gray-500 mb-3">Start watching courses to see them here.</p>
                <a
                  href="/"
                  className="inline-flex items-center px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                >
                  Browse Courses
                </a>
              </div>
            ) : (
              <div className="max-h-[70vh] overflow-y-auto pr-2 space-y-3">
                {continueWatchingItems.map((item) => (
                  <div 
                    key={item._id} 
                    className={`border rounded p-3 cursor-pointer transition-all hover:shadow-md ${
                      selectedVideo?._id === item._id 
                        ? 'border-blue-500 bg-blue-50 shadow-md ring-2 ring-blue-200' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => handleVideoClick(item)}
                  >
                    {/* Active playing indicator */}
                    {selectedVideo?._id === item._id && (
                      <div className="flex items-center gap-1 mb-2">
                        <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
                        <span className="text-xs font-medium text-blue-600">Now Playing</span>
                      </div>
                    )}
                    
                    {/* Course Title */}
                    <div className="mb-2">
                      <h3 className="text-sm font-semibold text-gray-700 line-clamp-1">
                        {item.course.title}
                      </h3>
                    </div>
                    
                    <h4 className="text-md font-semibold text-gray-900 mb-2 line-clamp-2">{item.sectionTitle}</h4>
                    
                    <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                      <div>
                        <div className="text-gray-500">Progress</div>
                        <div className="font-medium">{item.progressPercentage}%</div>
                      </div>
                      
                      <div>
                        <div className="text-gray-500">Time</div>
                        <div className="font-medium">
                          {formatProgressTime(item.currentTime)} / {formatProgressTime(item.duration)}
                        </div>
                      </div>

                      <div>
                        <div className="text-gray-500">Last watched</div>
                        <div className="font-medium">{new Date(item.lastWatchedAt).toLocaleDateString()}</div>
                      </div>

                      <div>
                        <div className="text-gray-500">Status</div>
                        <div>
                          {item.completed ? (
                            <span className="inline-flex items-center text-green-700 text-xs">
                              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                              Completed
                            </span>
                          ) : (
                            <span className="text-yellow-700 text-xs">In Progress</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="w-full">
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
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Section - 70% width with Statistics and Video Player */}
        <div className="w-full lg:w-[70%]">
          {/* Learning Statistics Section - Moved to top */}
          {continueWatchingItems.length > 0 && (
            <div className="bg-gray-50 rounded p-4 mb-6">
              <h3 className="text-md font-semibold text-gray-800 mb-3">Learning Statistics</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center bg-white rounded p-3 shadow-sm">
                  <div className="text-xl font-bold text-blue-600">
                    {new Set(continueWatchingItems.map(item => item.course._id)).size}
                  </div>
                  <div className="text-xs text-gray-600">Courses</div>
                </div>
                <div className="text-center bg-white rounded p-3 shadow-sm">
                  <div className="text-xl font-bold text-green-600">
                    {continueWatchingItems.filter(item => item.completed).length}
                  </div>
                  <div className="text-xs text-gray-600">Completed</div>
                </div>
                <div className="text-center bg-white rounded p-3 shadow-sm">
                  <div className="text-xl font-bold text-purple-600">
                    {Math.round(
                      continueWatchingItems.reduce((acc, item) => acc + item.progressPercentage, 0) /
                      Math.max(continueWatchingItems.length, 1)
                    )}%
                  </div>
                  <div className="text-xs text-gray-600">Avg Progress</div>
                </div>
                <div className="text-center bg-white rounded p-3 shadow-sm">
                  <div className="text-xl font-bold text-orange-600">
                    {continueWatchingItems.length}
                  </div>
                  <div className="text-xs text-gray-600">Videos</div>
                </div>
              </div>
            </div>
          )}

          {/* Video Player Section */}
          <section className="bg-white rounded border border-gray-200">
            {/* Video Player */}
            <div className="bg-black rounded-t-lg overflow-hidden">
              {selectedVideo ? (
                <ReactPlayer
                  url={videoBaseURL + "/" + selectedVideo.courserTitle + "/" + selectedVideo.sectionTitle + "/" + selectedVideo.videoFile}
                  width="100%"
                  height="400px"
                  playing={playing}
                  controls={true}
                  onProgress={handleVideoProgress}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  config={{
                    file: {
                      attributes: {
                        controlsList: 'nodownload'
                      }
                    }
                  }}
                />
              ) : (
                <div className="w-full h-96 bg-gray-800 flex items-center justify-center">
                  <div className="text-center text-gray-400">
                    <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <p className="text-lg">Select a video to play</p>
                  </div>
                </div>
              )}
            </div>

            {/* Caption/Title Section */}
            <div className="p-4 border-t border-gray-200">
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                {selectedVideo ? selectedVideo.sectionTitle : 'No video selected'}
              </h2>
              {selectedVideo && (
                <>
                  <p className="text-gray-600 text-sm mb-2">
                    Course: {selectedVideo.course.title}
                  </p>
                  <p className="text-gray-600 text-sm">
                    {selectedVideo.description || 'Continue watching from where you left off.'}
                  </p>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}