export interface PopiaConsentRecord {
  readonly version: string;
  readonly necessary: true;
  readonly analytics: boolean;
  readonly marketing: boolean;
  readonly decidedAtIso: string;
  readonly informationOfficerEmail?: string;
}

export interface PopiaConsentConfig {
  readonly storageKey?: string;
  readonly policyVersion?: string;
  readonly ga4MeasurementId?: string;
  readonly informationOfficerEmail?: string;
  readonly onConsentChange?: (record: PopiaConsentRecord) => void;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const DEFAULT_STORAGE_KEY = 'pd_popia_consent_v1';
export const DEFAULT_POLICY_VERSION = '2027.1';

export function buildConsentRecord(
  input: { analytics: boolean; marketing: boolean },
  options: { policyVersion?: string; informationOfficerEmail?: string; now?: Date } = {}
): PopiaConsentRecord {
  return {
    version: options.policyVersion ?? DEFAULT_POLICY_VERSION,
    necessary: true,
    analytics: Boolean(input.analytics),
    marketing: Boolean(input.marketing),
    decidedAtIso: (options.now ?? new Date()).toISOString(),
    ...(options.informationOfficerEmail
      ? { informationOfficerEmail: options.informationOfficerEmail }
      : {}),
  };
}

export function readStoredConsent(
  storage: StorageLike | null | undefined,
  storageKey = DEFAULT_STORAGE_KEY,
  expectedVersion = DEFAULT_POLICY_VERSION
): PopiaConsentRecord | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PopiaConsentRecord>;
    if (
      parsed.version !== expectedVersion ||
      parsed.necessary !== true ||
      typeof parsed.analytics !== 'boolean' ||
      typeof parsed.marketing !== 'boolean' ||
      typeof parsed.decidedAtIso !== 'string'
    ) {
      return null;
    }
    return parsed as PopiaConsentRecord;
  } catch {
    return null;
  }
}

export function saveConsentRecord(
  storage: StorageLike | null | undefined,
  record: PopiaConsentRecord,
  storageKey = DEFAULT_STORAGE_KEY
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(storageKey, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export function clearConsentRecord(
  storage: StorageLike | null | undefined,
  storageKey = DEFAULT_STORAGE_KEY
): void {
  if (!storage) return;
  try {
    storage.removeItem(storageKey);
  } catch {
    // Ignore restricted storage contexts
  }
}

export function loadGa4IfConsented(
  measurementId: string,
  record: PopiaConsentRecord | null,
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined
): boolean {
  if (!record?.analytics || !measurementId || !doc) return false;
  if (!/^G-[A-Z0-9]+$/i.test(measurementId)) {
    throw new Error('Invalid GA4 measurement ID format.');
  }
  const existing = doc.querySelector(`script[data-popia-ga4="${measurementId}"]`);
  if (existing) return true;

  const w = doc.defaultView as (Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }) | null;
  if (w) {
    w.dataLayer = w.dataLayer || [];
    w.gtag =
      w.gtag ||
      function gtag(...args: unknown[]) {
        w.dataLayer?.push(args);
      };
    w.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: record.marketing ? 'granted' : 'denied',
      ad_user_data: record.marketing ? 'granted' : 'denied',
      ad_personalization: record.marketing ? 'granted' : 'denied',
    });
    w.gtag('js', new Date());
    w.gtag('config', measurementId, { anonymize_ip: true });
  }

  const script = doc.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  script.setAttribute('data-popia-ga4', measurementId);
  doc.head.appendChild(script);
  return true;
}

export function mountPopiaConsentBanner(
  root: HTMLElement,
  config: PopiaConsentConfig = {}
): { getConsent: () => PopiaConsentRecord | null; openPreferences: () => void } {
  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  const storageKey = config.storageKey ?? DEFAULT_STORAGE_KEY;
  const policyVersion = config.policyVersion ?? DEFAULT_POLICY_VERSION;
  const ga4Id = config.ga4MeasurementId ?? root.dataset.ga4Id ?? '';
  const ioEmail = config.informationOfficerEmail ?? root.dataset.ioEmail ?? '';

  const applyRecord = (record: PopiaConsentRecord): void => {
    saveConsentRecord(storage, record, storageKey);
    root.hidden = true;
    if (ga4Id && record.analytics) {
      loadGa4IfConsented(ga4Id, record);
    }
    config.onConsentChange?.(record);
  };

  const existing = readStoredConsent(storage, storageKey, policyVersion);
  if (existing) {
    root.hidden = true;
    if (ga4Id && existing.analytics) {
      loadGa4IfConsented(ga4Id, existing);
    }
  } else {
    root.hidden = false;
  }

  root.querySelector('[data-popia-accept-all]')?.addEventListener('click', () => {
    applyRecord(
      buildConsentRecord(
        { analytics: true, marketing: true },
        { policyVersion, informationOfficerEmail: ioEmail || undefined }
      )
    );
  });

  root.querySelector('[data-popia-reject-all]')?.addEventListener('click', () => {
    applyRecord(
      buildConsentRecord(
        { analytics: false, marketing: false },
        { policyVersion, informationOfficerEmail: ioEmail || undefined }
      )
    );
  });

  root.querySelector('[data-popia-analytics-only]')?.addEventListener('click', () => {
    applyRecord(
      buildConsentRecord(
        { analytics: true, marketing: false },
        { policyVersion, informationOfficerEmail: ioEmail || undefined }
      )
    );
  });

  return {
    getConsent: () => readStoredConsent(storage, storageKey, policyVersion),
    openPreferences: () => {
      root.hidden = false;
    },
  };
}
