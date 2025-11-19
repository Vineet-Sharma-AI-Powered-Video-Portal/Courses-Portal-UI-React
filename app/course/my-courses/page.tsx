'use client';

import { useEffect, useState } from 'react';
import CourseCard from '@/component/CourseCard';
import { continueWatchingService  } from '@/services/continueWatchingService';
import { courseService, ContinueWatchingWithCourse } from '@/services/courseService';

export default function MyCoursesPage() {
  const [continueWatchingCourses, setContinueWatchingCourses] = useState<ContinueWatchingWithCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadContinueWatchingCourses = async () => {
        let userID = '691c7c20cd9a938e4f8b1592';
        try {
        setLoading(true);
        setError(null);
        //const courses = await continueWatchingService.getContinueWatchingWithCourses();
        const courses = await courseService.getContinueWatchingByUserId(userID);
        setContinueWatchingCourses(courses);
      } catch (err) {
        console.error('Error loading continue watching courses:', err);
        setError('Failed to load your courses. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    loadContinueWatchingCourses();
  }, []);

  const handleRemoveFromList = async (continueWatchingId: string) => {
    try {
      await continueWatchingService.deleteContinueWatching(continueWatchingId);
      setContinueWatchingCourses(prev => 
        prev.filter(item => item._id !== continueWatchingId)
      );
    } catch (err) {
      console.error('Error removing from continue watching:', err);
      setError('Failed to remove course from list.');
    }
  };

  const formatProgressTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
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
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">My Courses</h1>
        <p className="text-gray-600">
          Continue learning from where you left off
        </p>
      </div>

      {/* Continue Watching Section */}
      <section className="mb-12">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">Continue Watching</h2>
          <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
            {continueWatchingCourses.length} courses
          </span>
        </div>

        {continueWatchingCourses.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
            <div className="text-gray-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No courses in progress</h3>
            <p className="text-gray-500 mb-4">Start watching courses to see them here.</p>
            <a
              href="/"
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Browse Courses
            </a>
          </div>
        ) : (
        //   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <div className="course-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          
            {continueWatchingCourses.map((item) => (
              <div key={item._id} className="relative group">
                {/* Progress overlay */}
                <div className="absolute top-0 left-0 right-0 bg-gray-200 rounded-t-lg h-1 z-10">
                  <div 
                    className="bg-blue-600 h-1 rounded-t-lg transition-all duration-300"
                    style={{ width: `${item.progressPercentage}%` }}
                  ></div>
                </div>

                {/* Remove button */}
                <button
                  onClick={() => handleRemoveFromList(item._id)}
                  className="absolute top-2 right-2 z-20 bg-black bg-opacity-50 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Remove from list"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>

                {/* Course card */}
                <div className="transform transition-transform group-hover:scale-105">
                  <CourseCard course={item.course} />
                </div>

                {/* Progress info */}
                <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex justify-between items-center text-sm text-gray-600 mb-1">
                    <span>Progress: {item.progressPercentage}%</span>
                    <span>
                      {formatProgressTime(item.currentTime)} / {formatProgressTime(item.duration)}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500">
                    Last watched: {new Date(item.lastWatchedAt).toLocaleDateString()}
                  </div>
                  {item.completed && (
                    <div className="mt-2 inline-flex items-center px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                      <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Completed
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Stats Section */}
      {continueWatchingCourses.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Learning Statistics</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {continueWatchingCourses.length}
              </div>
              <div className="text-sm text-gray-600">Courses in Progress</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {continueWatchingCourses.filter(item => item.completed).length}
              </div>
              <div className="text-sm text-gray-600">Completed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {Math.round(
                  continueWatchingCourses.reduce((acc, item) => acc + item.progressPercentage, 0) / 
                  continueWatchingCourses.length
                )}%
              </div>
              <div className="text-sm text-gray-600">Average Progress</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {continueWatchingCourses
                  .sort((a, b) => new Date(b.lastWatchedAt).getTime() - new Date(a.lastWatchedAt).getTime())[0]
                  ?.title.split(' ').slice(0, 3).join(' ') || 'None'}
              </div>
              <div className="text-sm text-gray-600">Recently Watched</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}