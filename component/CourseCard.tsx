import { Course } from '@/types/course';
import Link from 'next/link';
import { 
  htmlToPlainBulletText, 
  getTextPreview 
} from '@/utils/htmlHelper';

interface CourseCardProps {
  course: Course;
  uniqueKey?: string; // Changed from 'key' to 'uniqueKey'
}

export default function CourseCard({ course, uniqueKey }: CourseCardProps) {
  const courseImgBaseURL = process.env.NEXT_PUBLIC_CONTENT_URL || `http://192.168.1.8:4000/api/video`;
  
  // Generate unique key for the course card
  const getCourseKey = (): string => {
    if (course._id?.$oid) {
      return course._id.$oid;
    }
    if (typeof course._id === 'string') {
      return course._id;
    }
    // Use the passed uniqueKey prop if available, otherwise generate one
    return uniqueKey || `${course.title}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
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

  // Get description preview (5 lines like Course page)
  const getDescriptionPreview = () => {
    if (!course.courseDescription) return 'No description available';
    
    const plainText = htmlToPlainBulletText(course.courseDescription);
    return getTextPreview(plainText, 5);
  };

  // Fixed-size image placeholder component
  const ImagePlaceholder = ({ size = "large" }: { size?: "small" | "large" }) => (
    <div className="w-full h-48 bg-white rounded-lg border border-gray-200 flex items-center justify-center overflow-hidden image-container">
      <img 
        src={`No_Image_${Math.floor(Math.random() * 10) + 1}.png`}
        alt={course.title}
        className="image-scale-height"
      />
    </div>
  );

  return (
    <div className="course-card p-4 border rounded-lg shadow-sm hover:shadow-md transition-shadow bg-white flex flex-col h-full">
      {/* Course Image at Top - Fixed Height with White Background */}
      <div className="course-image mb-3 flex-shrink-0">
        {course.courseImg || course.courseThumb ? (
          <div className="w-full h-48 bg-white rounded-lg border border-gray-200 flex items-center justify-center overflow-hidden image-container">
                  <Link href={`/course/${course._id}`} className="flex-shrink-0">

            <img 
              src={`${courseImgBaseURL}/${course.folderName}/${course.courseImg}`}
              alt={course.title}
              className="image-scale-height"
            /> </Link>
          </div>
        ) : (
          <ImagePlaceholder size="large" />
        )}
      </div>

      {/* Course Title */}
      <Link href={`/course/${course._id}`} className="flex-shrink-0">
        <h3 className="course-title text-lg font-semibold mb-2 line-clamp-2 text-blue-600 hover:text-blue-800 cursor-pointer transition-colors">
          {course.title}
        </h3>
      </Link>

      {/* Course Description - 5 lines like Course page */}
      <div className="course-description mb-3 flex-1 min-h-[7.5rem]">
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
          {getDescriptionPreview()}
        </div>
      </div>

      {/* Course Metadata with proper spacing */}
      <div className="course-meta text-sm text-gray-600 space-y-2 mb-4 flex-shrink-0">
        <div className="size flex justify-between items-center">
          <span className="font-bold">Size:</span>
          <span className="text-right">{formatFileSize(course.sizeBytes)}</span>
        </div>
        <div className="sections flex justify-between items-center">
          <span className="font-bold">Sections:</span>
          <span>{course.sectionCount || 0}</span>
        </div>
        <div className="videos flex justify-between items-center">
          <span className="font-bold">Videos:</span>
          <span>{course.totalVideos || 0}</span>
        </div>
      </div>

      {/* View Link */}
      <div className="course-actions flex-shrink-0">
        <Link 
          href={`/course/${course._id}`}
          className="w-full px-4 py-2 bg-blue-600 text-white text-center rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors block font-medium"
        >
          View Course
        </Link>
      </div>
    </div>
  );
}