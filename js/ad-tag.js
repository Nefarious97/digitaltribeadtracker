/**
 * AD PULSE - ASYNCHRONOUS AD TAG LOADER
 * Automatically detects script tag attributes and dynamically embeds iframe ad.
 */
(function () {
  const currentScript = document.currentScript || (function () {
    const scripts = document.getElementsByTagName('script');
    return scripts[scripts.length - 1];
  })();

  if (!currentScript) return;

  const adId = currentScript.getAttribute('data-ad-id') || 'AD-301';
  const width = currentScript.getAttribute('data-width') || '300';
  const height = currentScript.getAttribute('data-height') || '250';
  const serverHost = currentScript.src.replace('/js/ad-tag.js', '');

  // Target container element
  let container = document.getElementById(`adpulse-ad-${adId}`);
  if (!container) {
    container = document.createElement('div');
    container.id = `adpulse-ad-${adId}`;
    currentScript.parentNode.insertBefore(container, currentScript);
  }

  // Build iframe
  const iframe = document.createElement('iframe');
  iframe.src = `${serverHost}/serve.html?ad_id=${encodeURIComponent(adId)}`;
  iframe.width = width;
  iframe.height = height;
  iframe.style.border = 'none';
  iframe.style.overflow = 'hidden';
  iframe.setAttribute('frameborder', '0');
  iframe.setAttribute('scrolling', 'no');

  container.appendChild(iframe);
})();
