'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputNumber } from 'primereact/inputnumber';
import { InputSwitch } from 'primereact/inputswitch';
import { Toast } from 'primereact/toast';
import { Editor } from 'primereact/editor';
import { Dropdown } from 'primereact/dropdown';
import { courseContentService } from '@/services/courseContentService';
import { courseService } from '@/services/courseService';
import { Course } from '@/types/course';
import Link from 'next/link';

export default function NewCourseContentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useRef<Toast>(null);
  
  // Get courseId from URL or use default
  const urlCourseId = searchParams?.get('courseId') || '';
  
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
    courseId: urlCourseId,
  });

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [courseLoading, setCourseLoading] = useState(false);

  // Load courses for dropdown
  useEffect(() => {
    const loadCourses = async () => {
      setLoadingCourses(true);
      try {
        const response = await courseService.getCourses(0, 1000);
        const coursesData = response.courses || [];
        setCourses(coursesData);
        
        // If URL has courseId, try to preselect it
        if (urlCourseId && coursesData.length > 0) {
          const urlCourse = coursesData.find(course => {
            const courseId = course._id?.$oid || course._id;
            return String(courseId) === urlCourseId;
          });
          
          if (urlCourse) {
            const courseValue = urlCourse._id?.$oid || urlCourse._id;
            setSelectedCourse({
              label: urlCourse.title,
              value: courseValue,
              courseData: urlCourse
            });
            // Update form data with courseId
            setFormData(prev => ({ ...prev, courseId: courseValue as string }));
          }
        }
        
        // If no URL courseId but courses exist, auto-select first
        if (!urlCourseId && coursesData.length > 0 && !selectedCourse) {
          const firstCourse = coursesData[0];
          const courseValue = firstCourse._id?.$oid || firstCourse._id;
          setSelectedCourse({
            label: firstCourse.title,
            value: courseValue,
            courseData: firstCourse
          });
          // Update form data with courseId
          setFormData(prev => ({ ...prev, courseId: courseValue as string }));
        }
      } catch (error) {
        console.error('Error loading courses:', error);
        toast.current?.show({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load courses',
          life: 3000,
        });
      } finally {
        setLoadingCourses(false);
      }
    };

    loadCourses();
  }, [urlCourseId]);

  // Handle course selection change
  const handleCourseChange = (course: any) => {
    setSelectedCourse(course);
    if (course) {
      setFormData(prev => ({ ...prev, courseId: course.value }));
    }
  };

  // Prepare course options for dropdown
  const courseOptions = courses.map(course => {
    const courseId = course._id?.$oid || course._id;
    return {
      label: course.title || 'Untitled Course',
      value: courseId as string,
      courseData: course
    };
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.title.trim()) {
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Title is required',
        life: 3000,
      });
      return;
    }
    
    if (!formData.section.trim()) {
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Section is required',
        life: 3000,
      });
      return;
    }
    
    if (!formData.courseId) {
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Please select a course',
        life: 3000,
      });
      return;
    }

    setLoading(true);

    try {
      await courseContentService.createCourseContent(formData);
      toast.current?.show({
        severity: 'success',
        summary: 'Success',
        detail: 'Course content created successfully',
        life: 3000,
      });
      
      // Redirect to course contents page
      setTimeout(() => {
        router.push(`/admin/course-contents?courseId=${formData.courseId}`);
      }, 1500);
      
    } catch (error) {
      console.error('Error creating course content:', error);
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to create course content',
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

  if (loadingCourses) {
    return (
      <div className="card flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="flex flex-column align-items-center gap-3">
          <i className="pi pi-spin pi-spinner text-4xl"></i>
          <p className="text-600">Loading courses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <Toast ref={toast} />
      <div className="flex align-items-center gap-3 mb-4">
        <Link href={`/admin/course-contents${formData.courseId ? `?courseId=${formData.courseId}` : ''}`}>
          <Button icon="pi pi-arrow-left" rounded text />
        </Link>
        <h2 className="m-0">Create New Course Content</h2>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-column gap-4">
        <div className="grid">
          {/* Course Selection - Required */}
          <div className="col-12">
            <label htmlFor="courseSelect" className="block text-900 font-medium mb-2">
              Course <span className="text-red-500">*</span>
            </label>
            <Dropdown
              id="courseSelect"
              value={selectedCourse}
              onChange={(e) => handleCourseChange(e.value)}
              options={courseOptions}
              optionLabel="label"
              placeholder="Select a course"
              className="w-full"
              loading={loadingCourses}
              required
            />
            {!selectedCourse && (
              <small className="text-red-500 mt-1">
                Please select a course to create content for
              </small>
            )}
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
              placeholder="Enter content title"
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
              placeholder="Enter section name (e.g., Introduction, Module 1)"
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
              placeholder="video.mp4, lecture.mov, etc."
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
              placeholder="Enter lesson description..."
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
              rows={6}
              placeholder="WEBVTT

00:00:00.000 --> 00:00:05.000
Welcome to this lesson...

00:00:05.000 --> 00:00:10.000
In this video we will cover..."
              style={{ fontFamily: 'monospace', fontSize: '12px' }}
            />
            <small className="text-600 mt-1 block">
              Use WebVTT format for transcripts. Each line should have a timestamp and text.
            </small>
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
              placeholder="https://example.com/image.jpg"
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
              placeholder="https://example.com/thumbnail.jpg"
            />
          </div>

          <div className="col-12 md:col-4">
            <label htmlFor="courseId" className="block text-900 font-medium mb-2">
              Course ID (Read-only)
            </label>
            <InputText
              id="courseId"
              value={formData.courseId}
              className="w-full"
              readOnly
              disabled
            />
          </div>
        </div>

        <div className="flex justify-content-end gap-2">
          <Link href={`/admin/course-contents${formData.courseId ? `?courseId=${formData.courseId}` : ''}`}>
            <Button
              label="Cancel"
              icon="pi pi-times"
              className="p-button-secondary"
              type="button"
            />
          </Link>
          <Button
            label="Create Content"
            icon="pi pi-check"
            type="submit"
            loading={loading}
            disabled={!formData.courseId}
          />
        </div>
      </form>
    </div>
  );
}