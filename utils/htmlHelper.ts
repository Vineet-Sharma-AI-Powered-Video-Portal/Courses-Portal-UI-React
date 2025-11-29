/**
 * HTML and Text Utilities
 * Collection of helper functions for HTML manipulation and text processing
 */

/**
 * Convert HTML to plain text with bullet points
 */
export function htmlToPlainBulletText(html: string): string {
  if (!html) return '';
  // Replace <li> and </li> with newlines and bullets
  let text = html.replace(/<li\s*>/gi, '\n• ').replace(/<\/li>/gi, '').replace(/<ul>|<\/ul>|<ol>|<\/ol>/gi, '');
  // Remove all other tags
  text = text.replace(/<[^>]*>/g, '');
  // Convert HTML entities to space (minimalistic)
  text = text.replace(/&nbsp;/g, ' ').replace(/&[^;]+;/g, ' ');
  return text.trim();
}

/**
 * Truncate text to a specific number of lines
 */
export function truncateToLines(text: string, maxLines: number = 5): string {
  if (!text) return '';
  const lines = text.split('\n');
  if (lines.length <= maxLines) return text;
  
  return lines.slice(0, maxLines).join('\n');
}

/**
 * Check if text should show "Read more" link based on line count
 */
export function shouldShowReadMore(text: string, maxLines: number = 5): boolean {
  if (!text) return false;
  const lines = text.split('\n');
  return lines.length > maxLines;
}

/**
 * Get preview text truncated to specified number of lines
 */
export function getTextPreview(text: string, maxLines: number = 5): string {
  if (!text) return '';
  return truncateToLines(text, maxLines);
}

/**
 * Scroll to a specific section on the page
 */
export function scrollToSection(sectionId: string, behavior: ScrollBehavior = 'smooth'): void {
  const section = document.getElementById(sectionId);
  if (section) {
    section.scrollIntoView({ behavior });
  }
}

/**
 * Scroll to section after a delay (useful when switching tabs)
 */
export function scrollToSectionWithDelay(sectionId: string, delay: number = 100, behavior: ScrollBehavior = 'smooth'): void {
  setTimeout(() => {
    scrollToSection(sectionId, behavior);
  }, delay);
}

/**
 * Strip HTML tags from text
 */
export function stripHtmlTags(html: string): string {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, '');
}

/**
 * Get word count from text
 */
export function getWordCount(text: string): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).length;
}

/**
 * Get character count from text
 */
export function getCharacterCount(text: string): number {
  if (!text) return 0;
  return text.length;
}