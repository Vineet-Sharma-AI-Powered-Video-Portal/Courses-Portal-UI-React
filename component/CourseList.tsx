import { Course, ViewType } from '@/types/course';
import CourseCard from './CourseCard';
import Link from 'next/link';

interface CourseListProps {
  courses: Course[];
  viewType: ViewType;
  loading?: boolean;
}

export default function CourseList({ courses, viewType, loading = false }: CourseListProps) {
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

  // Fixed-size image placeholder component
  const ImagePlaceholder = () => (
    <div className="h-10 w-10 bg-gray-100 rounded flex items-center justify-center flex-shrink-0 border border-gray-200">
      <span className="text-xs text-gray-400 font-medium">No Img</span>
    </div>
  );

  // Get first three lines of description
  const getShortDescription = (description: string) => {
    if (description && description.trim()) {
      const lines = description.split('\n').filter(line => line.trim());
      return lines.slice(0, 10).join(' ') || 'No description';
    }
    return 'No description';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const safeCourses = courses || [];

  if (viewType === 'table') {
    return (
      <div className="course-table overflow-x-auto bg-white rounded-lg shadow">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-3/12">
                Course
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-4/12">
                Description
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-1/12">
                Size
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-1/12">
                Sections
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-1/12">
                Videos
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider w-1/12">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {safeCourses.map((course) => (
              <tr key={course._id?.$oid || course.title} className="hover:bg-gray-50">
                <td className="px-6 py-4 w-3/12">
                  <div className="flex items-center">
                    {course.courseThumb ? (
                      <div className="flex-shrink-0 h-10 w-10 mr-3 bg-white rounded border border-gray-200 flex items-center justify-center overflow-hidden image-container">
                        <img
                          className="image-scale-height"
                          src={course.courseThumb}
                          alt={course.title}
                        />
                      </div>
                    ) : (
                      <div className="flex-shrink-0 mr-3">
                        <ImagePlaceholder />
                      </div>
                    )}
                    <Link href={`/course/${course._id.$oid}`}>
                      <div className="text-sm font-semibold text-blue-600 hover:text-blue-800 line-clamp-2 max-w-xs cursor-pointer transition-colors">
                        {course.title}
                      </div>
                    </Link>
                  </div>
                </td>
                <td className="px-6 py-4 w-4/12">
                  <div className="text-sm text-gray-600 line-clamp-3 h-20">
                    {getShortDescription(course.courseDescription || '')}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 w-1/12">
                  {formatFileSize(course.sizeBytes)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 w-1/12">
                  {course.sectionCount || 0}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 w-1/12">
                  {course.totalVideos || 0}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium w-1/12">
                  <Link 
                    href={`/course/${course._id.$oid}`}
                    className="text-blue-600 hover:text-blue-900 font-bold"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="course-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {safeCourses.map((course) => (
        <CourseCard key={course._id?.$oid || course.title} course={course} />
      ))}
    </div>
  );
}