export interface Course {
  _id: {
    $oid: string;
  };
  key: string;
  title: string;
  folderName: string;
  sizeBytes: {
    $numberLong: string;
  };
  courseDescription: string;
  courseDescriptionQandA: string;
  courseImg: string;
  courseThumb: string;
  sectionCount: number;
  totalVideos: number;
  isYouTube: boolean;
  youTubePlayListURL: string;
  courseAssets: CourseAsset[];
  createdAt: {
    $date: string;
  };
  updatedAt: {
    $date: string;
  };
}

export interface CourseAsset {
  filename: string;
  filetype: string;
}

export interface CourseResponse {
  courses: Course[];
  total: number;
  skip: number;
  limit: number;
}

// More flexible response type to handle different API structures
export interface ApiResponse<T> {
  data?: T;
  courses?: Course[];
  total?: number;
  skip?: number;
  limit?: number;
  message?: string;
  error?: string;
}

export type ViewType = 'grid' | 'table';

export interface CourseContent {
  _id: {
    $oid: string;
  };
  courseTitle: string;
  title: string;
  section: string;
  videoFilename: string;
  fileSizeBytes: number;
  lessonDescription: string;
  lessonCount: number;
  lessonImg: string;
  topicThumb: string;
  lessonTranscript: string;
  sectionDocs: number;
  sectionPDF: number;
  sectionAssets: number;
  isYouTube: boolean;
  youTubePlayListURL: string;
  youTubeURL: string;
  createdAt: {
    $date: string;
  };
  updatedAt: {
    $date: string;
  };
  courseId: {
    $oid: string;
  };
}

export interface CourseSectionAssets {
  _id: {
    $oid: string;
  };
  sectionFolder: string;
  sectionDocs: Array<{
    filename: string;
    title: string;
    content: string;
    filetype: string;
  }>;
  sectionPDF: Array<{
    filename: string;
    title: string;
  }>;
  sectionAssets: Array<{
    filename: string;
    filetype: string;
  }>;
  createdAt: {
    $date: string;
  };
  updatedAt: {
    $date: string;
  };
  courseId: {
    $oid: string;
  };
}

export interface SectionBookmark {
  _id: {
    $oid: string;
  };
  userId: {
    $oid: string;
  };
  courseId: {
    $oid: string;
  };
  sectionId: {
    $oid: string;
  };
  contentId: {
    $oid: string;
  };
  title: string;
  notes: string;
  tags: string[];
  position: number;
  isActive: boolean;
  createdAt: {
    $date: string;
  };
  updatedAt: {
    $date: string;
  };
  createdBy: {
    $oid: string;
  };
  updatedBy: {
    $oid: string;
  };
}