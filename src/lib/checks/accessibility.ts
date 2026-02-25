import type { CheerioAPI } from 'cheerio';
import type { CheckResult } from '../types';

const CAT = 'Accessibility';

export function analyzeAccessibility($: CheerioAPI): CheckResult[] {
  const checks: CheckResult[] = [];

  // ── Skip navigation ──
  const skipLink = $('a[href="#main"], a[href="#content"], a[href="#main-content"], .skip-link, .skip-nav, [class*="skip-to"]');
  if (skipLink.length > 0) {
    checks.push({ name: 'Skip Navigation', status: 'pass', message: 'Skip navigation link found.', category: CAT, weight: 3, score: 3 });
  } else {
    checks.push({ name: 'Skip Navigation', status: 'warning', message: 'No skip navigation link found.', tip: 'Add a "Skip to main content" link as the first focusable element. It helps keyboard and screen reader users navigate efficiently.', category: CAT, weight: 3, score: 0 });
  }

  // ── Form labels ──
  const inputs = $('input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]), textarea, select');
  let unlabeledInputs = 0;
  inputs.each((_, el) => {
    const id = $(el).attr('id');
    const ariaLabel = $(el).attr('aria-label');
    const ariaLabelledBy = $(el).attr('aria-labelledby');
    const placeholder = $(el).attr('placeholder');
    const hasLabel = id && $(`label[for="${id}"]`).length > 0;
    const wrappedInLabel = $(el).closest('label').length > 0;

    if (!hasLabel && !wrappedInLabel && !ariaLabel && !ariaLabelledBy) {
      unlabeledInputs++;
    }
  });

  if (inputs.length > 0) {
    if (unlabeledInputs > 0) {
      checks.push({ name: 'Form Labels', status: 'warning', message: `${unlabeledInputs} of ${inputs.length} form input(s) missing proper labels.`, tip: 'Every form input needs a <label for="..."> or aria-label. Unlabeled inputs are inaccessible to screen readers and fail WCAG compliance.', category: CAT, weight: 4, score: Math.round(4 * (1 - unlabeledInputs / inputs.length)) });
    } else {
      checks.push({ name: 'Form Labels', status: 'pass', message: `All ${inputs.length} form input(s) have proper labels.`, category: CAT, weight: 4, score: 4 });
    }
  }

  // ── ARIA landmarks ──
  const hasAriaLandmarks = $('[role="main"], [role="navigation"], [role="banner"], [role="contentinfo"], main, nav, header, footer').length;
  if (hasAriaLandmarks >= 2) {
    checks.push({ name: 'ARIA Landmarks', status: 'pass', message: `${hasAriaLandmarks} landmark region(s) found.`, category: CAT, weight: 3, score: 3 });
  } else {
    checks.push({ name: 'ARIA Landmarks', status: 'warning', message: 'Few or no ARIA landmarks found.', tip: 'Use semantic HTML (<main>, <nav>, <header>, <footer>) or ARIA role attributes. Landmarks help screen reader users navigate your page sections.', category: CAT, weight: 3, score: hasAriaLandmarks > 0 ? 1 : 0 });
  }

  // ── Button accessibility ──
  const buttons = $('button, [role="button"], input[type="submit"], input[type="button"]');
  let unlabeledButtons = 0;
  buttons.each((_, el) => {
    const text = $(el).text().trim();
    const ariaLabel = $(el).attr('aria-label');
    const title = $(el).attr('title');
    const value = $(el).attr('value');
    if (!text && !ariaLabel && !title && !value) unlabeledButtons++;
  });

  if (unlabeledButtons > 0) {
    checks.push({ name: 'Button Labels', status: 'warning', message: `${unlabeledButtons} button(s) missing accessible text.`, tip: 'Add text content, aria-label, or title to all buttons so screen readers can announce their purpose.', category: CAT, weight: 3, score: 1 });
  } else if (buttons.length > 0) {
    checks.push({ name: 'Button Labels', status: 'pass', message: `All ${buttons.length} button(s) have accessible labels.`, category: CAT, weight: 3, score: 3 });
  }

  // ── Tabindex misuse ──
  const positiveTabindex = $('[tabindex]').filter((_, el) => {
    const val = parseInt($(el).attr('tabindex') || '0');
    return val > 0;
  }).length;
  if (positiveTabindex > 0) {
    checks.push({ name: 'Tabindex Usage', status: 'warning', message: `${positiveTabindex} element(s) with positive tabindex — disrupts natural tab order.`, tip: 'Remove positive tabindex values. Use tabindex="0" to add elements to natural order or tabindex="-1" for programmatic focus only.', category: CAT, weight: 2, score: 0 });
  }

  // ── Image alt (accessibility perspective) ──
  const imagesWithoutAlt = $('img:not([alt])').length;
  const decorativeImagesOk = $('img[alt=""]').length;
  const totalImages = $('img').length;
  if (totalImages > 0 && imagesWithoutAlt === 0) {
    checks.push({ name: 'Image Accessibility', status: 'pass', message: `All ${totalImages} images have alt attributes (${decorativeImagesOk} decorative).`, category: CAT, weight: 4, score: 4 });
  } else if (imagesWithoutAlt > 0) {
    checks.push({ name: 'Image Accessibility', status: 'fail', message: `${imagesWithoutAlt} image(s) completely missing alt attribute.`, tip: 'Add alt="description" for informational images, alt="" for decorative ones. Missing alt attributes fail WCAG 1.1.1 and hurt screen reader users.', category: CAT, weight: 4, score: 0 });
  }

  // ── Document outline / heading accessibility ──
  const h1Count = $('h1').length;
  if (h1Count === 0) {
    checks.push({ name: 'Page Heading', status: 'warning', message: 'No H1 heading for page identification.', tip: 'Screen readers use H1 as the page title. Every page should have exactly one H1 that describes the page purpose.', category: CAT, weight: 3, score: 0 });
  } else {
    checks.push({ name: 'Page Heading', status: 'pass', message: 'Page has an H1 heading for identification.', category: CAT, weight: 3, score: 3 });
  }

  // ── Link purpose distinguishable ──
  const links = $('a[href]');
  let ambiguousLinks = 0;
  links.each((_, el) => {
    const text = $(el).text().trim().toLowerCase();
    if (/^(click here|here|more|link|read more|this)$/.test(text) && !$(el).attr('aria-label')) {
      ambiguousLinks++;
    }
  });

  if (ambiguousLinks > 0) {
    checks.push({ name: 'Link Purpose', status: 'warning', message: `${ambiguousLinks} link(s) with ambiguous text ("click here", "read more").`, tip: 'Make link text descriptive of the destination. Screen readers often navigate by link list, so "click here" is meaningless out of context.', category: CAT, weight: 3, score: 1 });
  } else if (links.length > 0) {
    checks.push({ name: 'Link Purpose', status: 'pass', message: 'All links have descriptive, distinguishable text.', category: CAT, weight: 3, score: 3 });
  }

  // ── Video/media accessibility ──
  const videos = $('video');
  if (videos.length > 0) {
    const hasTrack = $('video track').length > 0;
    if (hasTrack) {
      checks.push({ name: 'Video Captions', status: 'pass', message: 'Video elements include caption tracks.', category: CAT, weight: 3, score: 3 });
    } else {
      checks.push({ name: 'Video Captions', status: 'warning', message: `${videos.length} video(s) without caption tracks.`, tip: 'Add <track kind="captions"> to all videos. Captions are required for WCAG compliance and provide indexable text content for SEO.', category: CAT, weight: 3, score: 0 });
    }
  }

  // ── Interstitial / popup detection ──
  const interstitialSelectors = [
    '[class*="popup"]', '[id*="popup"]',
    '[class*="modal"]', '[id*="modal"]',
    '[class*="overlay"]', '[id*="overlay"]',
    '[class*="interstitial"]', '[id*="interstitial"]',
    '[class*="lightbox"]', '[id*="lightbox"]',
    '[class*="newsletter-popup"]', '[class*="exit-intent"]',
    '[class*="subscribe-modal"]',
  ];

  const popupElements = $(interstitialSelectors.join(', ')).filter((_, el) => {
    const style = $(el).attr('style') || '';
    const cls = ($(el).attr('class') || '').toLowerCase();
    const isHidden = style.includes('display: none') || style.includes('display:none') || cls.includes('hidden');
    return !isHidden;
  });

  if (popupElements.length > 0) {
    checks.push({ name: 'Interstitials / Popups', status: 'warning', message: `${popupElements.length} potential popup/interstitial element(s) detected.`, tip: 'Google penalizes intrusive interstitials on mobile since 2017. Avoid full-screen popups that block content. Use small banners or inline CTAs instead.', category: CAT, weight: 3, score: 1 });
  } else {
    checks.push({ name: 'Interstitials / Popups', status: 'pass', message: 'No intrusive interstitial elements detected.', category: CAT, weight: 3, score: 3 });
  }

  return checks;
}
