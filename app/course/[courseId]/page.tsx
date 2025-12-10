'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Course } from '@/types/course';
import { courseService } from '@/services/courseService';
import CoursePlayer from '@/component/CoursePlayer';
import CourseOverview from '@/component/CourseOverview';
import CourseSections from '@/component/CourseSections';
import CourseResources from '@/component/CourseResources';
import CourseBookmarks from '@/component/CourseBookmarks';
import CourseChat from '@/component/CourseChat';
import { useAuth } from '@/context/AuthContext';
import {
  htmlToPlainBulletText,
  getTextPreview,
  shouldShowReadMore,
  scrollToSectionWithDelay
} from '@/utils/htmlHelper';

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'content' | 'resources' | 'bookmarks' | 'chat'>('overview');
  const [showFullDescription, setShowFullDescription] = useState(false);
  const { token, isAuthenticated, user, setToken, setUser } = useAuth();
  const userId = user?._id;

  // State for chat functionality
  const [currentTranscript, setCurrentTranscript] = useState<string>('');
  const [currentContentId, setCurrentContentId] = useState<string>('');
  const [transcriptLoading, setTranscriptLoading] = useState(false);

  // State to track bookmark updates
  const [bookmarksUpdated, setBookmarksUpdated] = useState(0);

  const courseImgBaseURL = process.env.NEXT_PUBLIC_CONTENT_URL || `http://192.168.1.8:4000/api/video`;

  useEffect(() => {
    const loadCourseData = async () => {
      try {
        setLoading(true);
        setError(null);
        const courseData = await courseService.getCourseById(courseId);
        setCourse(courseData);
      } catch (err) {
        console.error('Error loading course data:', err);
        setError('Failed to load course details. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadCourseData();
  }, [courseId]);

  // Function to load transcript for current video
  const loadTranscript = useCallback(async (contentId: string) => {
    if (!contentId || !token) {
      setCurrentTranscript('');
      return;
    }

    try {
      setTranscriptLoading(true);
      const response = await fetch(`http://192.168.1.8:8000/api/v1/course-contents/${contentId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentTranscript(data.lessonTranscript || '');
        setCurrentContentId(contentId);
      } else {
        setCurrentTranscript('');
      }
    } catch (err) {
      console.error('Error fetching transcript:', err);
      setCurrentTranscript('');
    } finally {
      setTranscriptLoading(false);
    }
  }, [token]);

  // Listen for video changes to update transcript for chat
  useEffect(() => {
    const handleVideoChange = (event: any) => {
      if (event.detail?.contentId) {
        loadTranscript(event.detail.contentId);
      }
    };

    window.addEventListener('video-changed', handleVideoChange);
    return () => {
      window.removeEventListener('video-changed', handleVideoChange);
    };
  }, [loadTranscript]);

  const formatCourseSize = (sizeBytes: any): string => {
    try {
      let size: number;

      if (sizeBytes && typeof sizeBytes === 'object' && sizeBytes.$numberLong) {
        size = parseInt(sizeBytes.$numberLong);
      } else if (typeof sizeBytes === 'number') {
        size = sizeBytes;
      } else if (typeof sizeBytes === 'string') {
        size = parseInt(sizeBytes);
      } else {
        size = 0;
      }

      if (size === 0) return '0 Bytes';
      const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(size) / Math.log(1024));
      return Math.round(size / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
    } catch {
      return '0 Bytes';
    }
  };

  const handleReadMore = () => {
    setActiveTab('overview');
    scrollToSectionWithDelay('overview-section');
  };

  const getDescriptionPreview = () => {
    if (!course?.courseDescription) return '';

    const plainText = htmlToPlainBulletText(course.courseDescription);
    return getTextPreview(plainText, 5);
  };

  const getShouldShowReadMore = () => {
    if (!course?.courseDescription) return false;

    const plainText = htmlToPlainBulletText(course.courseDescription);
    return shouldShowReadMore(plainText, 5);
  };

  // Handle bookmark updates from VideoList
  const handleBookmarkUpdate = useCallback(() => {
    setBookmarksUpdated(prev => prev + 1);
    console.log('Bookmark update triggered from VideoList');
  }, []);

  // Handle timestamp click from chat
  const handleTimestampClick = useCallback((timestamp: string) => {
    const event = new CustomEvent('seek-to-timestamp', {
      detail: { timestamp }
    });
    window.dispatchEvent(event);
  }, []);

  // Tab configuration
  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'pi pi-info-circle' },
    { id: 'content', label: 'Content', icon: 'pi pi-list' },
    { id: 'resources', label: 'Resources', icon: 'pi pi-file' },
    { id: 'bookmarks', label: 'Bookmarks', icon: 'pi pi-bookmark' },
    { id: 'chat', label: 'Chat Assistant', icon: 'pi pi-comments' }
  ];

  if (loading) {
    return (
      <div className="card">
        <div className="flex align-items-center justify-content-center min-h-30rem">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="p-4">
          <div className="flex align-items-center justify-content-between p-4 border-round border-1 surface-border border-red-300 bg-red-50">
            <div className="text-red-800">{error}</div>
            <button
              onClick={() => window.location.reload()}
              className="p-button p-component p-button-outlined p-button-danger"
            >
              <span className="p-button-label">Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <div className="text-color-secondary text-lg mb-4">Course not found</div>
          <button
            onClick={() => router.push('/')}
            className="p-button p-component"
          >
            <span className="p-button-label">Back to Courses</span>
          </button>
        </div>
      </div>
    );
  }

  // Render tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="card p-4" id="overview-section">
            <CourseOverview courseId={courseId} />
          </div>
        );
      case 'content':
        return (
          <div className="card p-4">
            <CourseSections courseId={courseId} />
          </div>
        );
      case 'resources':
        return (
          <div className="card p-4">
            <div className="border-bottom-1 surface-border pb-3 mb-3">
              <h3 className="text-lg font-semibold mb-1">Course Resources</h3>
              <p className="text-sm text-color-secondary m-0">
                Additional materials and assets for this course
              </p>
            </div>
            <CourseResources courseId={courseId} course={course} />
          </div>
        );
      case 'bookmarks':
        return (
          <div className="card p-4">
            <div className="border-bottom-1 surface-border pb-3 mb-3">
              <h3 className="text-lg font-semibold mb-1">Course Bookmarks</h3>
              <p className="text-sm text-color-secondary m-0">
                Your saved bookmarks and notes for this course
              </p>
            </div>
            <CourseBookmarks
              courseId={courseId}
              onPlayFromBookmark={(timestamp) => {
                console.log('Playing from bookmark:', timestamp);
              }}
              bookmarksUpdated={bookmarksUpdated}
            />
          </div>
        );
// In the tab content switch case for 'chat':
case 'chat':
  return (
    <div className="card p-4">
      <div className="border-bottom-1 surface-border pb-3 mb-3">
        <h3 className="text-lg font-semibold mb-1">Chat with Video</h3>
        <p className="text-sm text-color-secondary m-0">
          Ask questions about the video content
        </p>
      </div>
      {transcriptLoading ? (
        <div className="flex align-items-center justify-content-center min-h-10rem">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
        </div>
      ) : !currentTranscript ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-blue-100 border-round-full flex align-items-center justify-content-center mx-auto mb-4">
            <i className="pi pi-video text-2xl text-blue-600"></i>
          </div>
          <h3 className="text-lg font-semibold text-900 mb-2">Start Watching to Chat</h3>
          <p className="text-color-secondary mb-4">
            Play a video to enable the chat assistant. Ask questions about the video content.
          </p>
        </div>
      ) : (
        <CourseChat
          courseId={courseId}
          contentId={currentContentId}
          transcript={currentTranscript}
        />

      )}
    </div>
  );
      default:
        return null;
    }
  };

  return (
    <div className="grid">
      {/* COMPACT Course Hero Section */}
      <div className="col-12">
        <div className="card p-3">
          {/* Back arrow and Title above everything */}
          <div className="flex align-items-center gap-2 mb-3">
            <button
              onClick={() => router.push('/')}
              className="p-button p-component p-button-text p-button-sm flex-shrink-0"
              title="Back to Courses"
            >
              <i className="pi pi-arrow-left"></i>
            </button>
            <h2 className="text-xl font-bold text-900 m-0 line-clamp-2 flex-1">
              {course.title}
            </h2>
          </div>

          <div className="flex flex-column md:flex-row gap-4">
            {/* Course Image */}
            <div className="flex-shrink-0 md:w-5/12 lg:w-4/12">
              {course.courseImg || course.courseThumb ? (
                <div 
                  className="w-full bg-white border-round border-1 surface-border flex align-items-center justify-content-center overflow-hidden"
                  style={{ height: '180px', aspectRatio: '16/9' }}
                >
                  <img
                    src={`${courseImgBaseURL}/${course.folderName}/${course.courseImg}`}
                    alt={course.title}
                    className="max-h-full max-w-full object-cover"
                  />
                </div>
              ) : (
                <div 
                  className="w-full surface-ground border-round border-1 surface-border flex align-items-center justify-content-center"
                  style={{ height: '180px', aspectRatio: '16/9' }}
                >
                  <img
                    src={`../No_Image_${Math.floor(Math.random() * 10) + 1}.png`}
                    alt={course.title}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              )}
            </div>

            {/* Course Info */}
            <div className="flex-1 min-w-0 md:w-7/12 lg:w-8/12 flex flex-column">
              <div className="flex-1">
                {/* Compact Stats Grid */}
                <div className="grid grid-nogutter grid-cols-3 gap-2 mb-3">
                  <div className="surface-ground border-round p-2 text-center">
                    <div className="text-xs text-color-secondary">Size</div>
                    <div className="text-sm font-semibold text-900">{formatCourseSize(course.sizeBytes)}</div>
                  </div>
                  <div className="surface-ground border-round p-2 text-center">
                    <div className="text-xs text-color-secondary">Sections</div>
                    <div className="text-sm font-semibold text-900">{course.sectionCount}</div>
                  </div>
                  <div className="surface-ground border-round p-2 text-center">
                    <div className="text-xs text-color-secondary">Videos</div>
                    <div className="text-sm font-semibold text-900">{course.totalVideos}</div>
                  </div>
                </div>

                {/* Description */}
                {course.courseDescription && (
                  <div className="mb-3">
                    <div
                      className="text-sm text-color-secondary line-height-3"
                      style={{
                        whiteSpace: 'pre-line',
                        maxHeight: showFullDescription ? 'none' : '7.5rem',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: showFullDescription ? 'none' : 5,
                        WebkitBoxOrient: 'vertical'
                      }}
                    >
                      {showFullDescription
                        ? htmlToPlainBulletText(course.courseDescription)
                        : getDescriptionPreview()
                      }
                    </div>
                    {getShouldShowReadMore() && !showFullDescription && (
                      <button
                        onClick={handleReadMore}
                        className="p-button p-component p-button-text p-button-primary p-button-sm mt-2"
                      >
                        <span className="p-button-label">Read more</span>
                        <i className="pi pi-arrow-down ml-1 text-xs"></i>
                      </button>
                    )}
                    <button
                      onClick={handleReadMore}
                      className="p-button p-component p-button-text p-button-primary p-button-sm mt-2"
                    >
                      <i className="pi pi-play mr-2"></i>
                      <span className="p-button-label">Start Learning</span>
                    </button>
                    <button
                      onClick={handleReadMore}
                      className="p-button p-component p-button-text p-button-primary p-button-sm mt-2"
                    >
                      <i className="pi pi-bookmark mr-2"></i>
                      <span className="p-button-label">My Courses</span>
                    </button>
                    <button
                      onClick={handleReadMore}
                      className="p-button p-component p-button-text p-button-primary p-button-sm mt-2"
                    >
                      <i className="pi pi-share-alt mr-2"></i>
                      <span className="p-button-label">Share</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Course Player */}
      <div className="col-12 mt-1">
        <CoursePlayer
          course={course}
          courseId={course._id}
          userId={userId}
          onBookmarkUpdate={handleBookmarkUpdate}
        />
      </div>

      {/* Tab Navigation */}
      <div className="col-12">
        <div className="bg-surface-card p-2">
          <div className="flex flex-wrap gap-1 justify-center">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`
                  p-button p-component p-button-text 
                  flex align-items-center gap-2 px-4 py-2
                  transition-all transition-duration-200
                  ${activeTab === tab.id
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
                <i className={`pi ${tab.icon} text-sm ${activeTab === tab.id ? 'text-white' : ''}`}></i>
                <span className="p-button-label whitespace-nowrap text-sm">
                  {tab.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab Content - Simple implementation without complex transitions */}
      <div className="col-12 mt-2">
        {renderTabContent()}
      </div>
    </div>
  );
}