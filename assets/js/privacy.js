/* AdSense uses Google's certified CMP. Analytics is a separate, opt-in choice.
 * API reference: https://developers.google.com/funding-choices/fc-api-docs */
(function () {
  'use strict';
  var tag = document.currentScript;
  var measurementId = tag && tag.getAttribute('data-measurement-id');
  var preferenceKey = 'loonix-analytics-choice-v1';
  var enabled = false;
  var consentAllowsAnalytics = false;
  var analyticsLoaded = false;
  var preferenceLifetime = 180 * 24 * 60 * 60 * 1000;
  try {
    var saved = JSON.parse(localStorage.getItem(preferenceKey) || 'null');
    enabled = Boolean(saved && saved.enabled === true && Date.now() - saved.savedAt < preferenceLifetime);
  } catch (_) { /* Storage failure keeps analytics off. */ }

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied',
    ad_personalization: 'denied', analytics_storage: 'denied'
  });
  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];

  function render() {
    var toggle = document.querySelector('[data-analytics-toggle]');
    var state = document.querySelector('[data-analytics-state]');
    if (toggle) {
      toggle.textContent = enabled ? 'Disable analytics' : 'Enable analytics';
      toggle.setAttribute('aria-pressed', String(enabled));
    }
    if (state) state.textContent = enabled ? (consentAllowsAnalytics ? 'On' : 'Waiting for privacy consent') : 'Off';
  }

  function applyAnalytics() {
    var allowed = enabled && consentAllowsAnalytics;
    if (!/^G-[A-Z0-9]+$/.test(measurementId || '')) return;
    window['ga-disable-' + measurementId] = !allowed;
    window.gtag('consent', 'update', { analytics_storage: allowed ? 'granted' : 'denied' });
    if (allowed && !analyticsLoaded) {
      analyticsLoaded = true;
      window.gtag('js', new Date());
      window.gtag('config', measurementId, {
        cookie_domain: 'none', cookie_expires: 15552000,
        allow_google_signals: false, allow_ad_personalization_signals: false
      });
      var script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
      document.head.appendChild(script);
    }
    if (!allowed) {
      document.cookie.split(';').forEach(function (entry) {
        var name = entry.split('=')[0].trim();
        if (name === '_ga' || name === '_ga_' + measurementId.slice(2)) {
          document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax; Secure';
        }
      });
    }
    render();
  }

  function refreshConsent() {
    var fc = window.googlefc;
    consentAllowsAnalytics = false;
    if (typeof fc.getGoogleConsentModeValues === 'function' && fc.ConsentModePurposeStatusEnum) {
      var status = fc.getGoogleConsentModeValues().analyticsStoragePurposeConsentStatus;
      consentAllowsAnalytics = status === fc.ConsentModePurposeStatusEnum.CONSENT_MODE_PURPOSE_STATUS_GRANTED ||
        status === fc.ConsentModePurposeStatusEnum.CONSENT_MODE_PURPOSE_STATUS_NOT_APPLICABLE;
    }
    applyAnalytics();
  }
  window.googlefc.callbackQueue.push({ CONSENT_MODE_DATA_READY: refreshConsent });
  window.googlefc.callbackQueue.push({ CONSENT_API_READY: function () {
    if (typeof window.__tcfapi === 'function') {
      window.__tcfapi('addEventListener', 2, function (data, success) {
        if (success && (data.eventStatus === 'tcloaded' || data.eventStatus === 'useractioncomplete')) {
          setTimeout(function () {
            window.googlefc.callbackQueue.push({ CONSENT_MODE_DATA_READY: refreshConsent });
          }, 0);
        }
      });
    }
  } });

  document.addEventListener('DOMContentLoaded', function () {
    var toggle = document.querySelector('[data-analytics-toggle]');
    var settings = document.querySelector('[data-privacy-settings]');
    var message = document.querySelector('[data-privacy-status]');
    if (toggle) toggle.addEventListener('click', function () {
      enabled = !enabled;
      try { localStorage.setItem(preferenceKey, JSON.stringify({ enabled: enabled, savedAt: Date.now() })); } catch (_) {}
      applyAnalytics();
    });
    if (settings) settings.addEventListener('click', function () {
      if (typeof window.googlefc.showRevocationMessage !== 'function') {
        if (message) message.textContent = 'Privacy settings are unavailable. Check your content blocker or reload this page.';
        return;
      }
      consentAllowsAnalytics = false;
      applyAnalytics();
      if (message) message.textContent = '';
      window.googlefc.callbackQueue.push(function () { window.googlefc.showRevocationMessage(); });
    });
    render();
  });
}());
