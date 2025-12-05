'use client';

import { useState, useMemo } from 'react';
import { Course, ViewType } from '@/types/course';
import CourseCard from './CourseCard';
import Link from 'next/link';
import { 
  htmlToPlainBulletText, 
  getTextPreview 
} from '@/utils/htmlHelper';

interface CourseListProps {
  courses: Course[];
  viewType: ViewType;
  loading?: boolean;
}

type SortField = 'title' | 'size' | 'sections' | 'videos';
type SortDirection = 'asc' | 'desc';

export default function CourseList({ courses, viewType, loading = false }: CourseListProps) {
  const [sortField, setSortField] = useState<SortField>('title');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const courseImgBaseURL = process.env.NEXT_PUBLIC_CONTENT_URL || `http://192.168.1.8:4000/api/video`;
  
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

  const formatFileSize = (sizeBytes: any): string => {
    try {
      let size: number;

      // Handle the MongoDB NumberLong format: { $numberLong: "23831815667" }
      if (sizeBytes && typeof sizeBytes === 'object' && sizeBytes.$numberLong) {
        size = parseInt(sizeBytes.$numberLong);
      }
      // Handle direct number
      else if (typeof sizeBytes === 'number') {
        size = sizeBytes;
      }
      // Handle string number
      else if (typeof sizeBytes === 'string') {
        size = parseInt(sizeBytes);
      }
      // Handle nested object
      else if (sizeBytes && typeof sizeBytes === 'object') {
        // Try to find any numeric value in the object
        const values = Object.values(sizeBytes);
        const numericValue = values.find(val => !isNaN(Number(val)));
        size = numericValue ? Number(numericValue) : 0;
      }
      else {
        size = 0;
      }

      if (isNaN(size) || size === 0) return '0 Bytes';

      const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(size) / Math.log(1024));
      return Math.round(size / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
    } catch (error) {
      console.error('Error formatting file size:', error, sizeBytes);
      return '0 Bytes';
    }
  };

  // Get numeric size for sorting
  const getNumericSize = (sizeBytes: any): number => {
    try {
      if (sizeBytes && typeof sizeBytes === 'object' && sizeBytes.$numberLong) {
        return parseInt(sizeBytes.$numberLong);
      } else if (typeof sizeBytes === 'number') {
        return sizeBytes;
      } else if (typeof sizeBytes === 'string') {
        return parseInt(sizeBytes);
      }
      return 0;
    } catch {
      return 0;
    }
  };

  // Get description preview (5 lines like Course page)
  const getDescriptionPreview = (description: string, maxLines: number = 3) => {
    if (!description) return 'No description available';
    
    const plainText = htmlToPlainBulletText(description);
    return getTextPreview(plainText, maxLines);
  };

  // Sort courses
  const sortedCourses = useMemo(() => {
    if (!courses) return [];

    return [...courses].sort((a, b) => {
      let aValue: any, bValue: any;

      switch (sortField) {
        case 'title':
          aValue = a.title || '';
          bValue = b.title || '';
          break;
        case 'size':
          aValue = getNumericSize(a.sizeBytes);
          bValue = getNumericSize(b.sizeBytes);
          break;
        case 'sections':
          aValue = a.sectionCount || 0;
          bValue = b.sectionCount || 0;
          break;
        case 'videos':
          aValue = a.totalVideos || 0;
          bValue = b.totalVideos || 0;
          break;
        default:
          return 0;
      }

      // String comparison
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      // Number comparison
      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
    });
  }, [courses, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      // Toggle direction if same field
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // New field, default to ascending
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return <span className="text-gray-400">↕</span>;
    }
    return sortDirection === 'asc' ? <span>↑</span> : <span>↓</span>;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const safeCourses = sortedCourses || [];

  if (viewType === 'table') {
    return (
      <div className="course-table overflow-x-auto bg-white rounded-lg shadow">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {/* Merged Course & Description Column */}
              <th 
                className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-8/12 cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('title')}
              >
                <div className="flex items-center gap-2">
                  Course & Description
                  <SortIcon field="title" />
                </div>
              </th>
              
              {/* Size Column - Sortable */}
              <th 
                className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-2/12 cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('size')}
              >
                <div className="flex items-center gap-2">
                  Size
                  <SortIcon field="size" />
                </div>
              </th>
              
              {/* Sections Column - Sortable */}
              <th 
                className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-1/12 cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('sections')}
              >
                <div className="flex items-center gap-2">
                  Sections
                  <SortIcon field="sections" />
                </div>
              </th>
              
              {/* Videos Column - Sortable */}
              <th 
                className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-1/12 cursor-pointer hover:bg-gray-100"
                onClick={() => handleSort('videos')}
              >
                <div className="flex items-center gap-2">
                  Videos
                  <SortIcon field="videos" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {safeCourses.map((course) => (
              <tr key={getCourseKey(course)} className="hover:bg-gray-50">
                {/* Merged Course & Description Cell */}
                <td className="px-6 py-4 w-8/12">
                  <div className="flex items-start" style={{ gap: '20px' }}>
                    {/* Course Image - Fixed 128px width */}
                    <div style={{ width: '128px', flexShrink: 0 }}>
                      {course.courseImg || course.courseThumb ? (
                        <div style={{ 
                          width: '128px', 
                          height: '80px', 
                          backgroundColor: 'white', 
                          borderRadius: '8px', 
                          border: '1px solid #e5e7eb',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden'
                        }}>
                          <img
                            style={{ 
                              maxHeight: '100%', 
                              maxWidth: '100%', 
                              objectFit: 'contain' 
                            }}
                            src={`${courseImgBaseURL}/${course.folderName}/${course.courseImg  || course.courseThumb}`}
                            alt={course.title}
                          />
                        </div>
                      ) : (
                        <div style={{ 
                          width: '128px', 
                          height: '80px', 
                          backgroundColor: '#f3f4f6', 
                          borderRadius: '8px', 
                          border: '1px solid #e5e7eb',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden'
                        }}>
                          <img
                            style={{ 
                              maxHeight: '100%', 
                              maxWidth: '100%', 
                              objectFit: 'contain' 
                            }}
                            src={`../No_Image_${Math.floor(Math.random() * 10) + 1}.png`}
                            alt={'No Image found'}
                          />
                        </div>
                      )}
                    </div>
                    
                    {/* Course Title & Description */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link href={`/course/${course._id?.$oid || course._id}`}>
                        <div className="text-lg font-semibold text-blue-600 hover:text-blue-800 cursor-pointer transition-colors mb-2 line-clamp-2">
                          {course.title}
                        </div>
                      </Link>
                      <div 
                        className="text-sm text-gray-600 line-height-3"
                        style={{ 
                          whiteSpace: 'pre-line',
                          maxHeight: '7.5rem',
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 5,
                          WebkitBoxOrient: 'vertical'
                        }}
                      >
                        {getDescriptionPreview(course.courseDescription || '', 5)}
                      </div>
                    </div>
                  </div>
                </td>
                
                {/* Size */}
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 w-2/12">
                  {formatFileSize(course.sizeBytes)}
                </td>
                
                {/* Sections */}
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 w-1/12">
                  {course.sectionCount || 0}
                </td>
                
                {/* Videos */}
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 w-1/12">
                  {course.totalVideos || 0}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="course-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {safeCourses.map((course) => (
        <CourseCard 
          key={getCourseKey(course)} 
          course={course} 
          uniqueKey={getCourseKey(course)} // Pass as a different prop
        />
      ))}
    </div>
  );
}