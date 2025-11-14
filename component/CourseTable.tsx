'use client';

import { useState, useEffect, useCallback } from 'react';
import { Course, ViewType } from '@/types/course';
import { courseService } from '@/services/courseService';
import CourseCard from '@/component/CourseCard';
import CourseTable from '@/component/CourseTable';

export default function CourseListPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [skip, setSkip] = useState(0);
  const [viewType, setViewType] = useState<ViewType>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCourses = useCallback(async (reset: boolean = false) => {
    if (loading) return;

    setLoading(true);
    setError(null);
    const currentSkip = reset ? 0 : skip;

    try {
      let response;
      if (isSearching && searchQuery) {
        response = await courseService.searchCourses(searchQuery, currentSkip, 10);
      } else {
        response = await courseService.getCourses(currentSkip, 10);
      }

      // Ensure courses is always an array
      const newCourses = Array.isArray(response.courses) ? response.courses : [];
      
      if (reset) {
        setCourses(newCourses);
      } else {
        setCourses(prev => [...prev, ...newCourses]);
      }

      setSkip(currentSkip + newCourses.length);
      setHasMore(newCourses.length === 10);
    } catch (error) {
      console.error('Error loading courses:', error);
      setError(error instanceof Error ? error.message : 'Failed to load courses');
      
      // Reset to empty array on error
      if (reset) {
        setCourses([]);
      }
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  }, [loading, skip, isSearching, searchQuery]);

  // Initial load
  useEffect(() => {
    loadCourses(true);
  }, []);

  const handleSearch = () => {
    if (searchQuery.trim()) {
      setIsSearching(true);
      setSkip(0);
      loadCourses(true);
    } else {
      // If search query is empty, reset to normal course list
      setIsSearching(false);
      setSkip(0);
      loadCourses(true);
    }
  };

  const handleScroll = useCallback(() => {
    if (window.innerHeight + document.documentElement.scrollTop 
        !== document.documentElement.offsetHeight || loading || !hasMore) {
      return;
    }
    loadCourses();
  }, [loading, hasMore, loadCourses]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  const handleViewTypeChange = (type: ViewType) => {
    setViewType(type);
  };

  const retryLoad = () => {
    loadCourses(true);
  };

  if (initialLoading) {
    return (
      <div className="course-list-page">
        <div className="loading-container">
          <div className="loading-spinner">Loading courses...</div>
        </div>
      </div>
    );
  }

  if (error && courses.length === 0) {
    return (
      <div className="course-list-page">
        <div className="error-container">
          <div className="error-message">Error: {error}</div>
          <button onClick={retryLoad} className="retry-button">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="course-list-page">
      {/* Top Bar */}
      <div className="top-bar">
        <div className="search-section">
          <input
            type="text"
            placeholder="Search courses..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            className="search-input"
          />
          <button onClick={handleSearch} className="search-button">
            Search
          </button>
        </div>

        <div className="view-controls">
          <button
            onClick={() => handleViewTypeChange('grid')}
            className={`view-button ${viewType === 'grid' ? 'active' : ''}`}
          >
            Grid
          </button>
          <button
            onClick={() => handleViewTypeChange('table')}
            className={`view-button ${viewType === 'table' ? 'active' : ''}`}
          >
            Table
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="error-banner">
          <span>Error: {error}</span>
          <button onClick={retryLoad} className="retry-button-small">
            Retry
          </button>
        </div>
      )}

      {/* Results */}
      <div className="results-container">
        {viewType === 'grid' ? (
          <div className="grid-view">
            {courses && courses.length > 0 ? (
              courses.map((course) => (
                <CourseCard key={course._id} course={course} />
              ))
            ) : (
              <div className="no-courses">No courses found</div>
            )}
          </div>
        ) : (
          <CourseTable courses={courses || []} />
        )}

        {loading && <div className="loading">Loading more courses...</div>}
        {!hasMore && courses.length > 0 && (
          <div className="no-more">No more courses to load</div>
        )}
      </div>
    </div>
  );
}