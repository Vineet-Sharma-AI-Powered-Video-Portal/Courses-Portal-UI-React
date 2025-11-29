'use client';

import { useState, useEffect, useCallback } from 'react';
import { Course, ViewType } from '@/types/course';
import { courseService } from '@/services/courseService';
import CourseList from '@/component/CourseList';

export default function MainPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewType, setViewType] = useState<ViewType>('grid');
  const [skip, setSkip] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [initialLoad, setInitialLoad] = useState(true);
  const [totalCourses, setTotalCourses] = useState(0);
  const [displayedCount, setDisplayedCount] = useState(0);

  // Remove duplicate courses based on _id
  const removeDuplicateCourses = (coursesList: Course[]): Course[] => {
    const seen = new Set();
    return coursesList.filter(course => {
      const key = course._id?.$oid || course._id;
      if (!key || seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  };

  // Generate unique key for each course
  const getCourseKey = (course: Course): string => {
    if (course._id?.$oid) {
      return course._id.$oid;
    }
    if (typeof course._id === 'string') {
      return course._id;
    }
    // Fallback: use title and timestamp for uniqueness
    return `${course.title}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  const loadCourses = useCallback(async (isSearch: boolean = false, reset: boolean = false) => {
    if (loading) return;
    
    setLoading(true);
    try {
      const currentSkip = reset ? 0 : skip;
      let response;
      
      if (isSearch && searchQuery.trim()) {
        response = await courseService.searchCourses(searchQuery, currentSkip, 10);
      } else {
        response = await courseService.getCourses(currentSkip, 10);
      }

      const coursesArray = response.courses || [];
      const newTotal = response.total || coursesArray.length;
      
      // Remove duplicates from the new courses
      const uniqueNewCourses = removeDuplicateCourses(coursesArray);
      
      if (reset) {
        setCourses(uniqueNewCourses);
        setTotalCourses(newTotal);
        setDisplayedCount(uniqueNewCourses.length);
      } else {
        // Remove duplicates when combining with existing courses
        const combinedCourses = [...courses, ...uniqueNewCourses];
        const uniqueCombinedCourses = removeDuplicateCourses(combinedCourses);
        setCourses(uniqueCombinedCourses);
        setDisplayedCount(uniqueCombinedCourses.length);
      }

      setSkip(currentSkip + uniqueNewCourses.length);
      setHasMore(uniqueNewCourses.length === 10);
    } catch (error) {
      console.error('Error loading courses:', error);
    } finally {
      setLoading(false);
      if (initialLoad) setInitialLoad(false);
    }
  }, [loading, skip, searchQuery, initialLoad, courses]);

  // Initial load
  useEffect(() => {
    loadCourses(false, true);
  }, []);

  // Handle scroll for lazy loading
  const handleScroll = useCallback(() => {
    if (window.innerHeight + document.documentElement.scrollTop < document.documentElement.offsetHeight - 100) {
      return;
    }
    if (loading || !hasMore) {
      return;
    }
    loadCourses(!!searchQuery.trim());
  }, [loading, hasMore, loadCourses, searchQuery]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  const handleSearch = useCallback(() => {
    setSkip(0);
    setHasMore(true);
    loadCourses(true, true);
  }, [loadCourses]);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Update displayed count when courses change (for search/reset)
  useEffect(() => {
    setDisplayedCount(courses.length);
  }, [courses.length]);

  return (
    <div className="main-page p-6">
      {/* Course Count Header */}
      <div className="course-count-header mb-6">
        <div className="bg-white rounded-lg shadow-sm p-4 border">
          <h1 className="text-2xl font-bold text-gray-800">Courses</h1>
          <p className="text-gray-600 mt-1">
            {loading ? (
              'Loading...'
            ) : searchQuery ? (
              `Showing ${displayedCount} of ${totalCourses} courses matching "${searchQuery}"`
            ) : (
              `Showing ${displayedCount} of ${totalCourses} courses`
            )}
          </p>
        </div>
      </div>

      {/* Top Bar */}
      <div className="top-bar mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4 w-full sm:w-auto">
            {/* View Type Toggle */}
            <div className="view-toggle flex border rounded-lg overflow-hidden">
              <button
                className={`px-4 py-2 transition-colors ${
                  viewType === 'grid' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
                onClick={() => setViewType('grid')}
              >
                Grid
              </button>
              <button
                className={`px-4 py-2 transition-colors ${
                  viewType === 'table' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
                onClick={() => setViewType('table')}
              >
                Table
              </button>
            </div>

            {/* Search Bar */}
            <div className="search-bar flex-1 sm:flex-initial">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search courses..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={handleSearch}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Search
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Course List */}
      <div className="course-content">
        {initialLoad ? (
          <div className="flex justify-center items-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <>
            <CourseList 
              courses={courses} 
              viewType={viewType} 
              loading={loading && courses.length === 0}
            />
            
            {loading && courses.length > 0 && (
              <div className="flex justify-center items-center py-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2 text-gray-600">Loading more courses...</span>
              </div>
            )}
            
            {!hasMore && courses.length > 0 && (
              <div className="text-center py-4 text-gray-500">
                No more courses to load
              </div>
            )}
            
            {courses.length === 0 && !loading && (
              <div className="text-center py-8 text-gray-500">
                No courses found
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}