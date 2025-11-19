import { useEffect, useState, useRef } from 'react';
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
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSave(editValue);
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  const handleBlur = () => {
    // Small delay to allow click events to register
    setTimeout(() => {
      onCancel();
    }, 100);
  };

  if (multiline) {
    return (
      <textarea
        ref={inputRef as React.RefObject<HTMLTextAreaElement>}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={placeholder}
        className="w-full p-2 border-1 surface-border border-round text-sm resize-none"
        rows={3}
      />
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
  const { user } = useAuth(); // Will fix later

  useEffect(() => {

console.log("In Bookmarks");
    const loadBookmarks = async () => {
      //if (!courseId || !user?._id) {
      if (!courseId) {
        setBookmarks([]);
        setLoading(false);
        return;
      }
console.log("In Bookmarks 2");
      try {
        setLoading(true);
        setError(null);
        console.log('Here'); 
        const bookmarksData = await courseService.getCourseBookmarks(courseId, user._id);
        
        // Sort by position or creation date
        const sortedBookmarks = bookmarksData.sort((a, b) => {
          if (a.position !== undefined && b.position !== undefined) {
            return a.position - b.position;
          }
          return new Date(a.createdAt?.$date || 0).getTime() - new Date(b.createdAt?.$date || 0).getTime();
        });
        
        setBookmarks(sortedBookmarks);
      } catch (err) {
        console.error('Error loading bookmarks:', err);
        setError('Failed to load bookmarks.');
      } finally {
        setLoading(false);
      }
    };

    loadBookmarks();
  }, [courseId, user?._id]);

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
      {/* Active Bookmarks */}
      <div>
        <h4 className="font-semibold text-lg text-900 mb-3">Active Bookmarks</h4>
        <div className="flex flex-column gap-3">
          {bookmarks
            .filter(bookmark => bookmark.isActive)
            .map((bookmark) => (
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

      {/* Inactive Bookmarks */}
      {bookmarks.some(bookmark => !bookmark.isActive) && (
        <div>
          <h4 className="font-semibold text-lg text-900 mb-3">Inactive Bookmarks</h4>
          <div className="flex flex-column gap-3">
            {bookmarks
              .filter(bookmark => !bookmark.isActive)
              .map((bookmark) => (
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
      )}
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
    <div className={`border-round border-1 surface-border p-4 transition-all transition-duration-200 ${
      bookmark.isActive ? 'bg-white' : 'bg-gray-50 opacity-60'
    }`}>
      {/* Header */}
      <div className="flex align-items-center justify-content-between mb-3">
        <div className="flex align-items-center gap-2">
          <i className={`pi pi-bookmark ${bookmark.isActive ? 'text-primary-500' : 'text-color-secondary'}`}></i>
          <span className="text-xs text-color-secondary">
            Created: {formatDate(bookmark.createdAt)}
          </span>
        </div>
        
        <div className="flex align-items-center gap-1">
          {/* Toggle Active/Inactive */}
          <button
            onClick={() => onToggleActive(bookmark._id, bookmark.isActive)}
            className={`p-button p-component p-button-text p-button-plain p-button-sm ${
              bookmark.isActive ? 'text-green-500' : 'text-color-secondary'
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

      {/* Title */}
      <div className="mb-3">
        <div className="text-sm text-color-secondary mb-1">Title</div>
        {isEditing && editField === 'title' ? (
          <InlineEditField
            value={bookmark.title}
            onSave={(value) => onEditSave(bookmark._id, 'title', value)}
            onCancel={onEditCancel}
            placeholder="Enter bookmark title..."
          />
        ) : (
          <div 
            className="font-semibold text-900 cursor-pointer hover:text-primary-600 transition-colors"
            onClick={() => onEditStart(bookmark._id, 'title')}
            title="Click to edit title"
          >
            {bookmark.title}
            <i className="pi pi-pencil ml-2 text-xs text-color-secondary"></i>
          </div>
        )}
      </div>

      {/* Notes */}
      <div>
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
            className={`text-900 cursor-pointer hover:text-primary-600 transition-colors ${
              !bookmark.notes ? 'text-color-secondary italic' : ''
            }`}
            onClick={() => onEditStart(bookmark._id, 'notes')}
            title="Click to edit notes"
          >
            {bookmark.notes || 'No notes added...'}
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
};