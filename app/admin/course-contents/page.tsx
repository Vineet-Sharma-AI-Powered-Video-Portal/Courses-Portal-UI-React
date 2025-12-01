'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Toast } from 'primereact/toast';
import { Tag } from 'primereact/tag';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import { courseContentService } from '@/services/courseContentService';
import { courseService } from '@/services/courseService';
import { CourseContent, Course } from '@/types/course';
import Link from 'next/link';

export default function CourseContentsPage() {
  const router = useRouter();
  const [contents, setContents] = useState<CourseContent[]>([]);
  const [filteredContents, setFilteredContents] = useState<CourseContent[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedCourseLabel, setSelectedCourseLabel] = useState<string>('');
  const [sectionFilter, setSectionFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const toast = useRef<Toast>(null);

  // Load courses on component mount
  useEffect(() => {
    const loadCourses = async () => {
      setLoadingCourses(true);
      try {
        const response = await courseService.getCourses(0, 1000);
        const coursesData = response.courses || [];
        setCourses(coursesData);

        // Auto-select first course if available
        if (coursesData.length > 0) {
          const firstCourse = coursesData[0];
          const courseId = firstCourse._id?.$oid || firstCourse._id;
          const courseLabel = firstCourse.title || 'Untitled Course';

          setSelectedCourseId(courseId as string);
          setSelectedCourseLabel(courseLabel);

          // Load contents for the first course
          loadCourseContents(courseId as string);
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
  }, []);

  // Function to load course contents
  const loadCourseContents = async (courseId: string) => {
    if (!courseId) {
      setContents([]);
      setFilteredContents([]);
      return;
    }

    setLoading(true);
    try {
      const data = await courseContentService.getCourseContentsByCourseId(courseId);
      setContents(data);
      setFilteredContents(data); // Initialize filtered contents with all data
    } catch (error) {
      console.error('Error loading course contents:', error);
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to load course contents',
        life: 3000,
      });
      setContents([]);
      setFilteredContents([]);
    } finally {
      setLoading(false);
    }
  };

  // Prepare course options for dropdown
  const courseOptions = useMemo(() =>
    courses.map(course => {
      const courseId = course._id?.$oid || course._id;
      return {
        label: course.title || 'Untitled Course',
        value: courseId as string
      };
    }).filter(option => option.value),
    [courses]
  );

  // Get unique sections for filter
  const sectionOptions = useMemo(() => {
    const uniqueSections = Array.from(
      new Set(contents.map(content => content.section).filter(Boolean))
    );
    return [
      { label: 'All Sections', value: '' },
      ...uniqueSections.map(section => ({
        label: section,
        value: section
      }))
    ];
  }, [contents]);

  // Apply filters whenever sectionFilter, searchQuery, or contents change
  useEffect(() => {
    if (contents.length === 0) {
      setFilteredContents([]);
      return;
    }

    let filtered = [...contents];

    // Apply section filter
    if (sectionFilter.trim()) {
      filtered = filtered.filter(content =>
        content.section?.toLowerCase().includes(sectionFilter.toLowerCase())
      );
    }

    // Apply search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(content =>
      (content.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        content.section?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        content.lessonDescription?.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    setFilteredContents(filtered);
  }, [sectionFilter, searchQuery, contents]);

  // Handle course change
  const handleCourseChange = (e: any) => {
    const selectedOption = e.value;

    if (selectedOption) {
      const selected = courseOptions.find(opt => opt.value === selectedOption);
      if (selected) {
        setSelectedCourseId(selected.value);
        setSelectedCourseLabel(selected.label);
        setSectionFilter(''); // Clear section filter when changing course
        setSearchQuery(''); // Clear search when changing course
        loadCourseContents(selected.value);
      }
    } else {
      // Clear if no selection
      setSelectedCourseId(null);
      setSelectedCourseLabel('');
      setSectionFilter('');
      setSearchQuery('');
      setContents([]);
      setFilteredContents([]);
    }
  };

  const handleDelete = (content: CourseContent) => {
    const contentId = content._id?.$oid || content._id;

    confirmDialog({
      message: `Are you sure you want to delete "${content.title}"?`,
      header: 'Confirm Delete',
      icon: 'pi pi-exclamation-triangle',
      accept: async () => {
        try {
          await courseContentService.deleteCourseContent(contentId);
          toast.current?.show({
            severity: 'success',
            summary: 'Success',
            detail: 'Course content deleted successfully',
            life: 3000,
          });
          // Reload contents
          if (selectedCourseId) {
            loadCourseContents(selectedCourseId);
          }
        } catch (error) {
          console.error('Error deleting course content:', error);
          toast.current?.show({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to delete course content',
            life: 3000,
          });
        }
      },
    });
  };

  const handleEdit = (content: CourseContent) => {
    const contentId = content._id?.$oid || content._id;
    router.push(`/admin/course-contents/${contentId}/edit?courseId=${selectedCourseId}`);
  };

  const handleSearch = () => {
    // Search is handled by useEffect filter
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const clearFilters = () => {
    setSectionFilter('');
    setSearchQuery('');
  };

  const formatFileSize = (bytes: number): string => {
    if (!bytes) return '0 Bytes';

    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const titleBodyTemplate = (content: CourseContent) => {
    const contentId = content._id?.$oid || content._id;
    return (
      <Link
        href={`/admin/course-contents/${contentId}/edit?courseId=${selectedCourseId}`}
        className="text-blue-600 hover:text-blue-800 hover:underline"
      >
        {content.title}
      </Link>
    );
  };

  const sizeBodyTemplate = (content: CourseContent) => {
    return formatFileSize(content.fileSizeBytes);
  };

  const youtubeBodyTemplate = (content: CourseContent) => {
    return (
      <Tag
        value={content.isYouTube ? 'YouTube' : 'Regular'}
        severity={content.isYouTube ? 'warning' : 'success'}
      />
    );
  };

  const transcriptBodyTemplate = (content: CourseContent) => {
    const transcript = content.lessonTranscript || '';
    const preview = transcript.length > 50 ? transcript.substring(0, 50) + '...' : transcript;
    return (
      <span className="line-clamp-1" title={transcript}>
        {preview || 'No transcript'}
      </span>
    );
  };

  const actionsBodyTemplate = (content: CourseContent) => {
    return (
      <div className="flex gap-2">
        <Button
          icon="pi pi-pencil"
          rounded
          text
          severity="secondary"
          onClick={() => handleEdit(content)}
          tooltip="Edit"
          tooltipOptions={{ position: 'top' }}
        />
        <Button
          icon="pi pi-trash"
          rounded
          text
          severity="danger"
          onClick={() => handleDelete(content)}
          tooltip="Delete"
          tooltipOptions={{ position: 'top' }}
        />
      </div>
    );
  };

  return (
    <div className="card">
      <Toast ref={toast} />
      <ConfirmDialog />

      <div className="mb-4">
        <h2 className="m-0">Course Content Editor</h2>
      </div>

      {/* Course Selection Dropdown */}
      <div className="mb-4">
        <label htmlFor="courseFilter" className="block text-900 font-medium mb-2">
          Select Course
        </label>
        <Dropdown
          id="courseFilter"
          value={selectedCourseId}
          onChange={handleCourseChange}
          options={courseOptions}
          optionLabel="label"
          placeholder={loadingCourses ? "Loading courses..." : "Select a course"}
          className="w-full md:w-20rem"
          loading={loadingCourses}
        />
      </div>

      {/* Only show content if a course is selected */}
      {selectedCourseId && (
        <>
          <div className="flex flex-column md:flex-row md:justify-content-between md:align-items-center gap-4 mb-4">
            <div className="grid">
              <div className="col-12">
                <div className="p-3 bg-blue-50 border-round border-1 border-blue-200">
                  <div className="flex align-items-center gap-3">
                    <i className="pi pi-book text-blue-600 text-xl"></i>
                    <div>
                      <h4 className="mt-0 mb-1 text-900">{selectedCourseLabel}</h4>
                      <p className="text-600 m-0 text-sm">
                        •{contents.length} items
                      </p>
                    </div>
                  </div>
                </div>
              </div>

            </div>
            <div className="flex gap-2">
              <InputText
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Search contents..."
                className="w-full md:w-20rem"
              />
              <Button
                icon="pi pi-search"
                onClick={handleSearch}
                className="p-button-primary"
              />
              <Link href={`/admin/course-contents/new?courseId=${selectedCourseId}`}>
                <Button
                  label="New Content"
                  icon="pi pi-plus"
                  className="p-button-success"
                />
              </Link>
            </div>
          </div>

          {/* Filter Section */}
          <div className="grid p-4 surface-50 border-round mb-4">
            <div className="col-12 md:col-6">
              <label htmlFor="sectionFilter" className="block text-900 font-medium mb-2">
                Filter by Section
              </label>
              <Dropdown
                id="sectionFilter"
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.value)}
                options={sectionOptions}
                optionLabel="label"
                placeholder="Select a section"
                className="w-full"
                disabled={contents.length === 0}
              />
            </div>
            <div className="col-12 md:col-6 flex align-items-end">
              <Button
                label="Clear Filters"
                icon="pi pi-filter-slash"
                onClick={clearFilters}
                className="p-button-outlined p-button-secondary w-full"
                disabled={!sectionFilter && !searchQuery}
              />
            </div>
          </div>

          <DataTable
            value={filteredContents}
            loading={loading}
            emptyMessage={
              loading ? "Loading contents..." :
                searchQuery || sectionFilter ?
                  "No content matches your filters." :
                  "No content available for this course."
            }
            paginator
            rows={10}
            rowsPerPageOptions={[5, 10, 25, 50]}
            className="datatable-responsive"
          >
            <Column
              field="title"
              header="Title"
              body={titleBodyTemplate}
              style={{ minWidth: '250px' }}
            />
            <Column
              field="section"
              header="Section"
              style={{ minWidth: '150px' }}
            />
            <Column
              field="videoFilename"
              header="Video File"
              style={{ minWidth: '200px' }}
            />
            <Column
              field="fileSizeBytes"
              header="Size"
              body={sizeBodyTemplate}
              style={{ minWidth: '120px' }}
            />
            <Column
              field="isYouTube"
              header="Type"
              body={youtubeBodyTemplate}
              style={{ minWidth: '100px' }}
            />
            <Column
              field="lessonTranscript"
              header="Transcript"
              body={transcriptBodyTemplate}
              style={{ minWidth: '200px' }}
            />
            <Column
              header="Actions"
              body={actionsBodyTemplate}
              style={{ minWidth: '150px' }}
            />
          </DataTable>
        </>
      )}

      {/* Show message when no course is selected and not loading */}
      {!selectedCourseId && !loadingCourses && courses.length === 0 && (
        <div className="text-center py-8">
          <i className="pi pi-book text-6xl text-400 mb-4"></i>
          <h3 className="text-900 mb-2">No Courses Available</h3>
          <p className="text-600 mb-4">There are no courses to manage.</p>
          <Link href="/admin/courses/new">
            <Button label="Create New Course" icon="pi pi-plus" />
          </Link>
        </div>
      )}

      {!selectedCourseId && !loadingCourses && courses.length > 0 && (
        <div className="text-center py-8">
          <i className="pi pi-book text-6xl text-400 mb-4"></i>
          <h3 className="text-900 mb-2">Select a Course</h3>
          <p className="text-600">Please select a course from the dropdown above to view its contents.</p>
        </div>
      )}
    </div>
  );
}