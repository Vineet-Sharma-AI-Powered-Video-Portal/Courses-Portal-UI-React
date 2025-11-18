function htmlToPlainBulletText(html: string): string {
  if (!html) return '';
  // Replace <li> and </li> with newlines and bullets
  let text = html.replace(/<li\s*>/gi, '\n• ').replace(/<\/li>/gi, '').replace(/<ul>|<\/ul>|<ol>|<\/ol>/gi, '');
  // Remove all other tags
  text = text.replace(/<[^>]*>/g, '');
  // Convert HTML entities to space (minimalistic)
  text = text.replace(/&nbsp;/g, ' ').replace(/&[^;]+;/g, ' ');
  return text.trim();
}