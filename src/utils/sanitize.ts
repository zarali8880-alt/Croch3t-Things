/**
 * Input sanitization & validation utilities for customer forms and image uploads.
 */
export const sanitizeText = (value: string, maxLength = 500): string =>
  value
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);

export const sanitizeMultilineText = (value: string, maxLength = 1500): string =>
  value
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);

export const isValidPhone = (phone: string): boolean => {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  return /^(\+?88)?01[3-9]\d{8}$|^\+?\d{7,15}$/.test(cleaned);
};

export const isValidEmail = (email: string): boolean => {
  if (!email.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const validateImageUpload = (
  file: File
): { valid: boolean; errorKey?: 'invalidType' | 'tooLarge' } => {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { valid: false, errorKey: 'invalidType' };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return { valid: false, errorKey: 'tooLarge' };
  }
  return { valid: true };
};
