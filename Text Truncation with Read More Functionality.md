# Text Truncation with Read More Functionality

This guide explains how to implement the text truncation with "Read more" functionality on any page in the application.

## Overview

The functionality allows you to:
- Display a truncated preview of text (default: 5 lines)
- Show a "Read more" link when text exceeds the limit
- Automatically scroll to a specific section when "Read more" is clicked
- Switch tabs if needed

## Helper Functions

All utility functions are available in `@/utils/htmlHelper.ts`:

### Core Functions

```typescript
import { 
  htmlToPlainBulletText, 
  getTextPreview, 
  shouldShowReadMore, 
  scrollToSectionWithDelay 
} from '@/utils/htmlHelper';
```

#### `htmlToPlainBulletText(html: string): string`
Converts HTML to plain text with bullet points preserved.

#### `getTextPreview(text: string, maxLines: number = 5): string`
Returns text truncated to specified number of lines.

#### `shouldShowReadMore(text: string, maxLines: number = 5): boolean`
Checks if text should show "Read more" link.

#### `scrollToSectionWithDelay(sectionId: string, delay: number = 100): void`
Scrolls to section with optional delay (useful for tab switching).

## Implementation Steps

### Step 1: Import Required Functions

```typescript
import { 
  htmlToPlainBulletText, 
  getTextPreview, 
  shouldShowReadMore, 
  scrollToSectionWithDelay 
} from '@/utils/htmlHelper';
```

### Step 2: Set Up State Variables

```typescript
const [activeTab, setActiveTab] = useState<'tab1' | 'tab2'>('tab1');
const [showFullDescription, setShowFullDescription] = useState(false);
```

### Step 3: Create Handler Functions

```typescript
const handleReadMore = () => {
  setActiveTab('target-tab'); // Switch to target tab if needed
  scrollToSectionWithDelay('target-section-id');
};

const getDescriptionPreview = () => {
  const plainText = htmlToPlainBulletText(yourHtmlContent);
  return getTextPreview(plainText, 5); // 5 lines by default
};

const getShouldShowReadMore = () => {
  const plainText = htmlToPlainBulletText(yourHtmlContent);
  return shouldShowReadMore(plainText, 5);
};
```

### Step 4: Implement in JSX

```tsx
<div className="mb-4">
  <div
    className="text-color-secondary line-height-3 text-base"
    style={{ 
      whiteSpace: 'pre-line',
      maxHeight: showFullDescription ? 'none' : '7.5rem', // ~5 lines
      overflow: 'hidden'
    }}
  >
    {showFullDescription 
      ? htmlToPlainBulletText(yourHtmlContent)
      : getDescriptionPreview()
    }
  </div>
  {getShouldShowReadMore() && !showFullDescription && (
    <button
      onClick={handleReadMore}
      className="p-button p-component p-button-text p-button-primary mt-2"
    >
      <span className="p-button-label">Read more</span>
      <i className="pi pi-arrow-down ml-2"></i>
    </button>
  )}
</div>
```

### Step 5: Add Target Section ID

Add `id="target-section-id"` to the element you want to scroll to:

```tsx
<div className="card" id="target-section-id">
  {/* Full content here */}
</div>
```

## Example Usage on Different Pages

### For Course Cards

```typescript
// In CourseCard component
const courseDescription = getTextPreview(
  htmlToPlainBulletText(course.courseDescription), 
  3 // Show only 3 lines for cards
);
```

### For Blog Posts

```typescript
// In BlogPost component
const postExcerpt = getTextPreview(
  stripHtmlTags(blogPost.content),
  4 // Show 4 lines for blog excerpts
);
```

## Customization Options

### Change Number of Lines

```typescript
// Show 3 lines instead of 5
const preview = getTextPreview(text, 3);
const showMore = shouldShowReadMore(text, 3);
```

### Custom Scroll Behavior

```typescript
const handleReadMore = () => {
  setActiveTab('overview');
  scrollToSectionWithDelay('content-section', 200); // 200ms delay
};
```

### Without Tab Switching

```typescript
const handleReadMore = () => {
  setShowFullDescription(true);
  // Or simply scroll to section without tab change
  scrollToSection('full-content-section');
};
```

## Best Practices

1. **Consistent Line Height**: Use `line-height-3` for consistent line spacing
2. **Accessible Buttons**: Include proper ARIA labels if needed
3. **Performance**: Use the helper functions to avoid code duplication
4. **Mobile Responsive**: Test on different screen sizes
5. **Fallback**: Always handle empty or null content gracefully

## File Location

- Helper functions: `utils/htmlHelper.ts`
- Example implementation: `app/course/[courseId]/page.tsx`

This implementation provides a reusable, maintainable solution for text truncation across your application.

## Complete Example Implementation

```typescript
'use client';
import { useState } from 'react';
import { 
  htmlToPlainBulletText, 
  getTextPreview, 
  shouldShowReadMore, 
  scrollToSectionWithDelay 
} from '@/utils/htmlHelper';

export default function ExampleComponent() {
  const [activeTab, setActiveTab] = useState<'overview' | 'details'>('overview');
  const [showFullText, setShowFullText] = useState(false);
  
  const htmlContent = `<p>Your HTML content here with <strong>formatting</strong> and lists:</p><ul><li>Item 1</li><li>Item 2</li></ul>`;

  const handleReadMore = () => {
    setActiveTab('details');
    scrollToSectionWithDelay('details-section');
  };

  const getTextPreview = () => {
    const plainText = htmlToPlainBulletText(htmlContent);
    return getTextPreview(plainText, 5);
  };

  const shouldShowReadMore = () => {
    const plainText = htmlToPlainBulletText(htmlContent);
    return shouldShowReadMore(plainText, 5);
  };

  return (
    <div>
      {/* Preview Section */}
      <div className="mb-4">
        <div
          className="text-color-secondary line-height-3 text-base"
          style={{ 
            whiteSpace: 'pre-line',
            maxHeight: showFullText ? 'none' : '7.5rem',
            overflow: 'hidden'
          }}
        >
          {showFullText 
            ? htmlToPlainBulletText(htmlContent)
            : getTextPreview()
          }
        </div>
        {shouldShowReadMore() && !showFullText && (
          <button
            onClick={handleReadMore}
            className="p-button p-component p-button-text p-button-primary mt-2"
          >
            <span className="p-button-label">Read more</span>
            <i className="pi pi-arrow-down ml-2"></i>
          </button>
        )}
      </div>

      {/* Target Section */}
      {activeTab === 'details' && (
        <div className="card" id="details-section">
          <h3>Full Details</h3>
          <div dangerouslySetInnerHTML={{ __html: htmlContent }} />
        </div>
      )}
    </div>
  );
}
```