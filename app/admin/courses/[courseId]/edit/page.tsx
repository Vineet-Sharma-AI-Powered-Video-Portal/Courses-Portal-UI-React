'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { InputSwitch } from 'primereact/inputswitch';
import { Toast } from 'primereact/toast';
import { Editor } from 'primereact/editor';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Tag } from 'primereact/tag';
import { Panel } from 'primereact/panel';
import { courseService } from '@/services/courseService';
import { Course, CourseAsset } from '@/types/course';
import Link from 'next/link';

export default function EditCoursePage() {
  const router = useRouter();
  const params = useParams();
  const courseId = params?.courseId as string;
  const toast = useRef<Toast>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    key: '',
    folderName: '',
    courseDescription: '',
    courseDescriptionQandA: '',
    courseImg: '',
    courseThumb: '',
    sectionCount: 0,
    totalVideos: 0,
    sizeBytes: 0,
    isYouTube: false,
    youTubePlayListURL: '',
    courseAssets: [] as CourseAsset[],
  });

  const [newAsset, setNewAsset] = useState({ filename: '', filetype: '' });
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    if (courseId) {
      loadCourse();
    }
  }, [courseId]);

  const loadCourse = async () => {
    setInitialLoading(true);
    try {
      const course = await courseService.getCourseById(courseId);
      const courseIdValue = typeof course._id === 'object' && course._id.$oid 
        ? course._id.$oid 
        : typeof course._id === 'string' 
          ? course._id 
          : '';

      const sizeBytes = typeof course.sizeBytes === 'object' && course.sizeBytes.$numberLong
        ? parseInt(course.sizeBytes.$numberLong)
        : typeof course.sizeBytes === 'number'
          ? course.sizeBytes
          : 0;

      setFormData({
        title: course.title || '',
        key: course.key || '',
        folderName: course.folderName || '',
        courseDescription: course.courseDescription || '',
        courseDescriptionQandA: course.courseDescriptionQandA || '',
        courseImg: course.courseImg || '',
        courseThumb: course.courseThumb || '',
        sectionCount: course.sectionCount || 0,
        totalVideos: course.totalVideos || 0,
        sizeBytes: sizeBytes,
        isYouTube: course.isYouTube || false,
        youTubePlayListURL: course.youTubePlayListURL || '',
        courseAssets: course.courseAssets || [],
      });
    } catch (error) {
      console.error('Error loading course:', error);
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to load course',
        life: 3000,
      });
      router.push('/admin/courses');
    } finally {
      setInitialLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Convert formData to match Course type structure
      const updateData = {
        ...formData,
        sizeBytes: formData.sizeBytes > 0 
          ? { $numberLong: formData.sizeBytes.toString() }
          : undefined
      };
      await courseService.updateCourse(courseId, updateData);
      toast.current?.show({
        severity: 'success',
        summary: 'Success',
        detail: 'Course updated successfully',
        life: 3000,
      });
      router.push('/admin/courses');
    } catch (error) {
      console.error('Error updating course:', error);
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to update course',
        life: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddAsset = () => {
    if (newAsset.filename && newAsset.filetype) {
      setFormData((prev) => ({
        ...prev,
        courseAssets: [...prev.courseAssets, { ...newAsset }],
      }));
      setNewAsset({ filename: '', filetype: '' });
    }
  };

  const handleRemoveAsset = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      courseAssets: prev.courseAssets.filter((_, i) => i !== index),
    }));
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const fileTypeBodyTemplate = (rowData: CourseAsset) => {
    const fileType = rowData.filetype.toLowerCase();
    if (fileType.startsWith('audio')) {
      return <Tag value="Audio" severity="info" icon="pi pi-volume-up" />;
    } else if (fileType.startsWith('video')) {
      return <Tag value="Video" severity="success" icon="pi pi-video" />;
    } else if (fileType.startsWith('image')) {
      return <Tag value="Image" severity="warning" icon="pi pi-image" />;
    } else {
      return <Tag value={rowData.filetype} severity="secondary" />;
    }
  };

  const assetActionsBodyTemplate = (rowData: CourseAsset, options: any) => {
    return (
      <Button
        icon="pi pi-trash"
        rounded
        text
        severity="danger"
        onClick={() => handleRemoveAsset(options.rowIndex)}
        tooltip="Remove"
      />
    );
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
        <Link href="/admin/courses">
          <Button icon="pi pi-arrow-left" rounded text />
        </Link>
        <h2 className="m-0">Edit Course</h2>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-column gap-4">
        <div className="grid">
          <div className="col-12 md:col-6">
            <label htmlFor="title" className="block text-900 font-medium mb-2">
              Title <span className="text-red-500">*</span>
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
            <label htmlFor="key" className="block text-900 font-medium mb-2">
              Key
            </label>
            <InputText
              id="key"
              value={formData.key}
              onChange={(e) => handleChange('key', e.target.value)}
              className="w-full"
            />
          </div>

          <div className="col-12 md:col-6">
            <label htmlFor="folderName" className="block text-900 font-medium mb-2">
              Folder Name <span className="text-red-500">*</span>
            </label>
            <InputText
              id="folderName"
              value={formData.folderName}
              onChange={(e) => handleChange('folderName', e.target.value)}
              className="w-full"
              required
            />
          </div>

          <div className="col-12 md:col-6">
            <label htmlFor="courseImg" className="block text-900 font-medium mb-2">
              Course Image URL
            </label>
            <InputText
              id="courseImg"
              value={formData.courseImg}
              onChange={(e) => handleChange('courseImg', e.target.value)}
              className="w-full"
            />
          </div>

          <div className="col-12 md:col-6">
            <label htmlFor="courseThumb" className="block text-900 font-medium mb-2">
              Course Thumbnail URL
            </label>
            <InputText
              id="courseThumb"
              value={formData.courseThumb}
              onChange={(e) => handleChange('courseThumb', e.target.value)}
              className="w-full"
            />
          </div>

          <div className="col-12 md:col-3">
            <label htmlFor="sectionCount" className="block text-900 font-medium mb-2">
              Section Count
            </label>
            <InputText
              id="sectionCount"
              type="number"
              value={formData.sectionCount}
              onChange={(e) => handleChange('sectionCount', parseInt(e.target.value) || 0)}
              className="w-full"
            />
          </div>

          <div className="col-12 md:col-3">
            <label htmlFor="totalVideos" className="block text-900 font-medium mb-2">
              Total Videos
            </label>
            <InputText
              id="totalVideos"
              type="number"
              value={formData.totalVideos}
              onChange={(e) => handleChange('totalVideos', parseInt(e.target.value) || 0)}
              className="w-full"
            />
          </div>

          <div className="col-12 md:col-6">
            <label htmlFor="sizeBytes" className="block text-900 font-medium mb-2">
              Size (Bytes)
            </label>
            <InputText
              id="sizeBytes"
              type="number"
              value={formData.sizeBytes}
              onChange={(e) => handleChange('sizeBytes', parseInt(e.target.value) || 0)}
              className="w-full"
            />
            {formData.sizeBytes > 0 && (
              <small className="text-600 mt-1 block">
                {formatFileSize(formData.sizeBytes)}
              </small>
            )}
          </div>

          <div className="col-12 md:col-6">
            <div className="flex align-items-center gap-2 pt-4">
              <InputSwitch
                id="isYouTube"
                checked={formData.isYouTube}
                onChange={(e) => handleChange('isYouTube', e.value)}
              />
              <label htmlFor="isYouTube" className="text-900 font-medium">
                YouTube Course
              </label>
            </div>
          </div>

          <div className="col-12">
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

          <div className="col-12">
            <label htmlFor="courseDescription" className="block text-900 font-medium mb-2">
              Course Description
            </label>
            <Editor
              value={formData.courseDescription}
              onTextChange={(e) => handleChange('courseDescription', e.htmlValue || '')}
              style={{ height: '320px' }}
            />
          </div>

          <div className="col-12">
            <label htmlFor="courseDescriptionQandA" className="block text-900 font-medium mb-2">
              Course Description Q&A
            </label>
            <Editor
              value={formData.courseDescriptionQandA}
              onTextChange={(e) => handleChange('courseDescriptionQandA', e.htmlValue || '')}
              style={{ height: '320px' }}
            />
          </div>

          <div className="col-12">
            <Panel 
              header="Course Assets & Audio Details" 
              toggleable
              collapsed={true}
              className="mt-3"
            >
              <div className="grid mb-4">
                <div className="col-12 md:col-5">
                  <label htmlFor="assetFilename" className="block text-900 font-medium mb-2">
                    Asset Filename
                  </label>
                  <InputText
                    id="assetFilename"
                    value={newAsset.filename}
                    onChange={(e) => setNewAsset({ ...newAsset, filename: e.target.value })}
                    className="w-full"
                    placeholder="e.g., course_intro.mp3"
                  />
                </div>
                <div className="col-12 md:col-5">
                  <label htmlFor="assetFiletype" className="block text-900 font-medium mb-2">
                    Asset File Type
                  </label>
                  <InputText
                    id="assetFiletype"
                    value={newAsset.filetype}
                    onChange={(e) => setNewAsset({ ...newAsset, filetype: e.target.value })}
                    className="w-full"
                    placeholder="e.g., audio/mp3, video/mp4, image/png"
                  />
                </div>
                <div className="col-12 md:col-2 flex align-items-end">
                  <Button
                    label="Add"
                    icon="pi pi-plus"
                    onClick={handleAddAsset}
                    className="w-full"
                    disabled={!newAsset.filename || !newAsset.filetype}
                  />
                </div>
              </div>

              {formData.courseAssets.length > 0 && (
                <div className="mt-4">
                  <h4 className="mb-3">Current Assets ({formData.courseAssets.length})</h4>
                  <DataTable
                    value={formData.courseAssets}
                    emptyMessage="No assets added yet."
                    size="small"
                  >
                    <Column field="filename" header="Filename" style={{ minWidth: '200px' }} />
                    <Column
                      field="filetype"
                      header="File Type"
                      body={fileTypeBodyTemplate}
                      style={{ minWidth: '150px' }}
                    />
                    <Column
                      header="Actions"
                      body={assetActionsBodyTemplate}
                      style={{ width: '100px' }}
                    />
                  </DataTable>
                  
                  {formData.courseAssets.filter(a => a.filetype.toLowerCase().startsWith('audio')).length > 0 && (
                    <div className="mt-4 p-3 bg-blue-50 border-round">
                      <h5 className="mt-0 mb-2">
                        <i className="pi pi-volume-up mr-2"></i>
                        Audio Assets Summary
                      </h5>
                      <div className="text-600">
                        Total Audio Files: {formData.courseAssets.filter(a => a.filetype.toLowerCase().startsWith('audio')).length}
                      </div>
                      <div className="text-600 mt-2">
                        Audio Files:
                        <ul className="mt-2 mb-0">
                          {formData.courseAssets
                            .filter(a => a.filetype.toLowerCase().startsWith('audio'))
                            .map((asset, idx) => (
                              <li key={idx}>{asset.filename} ({asset.filetype})</li>
                            ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Panel>
          </div>
        </div>

        <div className="flex justify-content-end gap-2">
          <Link href="/admin/courses">
            <Button
              label="Cancel"
              icon="pi pi-times"
              className="p-button-secondary"
              type="button"
            />
          </Link>
          <Button
            label="Update Course"
            icon="pi pi-check"
            type="submit"
            loading={loading}
          />
        </div>
      </form>
    </div>
  );
}
