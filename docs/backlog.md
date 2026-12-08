# Backlog

Back to the [README](../README.md). Work that is planned but not scheduled; decisions recorded here are already made.

## Future feature: language support (EN, ES-419, PT-BR)

Design decisions already made:

- **Runtime translations with Transloco** and JSON files loaded at runtime, not `@angular/localize`, which is build-time and would need one build per language.
- **Intl-based pipes** for dates, currency and numbers: Angular's currency/date/number pipes follow `LOCALE_ID`, which is fixed at bootstrap, so they cannot follow a language switch without a reload.
- **Language preference** kept in `localStorage`, and for signed-in users also in a `UserSettings` table through `GET /me/settings` and `PUT /me/settings`, so it follows the user across devices.
- **Stable error codes** from the API with a typed code-to-translation map on the client, instead of translating the API's English messages.
- **Invoice PDF localized** from a new `Order.Locale`, captured when the order is placed.
- **An `i18n:check` guard script** in CI that fails on missing keys, unused keys and hardcoded UI strings.
- **Human review:** the pt-BR and es-419 drafts need review by fluent speakers before release.

The groundwork is in place: UI copy is written as complete sentences (no concatenation) and dates, currency and
numbers already go through pipes or `Intl`, so adding languages stays a mechanical sweep.

## Deferred UI enhancements

- PNG app icons and a web manifest (installable app, home-screen icons).
- An origin region field on products (e.g. "Chiapas"), separate from the country code.
- Price delta chips in the history (up or down against the previous price) and a current-price summary card.
- KPI filters (click a status to filter the stock list) and a 7-day movement card.
- A quality-promise dialog with the full promise, and a thank-you banner after checkout.
- An inline warning in the cart when an item's currency differs from the cart's.
- A screenshot script for the main pages and a short design guide.

## Platform hardening

- Login lockout and rate limiting; refresh tokens.
- Retention job for processed outbox messages and inbox markers.
- Retry on deadlocks for every write path (EF execution strategy).

## Deferred: packaging and release

- Publish images to a registry, with a tagging scheme (version, commit SHA).
- Promote the same image between environments (staging, production) instead of rebuilding.
- Branch protection on main with the CI jobs as required checks.
- SBOM and build provenance attestations, and image signing.
- Tune Dependabot grouping (e.g. separate major updates, group by framework) once its PR volume is known.
- AWS deployment: infrastructure as code, a deploy pipeline, and monitoring and alerting.
