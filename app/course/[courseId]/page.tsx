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
  const [activeTab, setActiveTab] = useState<'overview' | 'content' | 'resources' | 'bookmarks'>('overview');
  const [showFullDescription, setShowFullDescription] = useState(false);
  const { token, isAuthenticated, user, setToken, setUser } = useAuth();
  const userId = user?._id;
  
  // State to track bookmark updates
  const [bookmarksUpdated, setBookmarksUpdated] = useState(0);

  //const courseImgBaseURL = `http://192.168.1.8:4000/api/video`; // Pick from .env'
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

  // Handle play from bookmark
  const handlePlayFromBookmark = useCallback((timestamp: string) => {
    // This function will be passed to CourseBookmarks and then to CoursePlayer
    // For now, we'll just log and show a toast
    console.log('Play from bookmark requested:', timestamp);
    
    // Show toast notification
    const event = new CustomEvent('show-toast', {
      detail: {
        severity: 'info',
        summary: 'Bookmark Playback',
        detail: `Playing from timestamp: ${timestamp}`
      }
    });
    window.dispatchEvent(event);
    
    // Scroll to video player
    const videoPlayer = document.querySelector('.video-player-container');
    if (videoPlayer) {
      videoPlayer.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
      });
    }
  }, []);

  // Handle bookmark updates from VideoList
  const handleBookmarkUpdate = useCallback(() => {
    // Increment counter to trigger CourseBookmarks refresh
    setBookmarksUpdated(prev => prev + 1);
    console.log('Bookmark update triggered from VideoList');
  }, []);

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

  return (
    <div className="grid">
      {/* Course Hero Section */}
      <div className="col-12">
        <div className="card">
          <div className="flex flex-column md:flex-row gap-6">
            {/* Course Image */}
            <div className="flex-shrink-0">
              {course.courseImg || course.courseThumb ? (
                <div className="w-12rem h-9rem bg-white border-round border-1 surface-border flex align-items-center justify-content-center overflow-hidden">
                  <img
                    src={`${courseImgBaseURL}/${course.folderName}/${course.courseImg}`}
                    alt={course.title}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              ) : (
                <div className="w-12rem h-9rem surface-ground border-round border-1 surface-border flex align-items-center justify-content-center">
                  <img
                    src={`../No_Image_${Math.floor(Math.random() * 10) + 1}.png`}
                    alt={course.title}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              )}
            </div>

            {/* Course Info */}
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-900 mb-3">{course.title}</h2>
              {course.courseDescription && (
                <div className="mb-4">
                  <div
                    className="text-color-secondary line-height-3 text-base"
                    style={{
                      whiteSpace: 'pre-line',
                      maxHeight: showFullDescription ? 'none' : '7.5rem',
                      overflow: 'hidden'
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
                      className="p-button p-component p-button-text p-button-primary mt-2"
                    >
                      <span className="p-button-label">Read more</span>
                      <i className="pi pi-arrow-down ml-2"></i>
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-nogutter grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                <div className="surface-ground border-round p-3">
                  <div className="text-sm text-color-secondary">Total Size</div>
                  <div className="text-lg font-semibold text-900">{formatCourseSize(course.sizeBytes)}</div>
                </div>
                <div className="surface-ground border-round p-3">
                  <div className="text-sm text-color-secondary">Sections</div>
                  <div className="text-lg font-semibold text-900">{course.sectionCount}</div>
                </div>
                <div className="surface-ground border-round p-3">
                  <div className="text-sm text-color-secondary">Videos</div>
                  <div className="text-lg font-semibold text-900">{course.totalVideos}</div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => router.push('/')}
                  className="p-button p-component p-button-text mr-3"
                >
                  <i className="pi pi-arrow-left mr-2"></i>
                  <span className="p-button-label">Back to Courses</span>
                </button>
                <button className="p-button p-component">
                  <span className="p-button-label">Start Learning</span>
                </button>
                <button className="p-button p-component p-button-outlined">
                  <span className="p-button-label">Bookmark Course</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="col-12">
        <CoursePlayer 
          course={course} 
          courseId={course._id} 
          userId={userId} 
          // onBookmarkUpdate={handleBookmarkUpdate} // Pass callback
          // onPlayFromBookmark={handlePlayFromBookmark} // Pass callback
        />
      </div>

      {/* Tab Navigation */}
      <div className="col-12">
        <div className="card">
          <div className="flex flex-wrap gap-3 border-bottom-1 surface-border pb-3">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'content', label: 'Course Content' },
              { id: 'resources', label: 'Resources' },
              { id: 'bookmarks', label: 'Bookmarks' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`p-button p-component p-button-text ${activeTab === tab.id ? 'p-button-primary' : ''
                  }`}
              >
                <span className="p-button-label">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="col-12">
        {activeTab === 'overview' && (
          <div className="card" id="overview-section">
            <CourseOverview courseId={courseId} />
          </div>
        )}

        {activeTab === 'content' && (
          <div className="card">
            <CourseSections courseId={courseId} />
          </div>
        )}

        {activeTab === 'resources' && (
          <div className="card">
            <div className="border-bottom-1 surface-border pb-4 mb-4">
              <h3 className="text-xl font-semibold mb-2">Course Resources</h3>
              <p className="text-color-secondary m-0">
                Additional materials and assets for this course
              </p>
            </div>
            <CourseResources courseId={courseId} course={course} />
          </div>
        )}

        {activeTab === 'bookmarks' && (
          <div className="card">
            <div className="border-bottom-1 surface-border pb-4 mb-4">
              <h3 className="text-xl font-semibold mb-2">Course Bookmarks</h3>
              <p className="text-color-secondary m-0">
                Your saved bookmarks and notes for this course
              </p>
            </div>
            <CourseBookmarks
              courseId={courseId}
              //onPlayFromBookmark={handlePlayFromBookmark}
              //bookmarksUpdated={bookmarksUpdated} // Pass update trigger
            />
          </div>
        )}
      </div>
    </div>
  );
}