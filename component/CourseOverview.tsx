import { useEffect, useState } from 'react';
import { Course } from '@/types/course';
import { courseService } from '@/services/courseService';

interface CourseOverviewProps {
  courseId: string;
}

export default function CourseOverview({ courseId }: CourseOverviewProps) {
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadCourseData = async () => {
      try {
        setLoading(true);
        setError(null);
        const courseData = await courseService.getCourseById(courseId);
        setCourse(courseData);
      } catch (err) {
        console.error('Error loading course overview:', err);
        setError('Failed to load course overview.');
      } finally {
        setLoading(false);
      }
    };

    loadCourseData();
  }, [courseId]);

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
      <h3 className="text-xl font-semibold mb-4">Course Overview</h3>
      {course?.courseDescriptionQandA ? (
        <div>
          <div className="text-color-secondary whitespace-pre-line line-height-3">{course.courseDescriptionQandA}</div>
        </div>
      ) : (
        <p className="text-color-secondary">No additional overview information available.</p>
      )}
    </div>
  );
}