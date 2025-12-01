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
  
  // Get courseId from URL
  const urlCourseId = searchParams?.get('courseId') || '';
  
  // Form state
  const [title, setTitle] = useState('');
  const [section, setSection] = useState('');
  const [videoFilename, setVideoFilename] = useState('');
  const [fileSizeBytes, setFileSizeBytes] = useState(0);
  const [lessonDescription, setLessonDescription] = useState('');
  const [lessonCount, setLessonCount] = useState(0);
  const [lessonImg, setLessonImg] = useState('');
  const [topicThumb, setTopicThumb] = useState('');
  const [lessonTranscript, setLessonTranscript] = useState('');
  const [isYouTube, setIsYouTube] = useState(false);
  const [youTubePlayListURL, setYouTubePlayListURL] = useState('');
  const [youTubeURL, setYouTubeURL] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  
  // Courses data
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingCourses, setLoadingCourses] = useState(true);

  // Load courses on mount
  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    setLoadingCourses(true);
    try {
      const response = await courseService.getCourses(0, 1000);
      const coursesData = response.courses || [];
      setCourses(coursesData);
      
      // Set default course
      if (coursesData.length > 0) {
        let courseToSelect = coursesData[0]; // Default to first
        
        // Try to find course from URL
        if (urlCourseId) {
          const urlCourse = coursesData.find(course => {
            const courseId = course._id?.$oid || course._id;
            return courseId === urlCourseId;
          });
          if (urlCourse) {
            courseToSelect = urlCourse;
          }
        }
        
        const courseId = courseToSelect._id?.$oid || courseToSelect._id;
        setSelectedCourseId(String(courseId));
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

  // Course options for dropdown
  const courseOptions = courses.map(course => ({
    label: course.title || 'Untitled Course',
    value: String(course._id?.$oid || course._id)
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!title.trim() || !section.trim() || !selectedCourseId) {
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Please fill all required fields',
        life: 3000,
      });
      return;
    }

    setLoading(true);

    try {
      const formData = {
        title,
        section,
        videoFilename,
        fileSizeBytes,
        lessonDescription,
        lessonCount,
        lessonImg,
        topicThumb,
        lessonTranscript,
        isYouTube,
        youTubePlayListURL,
        youTubeURL,
        courseId: selectedCourseId,
        sectionDocs: 0,
        sectionPDF: 0,
        sectionAssets: 0
      };

      await courseContentService.createCourseContent(formData);
      
      toast.current?.show({
        severity: 'success',
        summary: 'Success',
        detail: 'Course content created successfully',
        life: 3000,
      });
      
      // Redirect back
      setTimeout(() => {
        router.push(`/admin/course-contents?courseId=${selectedCourseId}`);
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

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Check if form can be submitted
  const canSubmit = title.trim() !== '' && 
                   section.trim() !== '' && 
                   selectedCourseId !== '';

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
        <Link href={`/admin/course-contents${selectedCourseId ? `?courseId=${selectedCourseId}` : ''}`}>
          <Button icon="pi pi-arrow-left" rounded text />
        </Link>
        <h2 className="m-0">Create New Course Content</h2>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-column gap-4">
        {/* Course Selection */}
        <div className="p-4 border-round border-1 surface-border">
          <label className="block text-900 font-medium mb-2">
            Course <span className="text-red-500">*</span>
          </label>
          <Dropdown
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.value)}
            options={courseOptions}
            optionLabel="label"
            placeholder="Select a course"
            className="w-full"
            loading={loadingCourses}
          />
          {selectedCourseId && (
            <div className="mt-2 text-green-600">
              <i className="pi pi-check-circle mr-2"></i>
              Course selected
            </div>
          )}
        </div>

        {/* Basic Info */}
        <div className="grid">
          <div className="col-12 md:col-6">
            <label className="block text-900 font-medium mb-2">
              Content Title <span className="text-red-500">*</span>
            </label>
            <InputText
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full"
              placeholder="Enter content title"
            />
          </div>

          <div className="col-12 md:col-6">
            <label className="block text-900 font-medium mb-2">
              Section <span className="text-red-500">*</span>
            </label>
            <InputText
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="w-full"
              placeholder="Enter section name"
            />
          </div>

          <div className="col-12 md:col-6">
            <label className="block text-900 font-medium mb-2">
              Video Filename
            </label>
            <InputText
              value={videoFilename}
              onChange={(e) => setVideoFilename(e.target.value)}
              className="w-full"
              placeholder="video.mp4"
            />
          </div>

          <div className="col-12 md:col-3">
            <label className="block text-900 font-medium mb-2">
              File Size (Bytes)
            </label>
            <InputNumber
              value={fileSizeBytes}
              onValueChange={(e) => setFileSizeBytes(e.value || 0)}
              className="w-full"
              mode="decimal"
              min={0}
            />
            {fileSizeBytes > 0 && (
              <small className="text-600 mt-1 block">
                {formatFileSize(fileSizeBytes)}
              </small>
            )}
          </div>

          <div className="col-12 md:col-3">
            <label className="block text-900 font-medium mb-2">
              Lesson Count
            </label>
            <InputNumber
              value={lessonCount}
              onValueChange={(e) => setLessonCount(e.value || 0)}
              className="w-full"
              mode="decimal"
              min={0}
            />
          </div>

          <div className="col-12 md:col-6">
            <div className="flex align-items-center gap-2 pt-4">
              <InputSwitch
                checked={isYouTube}
                onChange={(e) => setIsYouTube(e.value)}
              />
              <label className="text-900 font-medium">
                YouTube Content
              </label>
            </div>
          </div>

          {isYouTube && (
            <>
              <div className="col-12 md:col-6">
                <label className="block text-900 font-medium mb-2">
                  YouTube Playlist URL
                </label>
                <InputText
                  value={youTubePlayListURL}
                  onChange={(e) => setYouTubePlayListURL(e.target.value)}
                  className="w-full"
                  placeholder="https://www.youtube.com/playlist?list=..."
                />
              </div>
              <div className="col-12 md:col-6">
                <label className="block text-900 font-medium mb-2">
                  YouTube URL
                </label>
                <InputText
                  value={youTubeURL}
                  onChange={(e) => setYouTubeURL(e.target.value)}
                  className="w-full"
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </div>
            </>
          )}

          <div className="col-12">
            <label className="block text-900 font-medium mb-2">
              Lesson Description
            </label>
            <Editor
              value={lessonDescription}
              onTextChange={(e) => setLessonDescription(e.htmlValue || '')}
              style={{ height: '200px' }}
            />
          </div>

          <div className="col-12">
            <label className="block text-900 font-medium mb-2">
              Lesson Transcript (VTT format)
            </label>
            <textarea
              value={lessonTranscript}
              onChange={(e) => setLessonTranscript(e.target.value)}
              className="w-full border-1 surface-border border-round p-3"
              rows={6}
              placeholder="Enter transcript in VTT format..."
            />
          </div>

          <div className="col-12 md:col-6">
            <label className="block text-900 font-medium mb-2">
              Lesson Image URL
            </label>
            <InputText
              value={lessonImg}
              onChange={(e) => setLessonImg(e.target.value)}
              className="w-full"
              placeholder="https://example.com/image.jpg"
            />
          </div>

          <div className="col-12 md:col-6">
            <label className="block text-900 font-medium mb-2">
              Topic Thumbnail URL
            </label>
            <InputText
              value={topicThumb}
              onChange={(e) => setTopicThumb(e.target.value)}
              className="w-full"
              placeholder="https://example.com/thumbnail.jpg"
            />
          </div>

          <div className="col-12">
            <div className="p-3 bg-blue-50 border-round">
              <div className="flex align-items-center gap-2">
                <i className="pi pi-info-circle text-blue-500"></i>
                <span className="font-medium">Course ID:</span>
                <code className="ml-2 bg-white px-2 py-1 border-round">
                  {selectedCourseId || 'Not selected'}
                </code>
              </div>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-content-end gap-2">
          <Link href={`/admin/course-contents${selectedCourseId ? `?courseId=${selectedCourseId}` : ''}`}>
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
            disabled={!canSubmit}
            className={canSubmit ? 'p-button-success' : 'p-button-danger'}
          />
        </div>

        {/* Form Status */}
        <div className="p-3 border-round" style={{ 
          backgroundColor: canSubmit ? '#d4edda' : '#f8d7da',
          border: `1px solid ${canSubmit ? '#c3e6cb' : '#f5c6cb'}`
        }}>
          <div className="flex align-items-center gap-2">
            <i className={`pi ${canSubmit ? 'pi-check-circle text-success' : 'pi-exclamation-circle text-danger'}`}></i>
            <div>
              <span className={canSubmit ? 'text-success' : 'text-danger'}>
                {canSubmit ? 'Ready to submit' : 'Missing required fields'}
              </span>
              <div className="text-sm mt-1">
                {!title && <span className="text-danger mr-3">• Title</span>}
                {!section && <span className="text-danger mr-3">• Section</span>}
                {!selectedCourseId && <span className="text-danger mr-3">• Course</span>}
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}