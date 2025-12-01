import { fetchWithAuth } from '@/utils/fetchWithAuth';
import { CourseContent } from '@/types/course';

class CourseContentService {
  private baseURL: string = process.env.NEXT_PUBLIC_API_URL || 'http://192.168.1.8:8000/api/v1';

  // Get all course contents
  async getCourseContents(skip: number = 0, limit: number = 100, preset: string = 'full'): Promise<CourseContent[]> {
    try {
      const response = await fetchWithAuth(
        `${this.baseURL}/course-contents?skip=${skip}&limit=${limit}&preset=${preset}`
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch course contents: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching course contents:', error);
      throw error;
    }
  }

  // Get course content by ID
  async getCourseContentById(contentId: string): Promise<CourseContent> {
    try {
      const response = await fetchWithAuth(`${this.baseURL}/course-contents/${contentId}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch course content: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching course content:', error);
      throw error;
    }
  }

  // Get contents by course ID
  async getCourseContentsByCourseId(courseId: string): Promise<CourseContent[]> {
    try {
      const response = await fetchWithAuth(`${this.baseURL}/courses/${courseId}/contents`);

      if (!response.ok) {
        throw new Error(`Failed to fetch course contents: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching course contents by course:', error);
      throw error;
    }
  }

  // Create new course content
  async createCourseContent(contentData: Partial<CourseContent>): Promise<CourseContent> {
    try {
      const response = await fetchWithAuth(`${this.baseURL}/course-contents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(contentData),
      });

      if (!response.ok) {
        throw new Error(`Failed to create course content: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating course content:', error);
      throw error;
    }
  }

  // Update course content
  async updateCourseContent(contentId: string, contentData: Partial<CourseContent>): Promise<CourseContent> {
    try {
      const response = await fetchWithAuth(`${this.baseURL}/course-contents/${contentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(contentData),
      });

      if (!response.ok) {
        throw new Error(`Failed to update course content: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating course content:', error);
      throw error;
    }
  }

  // Delete course content
  async deleteCourseContent(contentId: string): Promise<void> {
    try {
      const response = await fetchWithAuth(`${this.baseURL}/course-contents/${contentId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error(`Failed to delete course content: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting course content:', error);
      throw error;
    }
  }

  // Search in multiple fields
  async searchCourseContents(query: string, searchFields: string = 'title,section,lessonDescription,lessonTranscript'): Promise<CourseContent[]> {
    try {
      const response = await fetchWithAuth(
        `${this.baseURL}/course-contents/search/multi-field?query=${encodeURIComponent(query)}&search_fields=${searchFields}`
      );

      if (!response.ok) {
        throw new Error(`Failed to search course contents: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error searching course contents:', error);
      throw error;
    }
  }

  // Search in transcript
  async searchInTranscript(keywords: string, courseId?: string): Promise<CourseContent[]> {
    try {
      let url = `${this.baseURL}/course-contents/search/transcript?keywords=${encodeURIComponent(keywords)}`;
      if (courseId) {
        url += `&course_id=${courseId}`;
      }

      const response = await fetchWithAuth(url);

      if (!response.ok) {
        throw new Error(`Failed to search in transcript: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error searching in transcript:', error);
      throw error;
    }
  }

  // Add this method to the existing CourseContentService class

  // Search within a specific course
  async searchCourseContentsInCourse(courseId: string, query: string): Promise<CourseContent[]> {
    try {
      // First, get all contents for the course
      const courseContents = await this.getCourseContentsByCourseId(courseId);

      if (!query.trim()) {
        return courseContents;
      }

      const searchTerm = query.toLowerCase();

      // Filter contents based on search query
      return courseContents.filter(content => {
        return (
          (content.title && content.title.toLowerCase().includes(searchTerm)) ||
          (content.section && content.section.toLowerCase().includes(searchTerm)) ||
          (content.videoFilename && content.videoFilename.toLowerCase().includes(searchTerm)) ||
          (content.lessonDescription && content.lessonDescription.toLowerCase().includes(searchTerm)) ||
          (content.lessonTranscript && content.lessonTranscript.toLowerCase().includes(searchTerm))
        );
      });
    } catch (error) {
      console.error('Error searching course contents:', error);
      throw error;
    }
  }
}

export const courseContentService = new CourseContentService();