import { fetchWithAuth } from '@/utils/fetchWithAuth';

export interface ContinueWatchingItem {
  _id: string;
  userId: string;
  courseId: string;
  sectionId: string;
  contentId: string;
  title: string;
  description: string;
  thumbnail: string;
  currentTime: number;
  duration: number;
  progressPercentage: number;
  lastWatchedAt: string;
  completed: boolean;
  isActive: boolean;
  deviceInfo: {
    platform: string;
    browser: string;
    deviceType: string;
    userAgent: string;
    ipAddress: string;
    isMobile: boolean;
    isTablet: boolean;
    isDesktop: boolean;
  };
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

export interface ContinueWatchingWithCourse extends ContinueWatchingItem {
  course?: any; // Course details will be populated
}
const baseURL: string = process.env.NEXT_PUBLIC_API_URL || 'http://192.168.1.8:8000/api/v1';

export const continueWatchingService = {
  // Get all continue watching items for current user
  const baseURL: string = process.env.NEXT_PUBLIC_API_URL || 'http://192.168.1.8:8000/api/v1';

  async getContinueWatching(): Promise<ContinueWatchingWithCourse[]> {
      //`${this.baseURL}/course-contents?skip=${skip}&limit=${limit}&preset=${preset}`
    const response = await fetchWithAuth(`${this.baseURL}/continue-watching`);
    console.log('Here');
    if (!response.ok) {
      throw new Error('Failed to fetch continue watching items');
    }
    return response.json();
  },

  // Get continue watching items with course details
  async getContinueWatchingWithCourses(): Promise<ContinueWatchingWithCourse[]> {
    const response = await fetchWithAuth('/api/continue-watching/with-courses');
    if (!response.ok) {
      throw new Error('Failed to fetch continue watching courses');
    }
    return response.json();
  },

  // Update progress for a continue watching item
  async updateProgress(
    continueWatchingId: string,
    currentTime: number,
    progressPercentage: number
  ): Promise<ContinueWatchingItem> {
    const response = await fetchWithAuth(`/api/continue-watching/${continueWatchingId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currentTime,
        progressPercentage,
        lastWatchedAt: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to update progress');
    }
    return response.json();
  },

  // Delete a continue watching item
  async deleteContinueWatching(continueWatchingId: string): Promise<void> {
    const response = await fetchWithAuth(`/api/continue-watching/${continueWatchingId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('Failed to delete continue watching item');
    }
  },
};