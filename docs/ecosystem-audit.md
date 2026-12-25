# COSYlanguages Ecosystem Architectural Consistency & Security Audit

**Repository:** `cosylanguages/COSYlanguages`
**Scope:** Interconnected Ecosystem (`COSYlanguages`, `COSYpractice`, `COSYmagazine`, `COSYtools`, `COSYgames`, `COSYevents`, `COSYplatform`, `COSYmanuals`, `COSYdictionary`)
**Date:** October 2026
**Auditor:** Jules (Senior Software Engineer)

---

## Executive Summary

`COSYlanguages` serves as the public, free front door to the interconnected COSYlanguages ecosystem—a suite of specialized repositories providing language learning resources, practice games, reference dictionaries, event management, and paid platform tools.

As a static frontend application deployed via GitHub Pages, `COSYlanguages` achieves exceptional performance and zero-cost scaling. However, as the ecosystem expanded, shared responsibilities—such as cross-domain navigation, single sign-on (SSO), internationalization (i18n), design tokens, and linguistic data fetching—were implemented across individual repositories using copied scripts, duplicated configurations, and client-side access control.

This audit evaluates:
1. **Communication Patterns**: External data stores (Supabase), static JSON data delivery (COSYdictionary), and GitHub Raw cross-repo fetches (COSYplatform).
2. **Redundancies & Overlapping Components**: Duplicate routing configs, repeated navigation components, redundant i18n fallback dictionaries, and unbundled design tokens.
3. **Security Posture**: API key exposure risks, `localStorage` state tampering, client-side gatekeeping, and strict client/server boundaries.

---

## 1. Data Flow & External Service Integrations

### 1.1 Supabase Single Sign-On (SSO) & Authentication
- **Implementation**: Located in `js/core/auth-sso.js` and `login.html`.
- **Mechanism**:
  - `login.html` loads `@supabase/supabase-js` v2 via CDN (`jsdelivr`).
  - Upon user sign-in (`supabaseClient.auth.signInWithPassword`), credentials are submitted to Supabase (`https://iajkejcmoykubthlwfra.supabase.co`).
  - On successful auth, user profile metadata is fetched from the `profiles` table to determine user role (`student`, `teacher`, `admin`, `founder`).
  - Authenticated session metadata is persisted in `localStorage` under `cosy_user`, `cosy_user_role`, and `cosy-auth`.
  - `js/core/auth-sso.js` dynamically initializes Supabase SSO across all pages only when needed (lazy-loaded on demand or on `login.html`).
- **Data Flow Diagram**:
  ```
  [User (Browser)] ---> [login.html] ---> [Supabase Auth API]
                                                 |
                                         (Session & Role)
                                                 v
  [LocalStorage (cosy_user)] <--- [js/core/auth-sso.js] <--- [Redirect to COSYplatform / COSYmanuals]
  ```

### 1.2 Centralized Vocabulary & Data Delivery (`COSYdictionary`)
- **Implementation**: In `js/core/engine.js` via `COSY.loadLanguageData()`.
- **Mechanism**:
  - `COSYlanguages` attempts to load vocabulary index files directly from `https://cosylanguages.github.io/COSYdictionary/vocabulary/<lang>/index.json`.
  - Fetch requests use `AbortController` with a 1500ms timeout threshold.
  - If `COSYdictionary` is reachable, thematic JSON files are fetched in parallel and merged into global window state (`window.vocabularyData`, `window.verbsData`, etc.).
  - If `COSYdictionary` fails or times out the loader returns whatever COSYdictionary already delivered. There is no local `vocabulary/` copy: vocabulary has exactly one owner (COSYdictionary), and this repository ships no word lists.
- **Architectural Strengths**: Single source of truth — a vocabulary edit lands in one repository and cannot drift between two copies.

### 1.3 Platform Curriculum Integrations (`COSYplatform`)
- **Implementation**: In `js/core/engine.js` via `COSY.loadCurriculum()`.
- **Mechanism**:
  - Fetches course curricula from the published COSYplatform site (`https://cosylanguages.github.io/COSYplatform/curriculums/<lang>/general/<LEVEL>.json`), falling back to the same path on `_v2.json` and then to GitHub Raw.
  - Attaches curriculum structures to `window.curriculumData` for course preview UI.
  - Curriculum has exactly one owner (COSYplatform). This repository stores no units, lessons or syllabi.

---

## 2. Redundancies & Overlapping Components Across Repositories

### 2.1 Route & Environment Configuration (`js/core/config.js`)
- **Issue**: `js/core/config.js` defines centralized environment detection (`detectEnvironment`) and production/dev/preview route maps for the ecosystem repositories.
- **Duplication Risk**: Because repositories are standalone static sites without npm/bundler dependencies, `config.js` is duplicated across `COSYlanguages`, `COSYmanuals`, `COSYevents`, `COSYgames`, and `COSYtools`.
- **Impact**: Any change in ecosystem URLs or preview environments requires updating and committing `config.js` across multiple distinct Git repositories.

### 2.2 Navigation UI & Ecosystem Mega-Menu (`js/core/engine.js` & `css/shared-nav.css`)
- **Issue**: The main navigation header (`#cosy-nav`), mobile navigation drawer (`#cosy-mobile-menu`), and Ecosystem Mega-Menu (`#cosy-eco-mega-menu`) are rendered via JavaScript string templates inside `js/core/engine.js`.
- **Duplication Risk**: `COSYpractice`, `COSYgames`, `COSYevents`, and `COSYtools` duplicate portions of `engine.js` to render the identical top navigation bar and footer across subdomains.
- **Impact**: Schema updates to ecosystem links (e.g., renaming `COSYblog` to `COSYmagazine`) required manual updates across multiple repos.

### 2.3 i18n Dictionaries (resolved)
- **Was**: three translation sources — `data/ui/<lang>.json`, `js/i18n/<lang>.json`, and a
  `NAV_FALLBACKS` object embedded in `js/core/engine.js` — applied by two competing engines.
- **Now**: one engine (`js/core/i18n.js`) over two files. `js/i18n.js` and `NAV_FALLBACKS`
  were removed; the 45 nav labels that only existed in the embedded object were copied into
  the five dictionaries that had them, and `getNavLabel()` reads `window.t()` with the
  template's English default as the last resort.

### 2.4 Design System & Token Duplication
- **Issue**: Design tokens (colors, typography, radii, shadows) reside in `shared/css/tokens.css` and base layout styles in `css/base.css`, `css/components.css`, and `css/shared-nav.css`.
- **Impact**: Sub-apps (`COSYgames`, `COSYtools`, `COSYevents`) host independent copies of `tokens.css`. Changes to brand colors (e.g., `--sage`, `--cream`) risk visual drifting if external repos aren't synchronized.

---

## 3. Security Analysis & Vulnerability Assessment

### 3.1 Public Supabase Anon API Key Usage
- **Finding**: In `js/core/auth-sso.js` and `login.html`, `SUPABASE_ANON_KEY` is embedded in client-side source code:
  ```javascript
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...";
  ```
- **Risk Assessment**: **Low (By Design for Supabase)**. Supabase Anonymous keys are designed to be public in client-side web apps.
- **Prerequisite**: Data security **must** be enforced at the database level via Supabase **Row Level Security (RLS)** policies on tables (`profiles`, `enrollments`, `courses`).
- **Recommendation**: Ensure RLS is strictly enabled on all tables in Supabase so that possession of the public anon key does not grant unauthorized write or read access to private student data.

### 3.2 Client-Side Access Control & Role Masking (resolved for manuals)
- **Finding (historical)**: `js/core/config.js` carried an `isManualsAuthorized()` helper that read `cosy_user_role` from `localStorage` and nulled the manuals URL for everyone else. The manuals became public on 2026-11-16, so the helper and the URL mask are gone. COSYmanuals is now listed publicly in the ecosystem strip, the mega-menu, the Comparative Atlas and the Greek hub.
- **Risk Assessment**: **Medium for COSYplatform only**. GitHub Pages is a static host, so client-side role checks can be bypassed by editing `localStorage` in browser dev tools.
- **Mitigation**: `COSYplatform` must not rely on `config.js` or `localStorage` to guard sensitive content. Gated content must either be decrypted on the client using authenticated Supabase JWTs or served via authenticated edge workers/functions. The gateway's sign-in page is only an entry point, not an access control layer.

### 3.3 JWT Storage in LocalStorage
- **Finding**: `cosy-auth` and `cosy_user` are saved in `window.localStorage`.
- **Risk Assessment**: **Low/Standard for SPAs**. Vulnerable to Cross-Site Scripting (XSS) if third-party scripts are injected.
- **Mitigation**: `COSYlanguages` currently avoids third-party tracking or ad scripts, uses self-hosted fonts, and enforces SRI (Subresource Integrity) on the CDN scripts (`@supabase/supabase-js` on login and Three.js on the Comparative Atlas).

### 3.4 Separation of Client and Server Logic
- **Status**: **Strictly Separated**. `COSYlanguages` operates entirely as a static presentation and routing gateway. It contains zero server-side node logic or secret environment variables.

---

## 4. Architectural & Structural Recommendations

### Recommendation 1: Publish `@cosylanguages/core` ESM Bundle
To eliminate redundant JavaScript and CSS copies across the ecosystem repositories, extract core assets into a single shared npm package or GitHub Release CDN bundle:
- **Module Contents**:
  - `config.js` (Ecosystem routes & environment resolution)
  - `auth-sso.js` (Supabase SSO initialization)
  - `shared-nav.js` & `shared-nav.css` (Navigation header & Ecosystem Mega-Menu)
  - `tokens.css` (Shared CSS design tokens)
- **CDN Usage**:
  ```html
  <script src="https://cdn.jsdelivr.net/gh/cosylanguages/COSYcore@v1/dist/cosy-core.min.js"></script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/cosylanguages/COSYcore@v1/dist/cosy-core.min.css">
  ```

### Recommendation 2: Consolidate i18n Dictionaries
Done: `NAV_FALLBACKS` and `js/i18n.js` are gone, `data/ui/<lang>.json` plus `js/i18n/<lang>.json` are the only sources, and `js/core/i18n.js` handles the English fallback.

### Recommendation 3: Implement Supabase Row Level Security (RLS) Verification
Ensure all tables in the Supabase backend (`profiles`, `student_progress`, `manual_access`) have explicit RLS policies defined:
```sql
-- Example RLS Policy for COSYplatform student profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
ON profiles FOR SELECT
USING (auth.uid() = id);
```

### Recommendation 4: Cross-Repository Automated Testing via GitHub Actions
Add a lightweight CI workflow in `COSYlanguages` and connected repositories to validate that cross-repository endpoints (`COSYdictionary` vocabulary schemas, `COSYplatform` curriculums) adhere to expected JSON schemas upon PR creation.

---

## Summary Matrix

| Audit Area | Current State | Risk Level | Target State |
|---|---|---|---|
| **Ecosystem Routing** | Duplicated `config.js` in 5 repos | Low | Single CDN / NPM module `@cosylanguages/core` |
| **Data Fetching** | Non-blocking fetch, single owner per dataset | Low (Good) | Keep the `COSYdictionary` fetch model; no local duplicate |
| **Authentication** | Supabase SSO with `localStorage` | Medium | Verify Supabase RLS policies |
| **Client/Server Boundary**| Pure static frontend | Low (Good) | Maintain zero-secret static architecture |
| **i18n Translations** | Three sources, two engines | Resolved | Single engine over `data/ui/*.json` + `js/i18n/*.json` |
