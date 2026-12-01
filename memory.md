# Project memory

## Product intent & audience

- Wallet support platform where users submit and track wallet-related support requests.
- Multi-language: Italian (default), English, French, Spanish.
- Client-facing portal with sign-up, sign-in, password recovery, support form, and dashboard.

## Brand personality & voice

- Professional, service-oriented; localization-first (localized dates, full UI translation).
- User language choice persisted across visits.

## Visual design & UX direction

- Tailwind CSS + Lucide React icons per `.bolt/prompt` constraints.
- Globe-icon language picker in top navigation and inside client dashboard.
- Status badges shown in dashboard support-request lists.
- Locale-aware date formatting throughout.

## Decisions, constraints & rationale

- Translation system via a `LanguageProvider` context + translation hook; must wrap app root or pages crash.
- Translation keys use dot notation (e.g., `status.ricevuta`).
- Pages fully wired: home, wallet support form, sign-up, sign-in, password recovery, dashboard.
- Older support requests created before the translation system store status as raw Italian strings; new requests use translation keys and display correctly in all four languages.

## Open questions & assumptions

- No data migration planned for legacy Italian status strings — may show raw labels in dashboard for old records.
- Backend/API and persistence details not yet specified in conversation.
- Auth flow implementation details (beyond page existence) not fully known.