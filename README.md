# astro-popia-consent

Zero-dependency (`< 2 KB`) opt-in GA4 and cookie consent gate for Astro with strict Content Security Policy (CSP) support and South African POPIA Information Officer routing.

Built and maintained in South Africa by [Pantheon Digital South Africa](https://pantheondigital.co.za/) as part of our [Custom Software and Web Application Engineering](https://pantheondigital.co.za/service-software/) practice.

## Why This Package Exists

Most off-the-shelf cookie banners inject heavy third-party JavaScript, require `unsafe-inline` CSP exceptions, or fire Google Analytics 4 before a South African visitor grants explicit opt-in consent. `astro-popia-consent` solves all three issues:

- **Zero runtime dependencies** and strictly typed TypeScript (`< 2 KB` minified/gzipped).
- **Strict CSP compliant:** Zero inline event handlers (`onclick`) and zero `unsafe-inline` or `unsafe-eval` requirements.
- **POPIA aligned:** Holds GA4 and marketing tags until explicit visitor approval (Section 11 and Section 69), records policy version and ISO consent timestamps, and routes privacy enquiries directly to your registered Information Officer (Section 55).

## Installation

```bash
npm install @pantheon-digital-sa/astro-popia-consent
```

## Quick Start (Astro Component)

```astro
---
import PopiaConsentBanner from '@pantheon-digital-sa/astro-popia-consent/PopiaConsentBanner.astro';
---
<PopiaConsentBanner
  ga4MeasurementId="G-XXXXXXXXXX"
  privacyPolicyHref="/privacy-policy/"
  informationOfficerName="Information Officer"
  informationOfficerEmail="privacy@yourdomain.co.za"
/>
```

## Programmatic Usage

```ts
import {
  buildConsentRecord,
  loadGa4IfConsented,
  readStoredConsent,
  saveConsentRecord,
} from '@pantheon-digital-sa/astro-popia-consent';

const record = buildConsentRecord(
  { analytics: true, marketing: false },
  { informationOfficerEmail: 'privacy@yourdomain.co.za' }
);

saveConsentRecord(window.localStorage, record);
loadGa4IfConsented('G-XXXXXXXXXX', readStoredConsent(window.localStorage));
```

## Disclaimer

This package provides technical privacy and security engineering controls for South African websites and does not constitute formal legal advice.

## License

MIT — Copyright (c) 2026-2027 [Pantheon Digital South Africa](https://pantheondigital.co.za/).
