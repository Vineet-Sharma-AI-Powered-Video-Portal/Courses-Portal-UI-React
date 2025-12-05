// utils/CourseEventManager.ts
import { bookmarkEventBus } from './BookmarkEventBus';

class CourseEventManager {
  private static instance: CourseEventManager;

  static getInstance() {
    if (!CourseEventManager.instance) {
      CourseEventManager.instance = new CourseEventManager();
    }
    return CourseEventManager.instance;
  }

  // Emit video playing state change
  emitVideoPlaying(courseId: string, videoId: string, videoTitle: string, sectionTitle: string) {
    bookmarkEventBus.emit('video-playing', {
      courseId,
      videoId,
      videoTitle,
      sectionTitle,
      timestamp: new Date().toISOString()
    });
  }

  // Emit course title change
  emitCourseTitleChange(courseId: string, courseTitle: string) {
    bookmarkEventBus.emit('course-title-change', {
      courseId,
      courseTitle,
      timestamp: new Date().toISOString()
    });
  }

  // Emit bookmark created
  emitBookmarkCreated(courseId: string, bookmarkId: string, bookmarkData: any) {
    bookmarkEventBus.emit('bookmark-created', {
      courseId,
      bookmarkId,
      bookmarkData,
      timestamp: new Date().toISOString()
    });
  }

  // Subscribe to video playing events
  onVideoPlaying(callback: (data: any) => void) {
    return bookmarkEventBus.subscribe('video-playing', (event, data) => {
      callback(data);
    });
  }

  // Subscribe to course title changes
  onCourseTitleChange(callback: (data: any) => void) {
    return bookmarkEventBus.subscribe('course-title-change', (event, data) => {
      callback(data);
    });
  }

  // Subscribe to bookmark created events
  onBookmarkCreated(callback: (data: any) => void) {
    return bookmarkEventBus.subscribe('bookmark-created', (event, data) => {
      callback(data);
    });
  }
}

export const courseEventManager = CourseEventManager.getInstance();