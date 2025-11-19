'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Toast } from 'primereact/toast';
import { Tag } from 'primereact/tag';
import { courseService } from '@/services/courseService';
import { Course } from '@/types/course';
import Link from 'next/link';
import { FilterMatchMode } from 'primereact/api';

export default function CoursesEditorPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [totalCourses, setTotalCourses] = useState(0);
  const [loading, setLoading] = useState(false);
  const [globalFilter, setGlobalFilter] = useState('');
  const [titleFilter, setTitleFilter] = useState('');
  const [filters, setFilters] = useState({ title: { value: '', matchMode: FilterMatchMode.CONTAINS } });
  const [titleSearch, setTitleSearch] = useState('');
  const toast = useRef<Toast>(null);
  const dt = useRef<DataTable>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const response = await courseService.getCourses(0, 1000);
      setCourses(response.courses || []);
      setTotalCourses(response.total || response.courses?.length || 0);
    } catch (error) {
      console.error('Error loading courses:', error);
      toast.current?.show({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to load courses',
        life: 3000,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleDelete = (course: Course) => {
    const courseId = typeof course._id === 'object' && course._id.$oid 
      ? course._id.$oid 
      : typeof course._id === 'string' 
        ? course._id 
        : '';

    confirmDialog({
      message: `Are you sure you want to delete "${course.title}"?`,
      header: 'Confirm Delete',
      icon: 'pi pi-exclamation-triangle',
      accept: async () => {
        try {
          await courseService.deleteCourse(courseId);
          toast.current?.show({
            severity: 'success',
            summary: 'Success',
            detail: 'Course deleted successfully',
            life: 3000,
          });
          loadCourses();
        } catch (error) {
          console.error('Error deleting course:', error);
          toast.current?.show({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to delete course',
            life: 3000,
          });
        }
      },
    });
  };

  const handleEdit = (course: Course) => {
    const courseId = typeof course._id === 'object' && course._id.$oid 
      ? course._id.$oid 
      : typeof course._id === 'string' 
        ? course._id 
        : '';
    router.push(`/admin/courses/${courseId}/edit`);
  };

  const imageBodyTemplate = (course: Course) => {
    const imageUrl = course.courseImg || course.courseThumb || '/No_Image_1.png';
    return (
      <img
        src={imageUrl}
        alt={course.title}
        className="shadow-2 border-round"
        style={{ width: '64px', height: '64px', objectFit: 'cover' }}
      />
    );
  };

  const statusBodyTemplate = (course: Course) => {
    return (
      <Tag
        value={course.isYouTube ? 'YouTube' : 'Regular'}
        severity={course.isYouTube ? 'warning' : 'success'}
      />
    );
  };

  const getCourseId = (course: Course): string => {
    return typeof course._id === 'object' && course._id.$oid 
      ? course._id.$oid 
      : typeof course._id === 'string' 
        ? course._id 
        : '';
  };

  const stripHtmlTags = (html: string): string => {
    if (!html) return 'No description';
    
    // Check if we're in a browser environment
    if (typeof document !== 'undefined') {
      try {
        // Create a temporary div element to parse HTML
        const tmp = document.createElement('DIV');
        tmp.innerHTML = html;
        // Get text content and clean up whitespace
        const text = tmp.textContent || tmp.innerText || '';
        return text.trim() || 'No description';
      } catch (e) {
        // Fallback to regex if DOM parsing fails
      }
    }
    
    // Fallback: Use regex to strip HTML tags (for SSR or if DOM is unavailable)
    return html
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .replace(/&nbsp;/g, ' ') // Replace &nbsp; with space
      .replace(/&[^;]+;/g, ' ') // Replace other HTML entities
      .trim()
      .replace(/\s+/g, ' ') // Replace multiple spaces with single space
      || 'No description';
  };

  const titleBodyTemplate = (course: Course) => {
    const courseId = getCourseId(course);
    return (
      <Link href={`/course/${courseId}`} className="text-blue-600 hover:text-blue-800 hover:underline">
        {course.title}
      </Link>
    );
  };

  const formatFileSize = (sizeBytes: any): string => {
    if (!sizeBytes) return '0 Bytes';
    
    let bytes: number;
    if (typeof sizeBytes === 'object' && sizeBytes.$numberLong) {
      bytes = parseInt(sizeBytes.$numberLong);
    } else if (typeof sizeBytes === 'number') {
      bytes = sizeBytes;
    } else if (typeof sizeBytes === 'string') {
      bytes = parseInt(sizeBytes) || 0;
    } else {
      return '0 Bytes';
    }
    
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const sizeBodyTemplate = (course: Course) => {
    return formatFileSize(course.sizeBytes);
  };

  const descriptionBodyTemplate = (course: Course) => {
    const plainText = stripHtmlTags(course.courseDescription || '');
    return (
      <span className="line-clamp-2" style={{ maxWidth: '300px' }} title={plainText}>
        {plainText}
      </span>
    );
  };

  const serialNumberBodyTemplate = (course: Course, options: any) => {
    // Calculate serial number based on pagination
    // First row index on current page + row index + 1
    const first = options.first || 0;
    const rowIndex = options.rowIndex || 0;
    return first + rowIndex + 1;
  };

  const actionsBodyTemplate = (course: Course) => {
    return (
      <div className="flex gap-2">
        <Button
          icon="pi pi-pencil"
          rounded
          text
          severity="secondary"
          onClick={() => handleEdit(course)}
          tooltip="Edit"
          tooltipOptions={{ position: 'top' }}
        />
        <Button
          icon="pi pi-trash"
          rounded
          text
          severity="danger"
          onClick={() => handleDelete(course)}
          tooltip="Delete"
          tooltipOptions={{ position: 'top' }}
        />
      </div>
    );
  };

  const onFilter = (e: any) => {
    setFilters(e.filters);
  };

  const filteredCourses = titleSearch.trim()
    ? courses.filter(c => (c.title || '').toLowerCase().includes(titleSearch.toLowerCase()))
    : courses;

  const header = (
    <div className="flex flex-column md:flex-row md:justify-content-between md:align-items-center gap-4">
      <div>
        <h2 className="m-0">Course Editor</h2>
        <p className="text-600 mt-2 mb-0">
          Total Courses: <strong className="text-900">{totalCourses}</strong>
        </p>
      </div>
      <div className="flex gap-2 flex-nowrap align-items-center" style={{ minWidth: 230 }}>
        <input
          type="text"
          value={titleSearch}
          onChange={(e) => setTitleSearch(e.target.value)}
          placeholder="Search title..."
          className="transition-all w-full md:w-20rem px-3 py-2 border border-gray-300 rounded-lg focus:border-primary focus:shadow focus:outline-none text-base"
          style={{ minWidth: 200, boxShadow: '0 1px 4px rgba(0,0,0,0.05)', transition: 'box-shadow 0.2s' }}
          autoComplete="off"
        />
        <Link href="/admin/courses/new" className="flex-shrink-0">
          <Button
            label="New Course"
            icon="pi pi-plus"
            className="p-button-success"
            style={{ whiteSpace: 'nowrap', minWidth: 120, padding: '0.75rem 1.25rem' }}
          />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="card">
      <Toast ref={toast} />
      <ConfirmDialog />
      
      <DataTable
        ref={dt}
        value={filteredCourses}
        loading={loading}
        header={header}
        emptyMessage="No courses found."
        paginator
        rows={10}
        rowsPerPageOptions={[5, 10, 25, 50]}
        removableSort
        className="datatable-responsive"
      >
        <Column
          header="#"
          body={serialNumberBodyTemplate}
          style={{ minWidth: '60px', textAlign: 'center' }}
          frozen
        />
        <Column
          field="courseImg"
          header="Image"
          body={imageBodyTemplate}
          style={{ minWidth: '100px' }}
        />
        <Column
          field="title"
          header="Title"
          sortable
          body={titleBodyTemplate}
          style={{ minWidth: '200px' }}
          filter
          filterMatchMode="contains"
          filterField="title"
          filterValue={filters.title.value}
        />
        <Column
          field="sizeBytes"
          header="Size"
          sortable
          body={sizeBodyTemplate}
          sortFunction={(event) => {
            const data = event.data as Course[];
            const order = event.order as number;
            
            return data.sort((a, b) => {
              const getSize = (course: Course): number => {
                if (!course.sizeBytes) return 0;
                if (typeof course.sizeBytes === 'object' && course.sizeBytes.$numberLong) {
                  return parseInt(course.sizeBytes.$numberLong) || 0;
                }
                if (typeof course.sizeBytes === 'number') {
                  return course.sizeBytes;
                }
                return parseInt(String(course.sizeBytes)) || 0;
              };
              
              const sizeA = getSize(a);
              const sizeB = getSize(b);
              return (sizeA - sizeB) * order;
            });
          }}
          style={{ minWidth: '120px' }}
        />
        <Column
          field="courseDescription"
          header="Description"
          style={{ minWidth: '300px' }}
          body={descriptionBodyTemplate}
        />
        <Column
          field="sectionCount"
          header="Sections"
          sortable
          style={{ minWidth: '100px' }}
        />
        <Column
          field="totalVideos"
          header="Videos"
          sortable
          style={{ minWidth: '100px' }}
        />
        <Column
          field="isYouTube"
          header="Type"
          body={statusBodyTemplate}
          style={{ minWidth: '100px' }}
        />
        <Column
          header="Actions"
          body={actionsBodyTemplate}
          style={{ minWidth: '150px' }}
          alignHeader="center"
        />
      </DataTable>
    </div>
  );
}
