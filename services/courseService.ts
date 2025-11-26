import { apiService } from './api';
import { Course, CourseResponse, CourseContent, CourseSectionAssets, SectionBookmark, ContinueWatching } from '@/types/course';

export interface ContinueWatchingWithCourse extends ContinueWatching {
  course?: any; // Course details will be populated
}

export class CourseService {
  async getCourses(skip: number = 0, limit: number = 10): Promise<CourseResponse> {
    try {
      const response = await apiService.get<any>(`/courses?skip=${skip}&limit=${limit}`);

      // Handle different possible response structures
      let courses: Course[] = [];

      if (Array.isArray(response)) {
        // If response is directly an array
        courses = response;
        console.log('Response is direct array, courses count:', courses.length);
      } else if (response.data && Array.isArray(response.data)) {
        // If response has data array
        courses = response.data;
        console.log('Response has data array, courses count:', courses.length);
      } else if (response.courses && Array.isArray(response.courses)) {
        // If response has courses array
        courses = response.courses;
        console.log('Response has courses array, courses count:', courses.length);
      } else {
        console.log('Unexpected response structure:', response);
      }

      return {
        courses: courses,
        total: response.total || courses.length,
        skip: response.skip || skip,
        limit: response.limit || limit,
      };
    } catch (error) {
      console.error('Error fetching courses:', error);
      return {
        courses: [],
        total: 0,
        skip,
        limit,
      };
    }
  }

  async searchCourses(query: string, skip: number = 0, limit: number = 10): Promise<CourseResponse> {
    try {
      console.log('Searching courses with query:', query);
      const response = await apiService.get<any>(`/courses/search/${encodeURIComponent(query)}?skip=${skip}&limit=${limit}`);
      console.log('Search API Response:', response);

      // Use the same logic as getCourses
      let courses: Course[] = [];

      if (Array.isArray(response)) {
        courses = response;
      } else if (response.data && Array.isArray(response.data)) {
        courses = response.data;
      } else if (response.courses && Array.isArray(response.courses)) {
        courses = response.courses;
      }

      return {
        courses: courses,
        total: response.total || courses.length,
        skip: response.skip || skip,
        limit: response.limit || limit,
      };
    } catch (error) {
      console.error('Error searching courses:', error);
      return {
        courses: [],
        total: 0,
        skip,
        limit,
      };
    }
  }

  async getCourseById(courseId: string): Promise<Course> {
    try {
      const response = await apiService.get<Course>(`/courses/${courseId}`);
      return response;
    } catch (error) {
      console.error('Error fetching course by ID:', error);
      throw error;
    }
  }

  async getCourseContent(courseId: string): Promise<CourseContent[]> {
    try {
      const response = await apiService.get<CourseContent[]>(`/courses/${courseId}`);
      return response;
    } catch (error) {
      console.error('Error fetching course content:', error);
      throw error;
    }
  }

  async getCourseSectionAssets(courseId: string): Promise<CourseSectionAssets[]> {
    try {
      const response = await apiService.get<CourseSectionAssets[]>(`/courses/${courseId}/section-assets`);
      return response;
    } catch (error) {
      console.error('Error fetching course section assets:', error);
      throw error;
    }
  }

  // BUG -- In case of incorrect course id its ignoring it. Fix to API
  async getSectionBookmarks(courseId: string, userId: string): Promise<SectionBookmark[]> {
    try {
      const response = await apiService.get<SectionBookmark[]>(`/bookmarks?course_id=${courseId}&user_id=${userId}`);
      return response;
    } catch (error) {
      console.error('Error fetching section bookmarks:', error);
      throw error;
    }
  }

  async createCourse(courseData: Partial<Course>): Promise<Course> {
    try {
      const response = await apiService.post<Course>('/courses', courseData);
      return response;
    } catch (error) {
      console.error('Error creating course:', error);
      throw error;
    }
  }

  async updateCourse(courseId: string, courseData: Partial<Course>): Promise<Course> {
    try {
      const response = await apiService.put<Course>(`/courses/${courseId}`, courseData);
      return response;
    } catch (error) {
      console.error('Error updating course:', error);
      throw error;
    }
  }

  async deleteCourse(courseId: string): Promise<void> {
    try {
      await apiService.delete<void>(`/courses/${courseId}`);
    } catch (error) {
      console.error('Error deleting course:', error);
      throw error;
    }
  }

  // Add to your existing courseService

  async getCourseBookmarks(courseId: string, userId: string): Promise<SectionBookmark[]> {
    console.log(`Request : ${courseId} - ${userId}`)
    try {
      const response = await apiService.get<SectionBookmark[]>(`/bookmarks?course_id=${courseId}&user_id=${userId}`);
      return response;
    } catch (error) {
      console.error('Error fetching course bookmarks:', error);
      throw error;
    }
  }

  async createBookmark(bookmarkData: Partial<SectionBookmark>): Promise<SectionBookmark> {
    try {
      const response = await apiService.post<SectionBookmark>('/bookmarks', bookmarkData);
      return response;
    } catch (error) {
      console.error('Error creating bookmark:', error);
      throw error;
    }
  }

  async updateBookmark(bookmarkId: string, bookmarkData: Partial<SectionBookmark>): Promise<SectionBookmark> {
    try {
      const response = await apiService.put<SectionBookmark>(`/bookmarks/${bookmarkId}`, bookmarkData);
      return response;
    } catch (error) {
      console.error('Error updating bookmark:', error);
      throw error;
    }
  }

  async deleteBookmark(bookmarkId: string): Promise<void> {
    try {
      await apiService.delete<void>(`/bookmarks/${bookmarkId}`);
    } catch (error) {
      console.error('Error deleting bookmark:', error);
      throw error;
    }
  }

  async toggleBookmarkActive(bookmarkId: string, isActive: boolean, userId: string): Promise<SectionBookmark> {
    try {
      const response = await apiService.put<SectionBookmark>(`/bookmarks/${bookmarkId}`, 
        { isActive, userId }
      );
      return response;
    } catch (error) {
      console.error('Error toggling bookmark:', error);
      throw error;
    }
  }

  //  Continue watching 

  // async getContinueWatchingByUserId(userId: string, limit: number = 20, include_completed: boolean = true) {
  //   //api/v1/continue-watching/user/691c7c20cd9a938e4f8b1592?limit=20
  //   try {
  //     const response = await apiService.get<ContinueWatchingWithCourse>(`/continue-watching/user/${userId}`);
  //     console.log(`Continue Watchine`);
  //     console.log(response);
  //     return response;
  //   } catch (error) {
  //     console.error('Error fetching Continue watching by user ID:', error);
  //     throw error;
  //   }
  // }

  // async getContinueWatchingWithCourses() {

  // }

// Update code
  async getContinueWatchingByUserId(userId: string, limit: number = 20, include_completed: boolean = true): Promise<ContinueWatchingWithCourse[]> {
    try {
      const response = await apiService.get<ContinueWatching[]>(`/continue-watching/user/${userId}?limit=${limit}&include_completed=${include_completed}`);
      console.log('Continue Watching raw response:', response);

      // Process each continue watching item to include course details
      const continueWatchingWithCourses = await Promise.all(
        response.map(async (item: ContinueWatching) => {
          try {
            const course = await this.getCourseById(item.courseId);
            return {
              ...item,
              course: course
            } as ContinueWatchingWithCourse;
          } catch (error) {
            console.error(`Error fetching course details for course_id ${item.courseId}:`, error);
            // Return the item without course details if there's an error
            return {
              ...item,
              course: undefined
            } as ContinueWatchingWithCourse;
          }
        })
      );

      //console.log('Continue Watching with courses:', continueWatchingWithCourses);
      return continueWatchingWithCourses;

    } catch (error) {
      console.error('Error fetching Continue watching by user ID:', error);
      throw error;
    }
  }

  // Alternative method if you want to handle single items
  async getContinueWatchingWithCourse(continueWatchingId: string): Promise<ContinueWatchingWithCourse> {
    try {
      const response = await apiService.get<ContinueWatching>(`/continue-watching/${continueWatchingId}`);
      
      // Fetch course details
      const course = await this.getCourseById(response.courseId);
      
      return {
        ...response,
        course: course
      };
    } catch (error) {
      console.error('Error fetching continue watching with course:', error);
      throw error;
    }
  }

  // Batch version for better performance with multiple items
  async getContinueWatchingWithCourses(userId: string, limit: number = 20): Promise<ContinueWatchingWithCourse[]> {
    try {
      const continueWatchingItems = await this.getContinueWatchingByUserId(userId, limit);
      
      // Get unique course IDs to avoid duplicate API calls
      const courseIds = [...new Set(continueWatchingItems.map(item => item.courseId))];
      
      // Fetch all courses in parallel
      const coursePromises = courseIds.map(courseId => this.getCourseById(courseId));
      const courses = await Promise.allSettled(coursePromises);
      
      // Create a map of course_id to course for easy lookup
      const courseMap = new Map();
      courses.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          courseMap.set(courseIds[index], result.value);
        } else {
          console.error(`Failed to fetch course ${courseIds[index]}:`, result.reason);
        }
      });
      
      // Merge continue watching items with their courses
      return continueWatchingItems.map(item => ({
        ...item,
        course: courseMap.get(item.courseId)
      }));
    } catch (error) {
      console.error('Error in getContinueWatchingWithCourses:', error);
      throw error;
    }
  }
// == End Updated code

  async updateContinueWatchingProgress(progressData: Partial<ContinueWatching>) {
    console.log(progressData);
   try {
      const response = await apiService.post<ContinueWatching>('/continue-watching', progressData);
      return response;
    } catch (error) {
      console.error('Error creating course:', error);
      throw error;
    }

  }

  // async createCourse(courseData: Partial<Course>): Promise<Course> {
  //   try {
  //     const response = await apiService.post<Course>('/courses', courseData);
  //     return response;
  //   } catch (error) {
  //     console.error('Error creating course:', error);
  //     throw error;
  //   }
  // }

  async deleteContinueWatching(continueWatchingId: string) {

  }
}



export const courseService = new CourseService();