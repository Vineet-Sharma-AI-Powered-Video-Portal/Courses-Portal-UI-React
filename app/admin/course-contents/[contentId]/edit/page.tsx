'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputNumber } from 'primereact/inputnumber';
import { InputSwitch } from 'primereact/inputswitch';
import { Toast } from 'primereact/toast';
import { Editor } from 'primereact/editor';
import { courseContentService } from '@/services/courseContentService';
import { courseService } from '@/services/courseService';
import { CourseContent, Course } from '@/types/course';
import Link from 'next/link';

export default function EditCourseContentPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const contentId = params?.contentId as string;
  const courseIdFromUrl = searchParams?.get('courseId');
  const toast = useRef<Toast>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    section: '',
    videoFilename: '',
    fileSizeBytes: 0,
    lessonDescription: '',
    lessonCount: 0,
    lessonImg: '',
    topicThumb: '',
    lessonTranscript: '',
    sectionDocs: 0,
    sectionPDF: 0,
    sectionAssets: 0,
    isYouTube: false,
    youTubePlayListURL: '',
    youTubeURL: '',
    courseId: courseIdFromUrl || '',
  });

  const [courseTitle, setCourseTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [courseLoading, setCourseLoading] = useState(false);

  // Load course title
  useEffect(() => {
    const loadCourseTitle = async () => {
      if (!courseIdFromUrl) return;
      
      setCourseLoading(true);
      try {
        const course = await courseService.getCourseById(courseIdFromUrl);
        setCourseTitle(course.title || '');
      } catch (error) {
        console.error('Error loading course:', error);
      } finally {
        setCourseLoading(false);
      }
    };

    loadCourseTitle();
  }, [courseIdFromUrl]);

  useEffect(() => {
    if (contentId) {
      loadCourseContent();
    }
  }, [contentId]);

  const loadCourseContent = async () => {
    setInitialLoading(true);
    try {
      const content = await courseContentService.getCourseContentById(contentId);
      
      // Verify this content belongs to the selected course
      const contentCourseId = typeof content.courseId === 'object' && content.courseId.$oid 
        ? content.courseId.$oid 
        : content.courseId;
        
      if (courseIdFromUrl && contentCourseId !== courseIdFromUrl) {
        toast.current?.show({
          severity: 'error',
          summary: 'Error',
          detail: 'This content does not belong to the selected course',
          life: 3000,
        });
        router.push(`/admin/course-contents?courseId=${courseIdFromUrl}`);
        return;
      }

      setFormData({
        title: content.title || '',
        section: content.section || '',
        videoFilename: content.videoFilename || '',
        fileSizeBytes: content.fileSizeBytes || 0,
        lessonDescription: content.lessonDescription || '',
        lessonCount: content.lessonCount || 0,
        lessonImg: content.lessonImg || '',
        topicThumb: content.topicThumb || '',
        lessonTranscript: content.lessonTranscript || '',
        sectionDocs: content.sectionDocs || 0,
        sectionPDF: content.sectionPDF || 0,
        sectionAssets: content.sectionAssets || 0,
        isYouTube: content.isYouTube || false,
        youTubePlayListURL: content.youTubePlayListURL || '',
        youTubeURL: content.youTubeURL || '',
        courseId: contentCourseId || courseIdFromUrl || '',
      });

      // Set course title from content if not already loaded
      if (!courseTitle && content.courseTitle) {
        setCourseTitle(content.courseTitle);
      }
    } catch (error) {
      console.error('Error loading course content:', error);
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to load course content',
        life: 3000,
      });
      router.push(`/admin/course-contents${courseIdFromUrl ? `?courseId=${courseIdFromUrl}` : ''}`);
    } finally {
      setInitialLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await courseContentService.updateCourseContent(contentId, formData);
      toast.current?.show({
        severity: 'success',
        summary: 'Success',
        detail: 'Course content updated successfully',
        life: 3000,
      });
      router.push(`/admin/course-contents${courseIdFromUrl ? `?courseId=${courseIdFromUrl}` : ''}`);
    } catch (error) {
      console.error('Error updating course content:', error);
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to update course content',
        life: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  if (initialLoading) {
    return (
      <div className="card flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <i className="pi pi-spin pi-spinner text-4xl"></i>
      </div>
    );
  }

  return (
    <div className="card">
      <Toast ref={toast} />
      <div className="flex align-items-center gap-3 mb-4">
        <Link href={`/admin/course-contents${courseIdFromUrl ? `?courseId=${courseIdFromUrl}` : ''}`}>
          <Button icon="pi pi-arrow-left" rounded text />
        </Link>
        <h2 className="m-0">Edit Course Content</h2>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-column gap-4">
        <div className="grid">
          {/* Course Title - Read Only */}
          <div className="col-12">
            <label className="block text-900 font-medium mb-2">
              Course
            </label>
            <div className="p-3 bg-gray-50 border-round border-1 surface-border">
              {courseLoading ? (
                <div className="flex align-items-center gap-2">
                  <i className="pi pi-spin pi-spinner"></i>
                  <span>Loading course...</span>
                </div>
              ) : (
                <div className="flex align-items-center justify-content-between">
                  <span className="text-900 font-medium">{courseTitle || 'Unknown Course'}</span>
                  <span className="text-500 text-sm">Course ID: {courseIdFromUrl || 'N/A'}</span>
                </div>
              )}
            </div>
          </div>

          <div className="col-12 md:col-6">
            <label htmlFor="title" className="block text-900 font-medium mb-2">
              Content Title <span className="text-red-500">*</span>
            </label>
            <InputText
              id="title"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              className="w-full"
              required
            />
          </div>

          <div className="col-12 md:col-6">
            <label htmlFor="section" className="block text-900 font-medium mb-2">
              Section <span className="text-red-500">*</span>
            </label>
            <InputText
              id="section"
              value={formData.section}
              onChange={(e) => handleChange('section', e.target.value)}
              className="w-full"
              required
            />
          </div>

          <div className="col-12 md:col-6">
            <label htmlFor="videoFilename" className="block text-900 font-medium mb-2">
              Video Filename
            </label>
            <InputText
              id="videoFilename"
              value={formData.videoFilename}
              onChange={(e) => handleChange('videoFilename', e.target.value)}
              className="w-full"
            />
          </div>

          <div className="col-12 md:col-3">
            <label htmlFor="fileSizeBytes" className="block text-900 font-medium mb-2">
              File Size (Bytes)
            </label>
            <InputNumber
              id="fileSizeBytes"
              value={formData.fileSizeBytes}
              onValueChange={(e) => handleChange('fileSizeBytes', e.value || 0)}
              className="w-full"
              mode="decimal"
              showButtons
              min={0}
            />
            {formData.fileSizeBytes > 0 && (
              <small className="text-600 mt-1 block">
                {formatFileSize(formData.fileSizeBytes)}
              </small>
            )}
          </div>

          <div className="col-12 md:col-3">
            <label htmlFor="lessonCount" className="block text-900 font-medium mb-2">
              Lesson Count
            </label>
            <InputNumber
              id="lessonCount"
              value={formData.lessonCount}
              onValueChange={(e) => handleChange('lessonCount', e.value || 0)}
              className="w-full"
              mode="decimal"
              showButtons
              min={0}
            />
          </div>

          <div className="col-12 md:col-6">
            <div className="flex align-items-center gap-2 pt-4">
              <InputSwitch
                id="isYouTube"
                checked={formData.isYouTube}
                onChange={(e) => handleChange('isYouTube', e.value)}
              />
              <label htmlFor="isYouTube" className="text-900 font-medium">
                YouTube Content
              </label>
            </div>
          </div>

          {formData.isYouTube && (
            <>
              <div className="col-12 md:col-6">
                <label htmlFor="youTubePlayListURL" className="block text-900 font-medium mb-2">
                  YouTube Playlist URL
                </label>
                <InputText
                  id="youTubePlayListURL"
                  value={formData.youTubePlayListURL}
                  onChange={(e) => handleChange('youTubePlayListURL', e.target.value)}
                  className="w-full"
                  placeholder="https://www.youtube.com/playlist?list=..."
                />
              </div>
              <div className="col-12 md:col-6">
                <label htmlFor="youTubeURL" className="block text-900 font-medium mb-2">
                  YouTube URL
                </label>
                <InputText
                  id="youTubeURL"
                  value={formData.youTubeURL}
                  onChange={(e) => handleChange('youTubeURL', e.target.value)}
                  className="w-full"
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </div>
            </>
          )}

          <div className="col-12">
            <label htmlFor="lessonDescription" className="block text-900 font-medium mb-2">
              Lesson Description
            </label>
            <Editor
              value={formData.lessonDescription}
              onTextChange={(e) => handleChange('lessonDescription', e.htmlValue || '')}
              style={{ height: '200px' }}
            />
          </div>

          <div className="col-12">
            <label htmlFor="lessonTranscript" className="block text-900 font-medium mb-2">
              Lesson Transcript (VTT format)
            </label>
            <textarea
              id="lessonTranscript"
              value={formData.lessonTranscript}
              onChange={(e) => handleChange('lessonTranscript', e.target.value)}
              className="w-full border-1 surface-border border-round p-3"
              rows={10}
              placeholder="Enter transcript in VTT format..."
              style={{ fontFamily: 'monospace', fontSize: '12px' }}
            />
          </div>

          <div className="col-12 md:col-4">
            <label htmlFor="lessonImg" className="block text-900 font-medium mb-2">
              Lesson Image URL
            </label>
            <InputText
              id="lessonImg"
              value={formData.lessonImg}
              onChange={(e) => handleChange('lessonImg', e.target.value)}
              className="w-full"
            />
          </div>

          <div className="col-12 md:col-4">
            <label htmlFor="topicThumb" className="block text-900 font-medium mb-2">
              Topic Thumbnail URL
            </label>
            <InputText
              id="topicThumb"
              value={formData.topicThumb}
              onChange={(e) => handleChange('topicThumb', e.target.value)}
              className="w-full"
            />
          </div>

          <div className="col-12 md:col-4">
            <label htmlFor="courseId" className="block text-900 font-medium mb-2">
              Course ID
            </label>
            <InputText
              id="courseId"
              value={formData.courseId}
              onChange={(e) => handleChange('courseId', e.target.value)}
              className="w-full"
              disabled
            />
          </div>
        </div>

        <div className="flex justify-content-end gap-2">
          <Link href={`/admin/course-contents${courseIdFromUrl ? `?courseId=${courseIdFromUrl}` : ''}`}>
            <Button
              label="Cancel"
              icon="pi pi-times"
              className="p-button-secondary"
              type="button"
            />
          </Link>
          <Button
            label="Update Content"
            icon="pi pi-check"
            type="submit"
            loading={loading}
          />
        </div>
      </form>
    </div>
  );
}