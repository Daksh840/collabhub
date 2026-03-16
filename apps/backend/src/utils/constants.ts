/**
 * Application-wide constants.
 */

/** Platform commission rate (percentage taken from each payment) */
export const PLATFORM_FEE_PERCENT = 10;

/** Maximum file upload size in bytes (10 MB) */
export const MAX_UPLOAD_SIZE_BYTES = 10 * 1024 * 1024;

/** Supported image MIME types for uploads */
export const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Default pagination page size */
export const DEFAULT_PAGE_SIZE = 20;

/** Maximum pagination page size */
export const MAX_PAGE_SIZE = 100;

/** AI matching — minimum score threshold to surface a match */
export const AI_MATCH_SCORE_THRESHOLD = 60;

/** API versioning prefix */
export const API_PREFIX = '/api/v1';
