# AdSense operations

Updated December 14, 2026. This site is https://lim.loonix.ca/, deployed by GitHub Pages from `main` at the repository root.

## Publisher and approval

The owner verified `pub-9992192301854026` in their AdSense account. The loader uses `ca-pub-9992192301854026` and the existing responsive slot `6558157303`. Do not copy this publisher ID into another owner's website.

AdSense lists parent `loonix.ca` as Ready and its ads.txt as Authorized. Both subdomains use the same seller and inherit https://loonix.ca/ads.txt. A separate subdomain file is unnecessary unless the parent delegates different seller authorization. Account approval does not guarantee filled ads on every visit.

## Implementation and consent

`_includes/privacy-head.html` loads one AdSense library and initializes denied consent defaults before it. Google's certified CMP is deployed through the AdSense tag, with the account message selected for loonix.ca. Its policy covers both RPi and LiM. Keep the published account message and its URL current.

`assets/js/privacy.js` loads GA4 `G-8ZTPGFZSPV` only after explicit site-local opt-in AND Google's consent mode reports analytics granted or not applicable. Unknown, denied or unconfigured states fail closed. Preferences expire after 180 days. Disabling stops the configured tag and clears the host cookies this integration manages; it cannot erase previously collected data or unrelated historical domain cookies. Ad blockers can prevent CMP and analytics initialization.

The footer provides Privacy & cookie settings (Google's revocation API) and a separate analytics toggle. The page at `/pages/privacy.html` has `privacy_page: true`; policy pages must contain no ad, analytics or CMP scripts. Use `no_ads: true` for non-content/error pages. Do not add a second ad loader to an individual unit.

## Verification and release

- Run `node --test _tests/privacy.test.mjs` (Node 18+).
- Run the Jekyll build with the repository's GitHub Pages-compatible dependencies. GitHub's hosted Pages build is the deployment authority.
- Check content pages have one ad loader, correct publisher/slot, valid policy links, and no analytics before opt-in. Check privacy pages have no advertising or tracking scripts.
- Test mobile/desktop keyboard access, decline, preferences, withdrawal, and disabled-storage/ad-blocker behavior.
- After publishing the Google message, use `?fc=alwaysshow&fctype=gdpr` for the documented consent preview. Never click your own ads or generate test impressions in bulk.
- Verify the Pages build succeeded for the pushed commit, then check the live HTML/JS.

## Separate account/payment blockers

The shared account showed an expired W-8BEN (January 1, 2025). The owner must renew and personally certify the correct tax information in AdSense Payments. Website deployment cannot resolve or certify tax/payment readiness. Do not enter invented taxpayer information or sign for the owner.

## References

- https://developers.google.com/funding-choices/fc-api-docs
- https://support.google.com/adsense/answer/10961370
- https://support.google.com/adsense/answer/9785052
- https://support.google.com/adsense/answer/13554116
