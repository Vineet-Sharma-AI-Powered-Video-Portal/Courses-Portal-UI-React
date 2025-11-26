import { useEffect, useState, useRef, useMemo } from 'react';
import { SectionBookmark } from '@/types/course';
import { courseService } from '@/services/courseService';
import { useAuth } from '@/context/AuthContext';

interface CourseBookmarksProps {
  courseId: string;
}

interface InlineEditFieldProps {
  value: string;
  onSave: (value: string) => void;
  onCancel: () => void;
  placeholder?: string;
  multiline?: boolean;
}

const InlineEditField = ({ value, onSave, onCancel, placeholder = '', multiline = false }: InlineEditFieldProps) => {
  const [editValue, setEditValue] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
      if (multiline) {
        (inputRef.current as HTMLTextAreaElement).select();
      }
    }
  }, [multiline]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !multiline) {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      onCancel();
    }
    // Allow Shift+Enter for new lines in multiline mode
  };

  const handleSave = () => {
    // Preserve all whitespace and line breaks
    onSave(editValue);
  };

  const handleBlur = () => {
    setTimeout(() => {
      handleSave();
    }, 100);
  };

  if (multiline) {
    return (
      <div className="relative">
        <textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={placeholder}
          className="w-full p-2 border-1 surface-border border-round text-sm resize-none whitespace-pre-wrap"
          rows={4}
          style={{ minHeight: '80px' }}
        />
        <div className="flex gap-2 mt-2">
          <button
            onClick={handleSave}
            className="p-button p-component p-button-sm p-button-success"
          >
            <i className="pi pi-check mr-1"></i>
            Save
          </button>
          <button
            onClick={onCancel}
            className="p-button p-component p-button-sm p-button-outlined p-button-secondary"
          >
            <i className="pi pi-times mr-1"></i>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <input
      ref={inputRef as React.RefObject<HTMLInputElement>}
      type="text"
      value={editValue}
      onChange={(e) => setEditValue(e.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      placeholder={placeholder}
      className="w-full p-2 border-1 surface-border border-round text-sm"
    />
  );
};

export default function CourseBookmarks({ courseId }: CourseBookmarksProps) {
  const [bookmarks, setBookmarks] = useState<SectionBookmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editField, setEditField] = useState<'title' | 'notes' | null>(null);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  // const { user } = useAuth(); // Will Fix Later
  const { token, isAuthenticated, user, setToken, setUser } = useAuth();

  useEffect(() => {
    const loadBookmarks = async () => {
      let userId = user?._id //'691c7c20cd9a938e4f8b1592';
      if (!courseId) {
        setBookmarks([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const bookmarksData = await courseService.getCourseBookmarks(courseId, userId);
        setBookmarks(bookmarksData);
      } catch (err) {
        console.error('Error loading bookmarks:', err);
        setError('Failed to load bookmarks.');
      } finally {
        setLoading(false);
      }
    };

    loadBookmarks();
  }, [courseId]);

  // Use useMemo to sort bookmarks efficiently
  const sortedBookmarks = useMemo(() => {
    return [...bookmarks].sort((a, b) => {
      const getDate = (bookmark: SectionBookmark): Date => {
        const dateStr = typeof bookmark.updatedAt === 'string'
          ? bookmark.updatedAt
          : bookmark.updatedAt?.$date;
        return new Date(dateStr || 0);
      };

      const dateA = getDate(a);
      const dateB = getDate(b);

      if (sortOrder === 'newest') {
        return dateB.getTime() - dateA.getTime(); // Newest first
      } else {
        return dateA.getTime() - dateB.getTime(); // Oldest first
      }
    });
  }, [bookmarks, sortOrder]);

  const handleSortToggle = () => {
    setSortOrder(current => current === 'newest' ? 'oldest' : 'newest');
  };

  const handleEditStart = (bookmarkId: string, field: 'title' | 'notes') => {
    setEditingId(bookmarkId);
    setEditField(field);
  };

  const handleEditSave = async (bookmarkId: string, field: 'title' | 'notes', value: string) => {
    try {
      const updatedBookmark = await courseService.updateBookmark(bookmarkId, { [field]: value });

      setBookmarks(prev =>
        prev.map(bookmark =>
          bookmark._id === bookmarkId ? updatedBookmark : bookmark
        )
      );

      setEditingId(null);
      setEditField(null);
    } catch (err) {
      console.error('Error updating bookmark:', err);
      setError('Failed to update bookmark.');
    }
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditField(null);
  };

  const handleToggleActive = async (bookmarkId: string, currentActive: boolean) => {
    try {
      const updatedBookmark = await courseService.toggleBookmarkActive(bookmarkId, !currentActive);

      setBookmarks(prev =>
        prev.map(bookmark =>
          bookmark._id === bookmarkId ? updatedBookmark : bookmark
        )
      );
    } catch (err) {
      console.error('Error toggling bookmark:', err);
      setError('Failed to update bookmark status.');
    }
  };

  const handleDelete = async (bookmarkId: string) => {
    if (!confirm('Are you sure you want to delete this bookmark?')) {
      return;
    }

    try {
      await courseService.deleteBookmark(bookmarkId);
      setBookmarks(prev => prev.filter(bookmark => bookmark._id !== bookmarkId));
    } catch (err) {
      console.error('Error deleting bookmark:', err);
      setError('Failed to delete bookmark.');
    }
  };

  const formatDate = (dateString: string | { $date: string }): string => {
    try {
      const date = typeof dateString === 'string' ? dateString : dateString.$date;
      return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Unknown date';
    }
  };

  // Calculate counts from sorted bookmarks
  const activeCount = sortedBookmarks.filter(bookmark => bookmark.isActive).length;
  const totalCount = sortedBookmarks.length;

  if (loading) {
    return (
      <div className="flex align-items-center justify-content-center min-h-10rem">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 border-round border-1 surface-border border-red-300 bg-red-50">
        <div className="text-red-800">{error}</div>
        <button
          onClick={() => window.location.reload()}
          className="p-button p-component p-button-outlined p-button-danger mt-2"
        >
          <span className="p-button-label">Retry</span>
        </button>
      </div>
    );
  }

  if (bookmarks.length === 0) {
    return (
      <div className="text-center py-8">
        <i className="pi pi-bookmark text-6xl text-color-secondary mb-4"></i>
        <p className="text-color-secondary m-0">No bookmarks yet for this course.</p>
        <p className="text-sm text-color-secondary mt-2">Bookmark videos while watching to see them here.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-column gap-4">
      {/* Sorting Header */}
      <div className="flex align-items-center justify-content-between">
        <h4 className="font-semibold text-lg text-900 m-0">
          Active Bookmarks ({activeCount} of {totalCount})
        </h4>
        <button
          onClick={handleSortToggle}
          className="p-button p-component p-button-text p-button-plain p-button-sm flex align-items-center gap-2"
          title={`Sort by date: ${sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}`}
        >
          <i className={`pi ${sortOrder === 'newest' ? 'pi-sort-amount-down' : 'pi-sort-amount-up'}`}></i>
          <span className="text-sm">
            {sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}
          </span>
        </button>
      </div>

      {/* All Bookmarks in single list - using sortedBookmarks */}
      <div className="flex flex-column gap-3">
        {sortedBookmarks.map((bookmark) => (
          <BookmarkCard
            key={bookmark._id}
            bookmark={bookmark}
            isEditing={editingId === bookmark._id}
            editField={editField}
            onEditStart={handleEditStart}
            onEditSave={handleEditSave}
            onEditCancel={handleEditCancel}
            onToggleActive={handleToggleActive}
            onDelete={handleDelete}
            formatDate={formatDate}
          />
        ))}
      </div>
    </div>
  );
}

interface BookmarkCardProps {
  bookmark: SectionBookmark;
  isEditing: boolean;
  editField: 'title' | 'notes' | null;
  onEditStart: (bookmarkId: string, field: 'title' | 'notes') => void;
  onEditSave: (bookmarkId: string, field: 'title' | 'notes', value: string) => void;
  onEditCancel: () => void;
  onToggleActive: (bookmarkId: string, currentActive: boolean) => void;
  onDelete: (bookmarkId: string) => void;
  formatDate: (date: string | { $date: string }) => string;
}

const BookmarkCard = ({
  bookmark,
  isEditing,
  editField,
  onEditStart,
  onEditSave,
  onEditCancel,
  onToggleActive,
  onDelete,
  formatDate
}: BookmarkCardProps) => {
  return (
    <div className={`border-round border-1 surface-border p-4 transition-all transition-duration-200 ${bookmark.isActive ? 'bg-white' : 'bg-gray-50 opacity-60'
      }`}>
      {/* Header - Modified layout */}
      <div className="flex align-items-center justify-content-between mb-3">
        <div className="flex align-items-center gap-3 flex-1">
          {/* Bookmark icon - YELLOW only for active bookmarks */}
          <i
            className={`pi pi-bookmark text-xl ${bookmark.isActive ? 'text-yellow-500' : 'text-color-secondary'
              }`}
            title={bookmark.isActive ? 'Active bookmark' : 'Inactive bookmark'}
          ></i>

          {/* Title section with inline editing */}
          <div className="flex-1">
            {isEditing && editField === 'title' ? (
              <InlineEditField
                value={bookmark.title}
                onSave={(value) => onEditSave(bookmark._id, 'title', value)}
                onCancel={onEditCancel}
                placeholder="Enter bookmark title..."
              />
            ) : (
              <div className="flex align-items-center gap-3 flex-wrap">
                <div
                  className="font-semibold text-900 cursor-pointer hover:text-primary-600 transition-colors"
                  onClick={() => onEditStart(bookmark._id, 'title')}
                  title="Click to edit title"
                >
                  {bookmark.title}
                </div>

                {/* Create Datetime with calendar icon */}
                <div className="flex align-items-center gap-1 text-xs text-color-secondary">
                  <i className="pi pi-calendar text-xs"></i>
                  <span>{formatDate(bookmark.createdAt)}</span>
                  <strong>Last Update : </strong> <span>{formatDate(bookmark.updatedAt)}</span>
                </div>

                {/* Edit pencil icon */}
                <i
                  className="pi pi-pencil text-xs text-color-secondary cursor-pointer hover:text-primary-600"
                  onClick={() => onEditStart(bookmark._id, 'title')}
                  title="Edit title"
                ></i>
              </div>
            )}
          </div>
        </div>

        {/* Action buttons - Delete and Toggle Active */}
        <div className="flex align-items-center gap-1">
          {/* Toggle Active/Inactive */}
          <button
            onClick={() => onToggleActive(bookmark._id, bookmark.isActive)}
            className={`p-button p-component p-button-text p-button-plain p-button-sm ${bookmark.isActive ? 'text-green-500' : 'text-color-secondary'
              }`}
            title={bookmark.isActive ? 'Disable bookmark' : 'Enable bookmark'}
          >
            <i className={`pi ${bookmark.isActive ? 'pi-eye' : 'pi-eye-slash'}`}></i>
          </button>

          {/* Delete */}
          <button
            onClick={() => onDelete(bookmark._id)}
            className="p-button p-component p-button-text p-button-plain p-button-sm text-red-500 hover:text-red-700"
            title="Delete bookmark"
          >
            <i className="pi pi-trash"></i>
          </button>
        </div>
      </div>

{/* In the BookmarkCard component, update the notes display section: */}

      {/* Notes Section */}
      <div className="mb-3">
        <div className="text-sm text-color-secondary mb-1">Notes</div>
        {isEditing && editField === 'notes' ? (
          <InlineEditField
            value={bookmark.notes || ''}
            onSave={(value) => onEditSave(bookmark._id, 'notes', value)}
            onCancel={onEditCancel}
            placeholder="Add your notes..."
            multiline={true}
          />
        ) : (
          <div
            className={`text-900 cursor-pointer hover:text-primary-600 transition-colors p-2 border-round hover:surface-100 whitespace-pre-wrap min-h-8 ${!bookmark.notes ? 'text-color-secondary italic' : ''
              }`}
            onClick={() => onEditStart(bookmark._id, 'notes')}
            title="Click to edit notes"
            style={{ lineHeight: '1.5' }}
          >
            {bookmark.notes ? (
              // Render with preserved line breaks
              bookmark.notes.split('\n').map((line, index) => (
                <div key={index}>
                  {line}
                  {index < bookmark.notes.split('\n').length - 1 && <br />}
                </div>
              ))
            ) : (
              'No notes added...'
            )}
            <i className="pi pi-pencil ml-2 text-xs text-color-secondary"></i>
          </div>
        )}
      </div>

      {/* Tags */}
      {bookmark.tags && bookmark.tags.length > 0 && (
        <div className="mt-3">
          <div className="flex flex-wrap gap-1">
            {bookmark.tags.map((tag, index) => (
              <span
                key={index}
                className="bg-primary-100 text-primary-700 text-xs px-2 py-1 border-round"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}