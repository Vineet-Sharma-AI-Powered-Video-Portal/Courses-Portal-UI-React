import { useEffect, useState } from 'react';
import { CourseContent as CourseContentType, Course } from '@/types/course';
import { courseService } from '@/services/courseService';

interface CourseSectionsProps {
  courseId: string;
}

export default function CourseSections({ courseId }: CourseSectionsProps) {
  const [courseContent, setCourseContent] = useState<CourseContentType[]>([]);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadCourseData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [contentData, courseData] = await Promise.all([
          courseService.getCourseContent(courseId),
          courseService.getCourseById(courseId)
        ]);
        setCourseContent(contentData);
        setCourse(courseData);
      } catch (err) {
        console.error('Error loading course sections:', err);
        setError('Failed to load course content.');
      } finally {
        setLoading(false);
      }
    };

    loadCourseData();
  }, [courseId]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex align-items-center justify-content-center min-h-10rem">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 border-round border-1 surface-border border-red-300 bg-red-50">
        <div className="text-red-800">{error}</div>
      </div>
    );
  }

  return (
    <div>
      <div className="border-bottom-1 surface-border pb-4 mb-4">
        <h3 className="text-xl font-semibold mb-2">Course Content</h3>
        <p className="text-color-secondary m-0">
          {courseContent.length} lessons across {course?.sectionCount || 0} sections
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
  );
}