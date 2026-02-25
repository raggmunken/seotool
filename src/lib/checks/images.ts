import type { CheerioAPI } from 'cheerio';
import type { CheckResult } from '../types';

const CAT = 'Images';

export function analyzeImages($: CheerioAPI): CheckResult[] {
  const checks: CheckResult[] = [];

  const images = $('img');
  const totalImages = images.length;

  if (totalImages === 0) {
    checks.push({ name: 'Images Present', status: 'warning', message: 'No images found on the page.', tip: 'Add relevant images to make content more engaging. Pages with mixed formats (text + images) see 156% higher AI citation rates.', category: CAT, weight: 2, score: 1 });
    return checks;
  }

  // ── Alt attributes ──
  let missingAlt = 0;
  let emptyAlt = 0;
  let goodAlt = 0;
  images.each((_, el) => {
    const alt = $(el).attr('alt');
    if (alt === undefined) missingAlt++;
    else if (alt.trim() === '') emptyAlt++;
    else goodAlt++;
  });

  if (missingAlt > 0) {
    const pct = Math.round((missingAlt / totalImages) * 100);
    checks.push({ name: 'Image Alt Attributes', status: 'fail', message: `${missingAlt} of ${totalImages} images (${pct}%) missing alt attribute.`, tip: 'Add descriptive alt text to every image. This is critical for SEO, accessibility, and Bing which places significant importance on alt text.', category: CAT, weight: 8, score: Math.round(8 * (1 - missingAlt / totalImages)) });
  } else if (emptyAlt > totalImages * 0.5) {
    checks.push({ name: 'Image Alt Attributes', status: 'warning', message: `${emptyAlt} of ${totalImages} images have empty alt text.`, tip: 'Use descriptive, keyword-relevant alt text (max ~125 chars). Only decorative images should have empty alt="".', category: CAT, weight: 8, score: 4 });
  } else {
    checks.push({ name: 'Image Alt Attributes', status: 'pass', message: `All ${totalImages} images have alt attributes (${goodAlt} descriptive).`, category: CAT, weight: 8, score: 8 });
  }

  // ── Explicit dimensions (CLS prevention) ──
  let missingDimensions = 0;
  images.each((_, el) => {
    const hasWidth = $(el).attr('width') !== undefined;
    const hasHeight = $(el).attr('height') !== undefined;
    if (!hasWidth || !hasHeight) missingDimensions++;
  });

  if (missingDimensions > 0) {
    const pct = Math.round((missingDimensions / totalImages) * 100);
    checks.push({ name: 'Image Dimensions', status: 'warning', message: `${missingDimensions} of ${totalImages} images (${pct}%) missing width/height attributes.`, tip: 'Add explicit width and height attributes to all <img> tags. This prevents Cumulative Layout Shift (CLS) — a Core Web Vital ranking factor.', category: CAT, weight: 5, score: Math.round(5 * (1 - missingDimensions / totalImages)) });
  } else {
    checks.push({ name: 'Image Dimensions', status: 'pass', message: 'All images have explicit width/height attributes (good for CLS).', category: CAT, weight: 5, score: 5 });
  }

  // ── Next-gen image formats ──
  let modernFormats = 0;
  let legacyFormats = 0;
  images.each((_, el) => {
    const src = ($(el).attr('src') || '').toLowerCase();
    if (src.includes('.webp') || src.includes('.avif') || src.includes('.svg')) {
      modernFormats++;
    } else if (src.includes('.jpg') || src.includes('.jpeg') || src.includes('.png') || src.includes('.gif') || src.includes('.bmp')) {
      legacyFormats++;
    }
  });

  if (legacyFormats > 0 && modernFormats === 0) {
    checks.push({ name: 'Modern Image Formats', status: 'warning', message: `All ${legacyFormats} images use legacy formats (JPEG/PNG/GIF).`, tip: 'Convert images to WebP or AVIF for 25-50% smaller file sizes. Use <picture> element for format fallbacks.', category: CAT, weight: 4, score: 0 });
  } else if (modernFormats > 0 && legacyFormats > 0) {
    checks.push({ name: 'Modern Image Formats', status: 'warning', message: `${modernFormats} modern + ${legacyFormats} legacy format images. Convert remaining to WebP/AVIF.`, tip: 'Convert remaining JPEG/PNG images to WebP or AVIF for better performance.', category: CAT, weight: 4, score: 2 });
  } else if (modernFormats > 0) {
    checks.push({ name: 'Modern Image Formats', status: 'pass', message: `All images use modern formats (WebP/AVIF/SVG).`, category: CAT, weight: 4, score: 4 });
  }

  // ── Lazy loading ──
  const lazyImages = $('img[loading="lazy"]');
  if (totalImages > 3 && lazyImages.length === 0) {
    checks.push({ name: 'Image Lazy Loading', status: 'warning', message: `${totalImages} images found but none use lazy loading.`, tip: 'Add loading="lazy" to below-the-fold images. Keep above-fold images eager (or add fetchpriority="high" to the LCP image).', category: CAT, weight: 4, score: 0 });
  } else if (totalImages > 0) {
    checks.push({ name: 'Image Lazy Loading', status: 'pass', message: `${lazyImages.length} of ${totalImages} images use lazy loading.`, category: CAT, weight: 4, score: 4 });
  }

  // ── Responsive images (srcset) ──
  const hasSrcset = $('img[srcset]').length;
  const hasPicture = $('picture').length;
  if (totalImages > 3 && hasSrcset === 0 && hasPicture === 0) {
    checks.push({ name: 'Responsive Images', status: 'warning', message: 'No responsive images (srcset or <picture>) found.', tip: 'Use srcset and sizes attributes to serve appropriately sized images for each device. This improves LCP and reduces bandwidth.', category: CAT, weight: 3, score: 0 });
  } else if (hasSrcset > 0 || hasPicture > 0) {
    checks.push({ name: 'Responsive Images', status: 'pass', message: `${hasSrcset + hasPicture} responsive image(s) found.`, category: CAT, weight: 3, score: 3 });
  }

  // ── Descriptive file names ──
  let descriptiveNames = 0;
  images.each((_, el) => {
    const src = $(el).attr('src') || '';
    const filename = src.split('/').pop()?.split('?')[0] || '';
    if (filename && !/^(img|image|photo|pic|screenshot|untitled|banner|hero|\d+)/i.test(filename) && filename.length > 5) {
      descriptiveNames++;
    }
  });

  const nameRatio = totalImages > 0 ? descriptiveNames / totalImages : 0;
  if (nameRatio < 0.4) {
    checks.push({ name: 'Image File Names', status: 'warning', message: 'Many images have generic file names.', tip: 'Use descriptive, hyphen-separated file names (e.g., "blue-running-shoes.webp" instead of "IMG_1234.jpg"). File names are an SEO signal.', category: CAT, weight: 3, score: 1 });
  } else {
    checks.push({ name: 'Image File Names', status: 'pass', message: 'Most images have descriptive file names.', category: CAT, weight: 3, score: 3 });
  }

  return checks;
}
