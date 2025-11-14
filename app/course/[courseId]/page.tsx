'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Course, CourseContent, CourseSectionAssets } from '@/types/course';
import { courseService } from '@/services/courseService';
import CoursePlayer from '@/component/CoursePlayer';

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;

  const [course, setCourse] = useState<Course | null>(null);
  const [courseContent, setCourseContent] = useState<CourseContent[]>([]);
  const [sectionAssets, setSectionAssets] = useState<CourseSectionAssets[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'content' | 'resources'>('overview');

  useEffect(() => {
    loadCourseData();
  }, [courseId]);

  const loadCourseData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [courseData, contentData, assetsData] = await Promise.all([
        courseService.getCourseById(courseId),
        courseService.getCourseContent(courseId),
        courseService.getCourseSectionAssets(courseId)
      ]);

      setCourse(courseData);
      setCourseContent(contentData);
      setSectionAssets(assetsData);
    } catch (err) {
      console.error('Error loading course data:', err);
      setError('Failed to load course details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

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
      
      return formatFileSize(size);
    } catch {
      return '0 Bytes';
    }
  };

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
              onClick={loadCourseData}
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
      {/* <div className="col-12">
        <div className="flex align-items-center justify-content-between mb-5">
          <div className="flex align-items-center">
            <button 
              onClick={() => router.push('/')}
              className="p-button p-component p-button-text mr-3"
            >
              <i className="pi pi-arrow-left mr-2"></i>
              <span className="p-button-label">Back to Courses</span>
            </button>
            <h1 className="text-900 font-bold text-4xl m-0">Course Details</h1>
          </div>
          <div className="text-color-secondary">
            {formatCourseSize(course.sizeBytes)} • {course.sectionCount} sections • {course.totalVideos} videos
          </div>
        </div>
      </div> */}

      {/* Course Hero Section */}
      <div className="col-12">
        <div className="card">
          <div className="flex flex-column md:flex-row gap-6">
            {/* Course Image */}
            <div className="flex-shrink-0">
              {course.courseImg || course.courseThumb ? (
                <div className="w-12rem h-9rem bg-white border-round border-1 surface-border flex align-items-center justify-content-center overflow-hidden">
                  <img
                    src={course.courseImg || course.courseThumb}
                    alt={course.title}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              ) : (
                <div className="w-12rem h-9rem surface-ground border-round border-1 surface-border flex align-items-center justify-content-center">
                  <span className="text-color-secondary font-medium">No Image</span>
                </div>
              )}
            </div>

            {/* Course Info */}
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-900 mb-3">{course.title}</h2>
              
              {course.courseDescription && (
                <div className="mb-4">
                  <p className="text-color-secondary whitespace-pre-line line-height-3">{course.courseDescription}</p>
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
              <CoursePlayer items={course} courseId={course._id} />
    </div>
      {/* Tab Navigation */}
      <div className="col-12">
        <div className="card">
          <div className="flex flex-wrap gap-3 border-bottom-1 surface-border pb-3">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'content', label: 'Course Content' },
              { id: 'resources', label: 'Resources' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`p-button p-component p-button-text ${
                  activeTab === tab.id ? 'p-button-primary' : ''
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
          <div className="card">
            <h3 className="text-xl font-semibold mb-4">Course Overview</h3>
            {course.courseDescriptionQandA ? (
              <div>
                <div className="text-color-secondary whitespace-pre-line line-height-3">{course.courseDescriptionQandA}</div>
              </div>
            ) : (
              <p className="text-color-secondary">No additional overview information available.</p>
            )}
          </div>
        )}

        {activeTab === 'content' && (
          <div className="card">
            <div className="border-bottom-1 surface-border pb-4 mb-4">
              <h3 className="text-xl font-semibold mb-2">Course Content</h3>
              <p className="text-color-secondary m-0">
                {courseContent.length} lessons across {course.sectionCount} sections
              </p>
            </div>
            
            <div className="border-round">
              {courseContent.length > 0 ? (
                courseContent.map((content, index) => (
                  <div key={content._id.$oid} className="p-4 border-bottom-1 surface-border hover:surface-hover transition-colors transition-duration-150">
                    <div className="flex align-items-start justify-content-between">
                      <div className="flex-1">
                        <div className="flex align-items-center mb-2">
                          <span className="text-sm text-color-secondary bg-surface-ground border-round px-2 py-1 mr-3">
                            {index + 1}
                          </span>
                          <h4 className="font-medium text-900 m-0">{content.title}</h4>
                        </div>
                        <p className="text-sm text-color-secondary ml-6 mb-0">{content.section}</p>
                        {content.lessonDescription && (
                          <p className="text-sm text-color-secondary mt-2 ml-6 line-clamp-2 mb-0">
                            {content.lessonDescription}
                          </p>
                        )}
                      </div>
                      <div className="text-sm text-color-secondary whitespace-nowrap ml-4">
                        {formatFileSize(content.fileSizeBytes)}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center">
                  <p className="text-color-secondary m-0">No course content available.</p>
                </div>
              )}
            </div>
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
            
            <div>
              {sectionAssets.length > 0 ? (
                <div className="flex flex-column gap-4">
                  {sectionAssets.map((section) => (
                    <div key={section._id.$oid} className="border-round border-1 surface-border p-4 hover:surface-hover transition-colors">
                      <h4 className="font-semibold text-lg mb-3 text-900">{section.sectionFolder}</h4>
                      
                      {section.sectionDocs.length > 0 && (
                        <div className="mb-3">
                          <h5 className="font-medium text-700 mb-2">Documents</h5>
                          <div className="flex flex-column gap-1">
                            {section.sectionDocs.map((doc, idx) => (
                              <div key={idx} className="flex align-items-center text-sm text-color-secondary">
                                <i className="pi pi-file mr-2"></i>
                                {doc.title}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {section.sectionPDF.length > 0 && (
                        <div className="mb-3">
                          <h5 className="font-medium text-700 mb-2">PDFs</h5>
                          <div className="flex flex-column gap-1">
                            {section.sectionPDF.map((pdf, idx) => (
                              <div key={idx} className="flex align-items-center text-sm text-color-secondary">
                                <i className="pi pi-book mr-2"></i>
                                {pdf.title}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {section.sectionAssets.length > 0 && (
                        <div>
                          <h5 className="font-medium text-700 mb-2">Assets</h5>
                          <div className="flex flex-column gap-1">
                            {section.sectionAssets.map((asset, idx) => (
                              <div key={idx} className="flex align-items-center text-sm text-color-secondary">
                                <i className="pi pi-paperclip mr-2"></i>
                                {asset.filename}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-color-secondary m-0">No additional resources available for this course.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}