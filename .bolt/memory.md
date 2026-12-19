# Project memory

## Product intent & audience

- **DARKLUKA**: a sign-in only page (no registration). Single identifier field accepting username, email, or phone, with password field below.
- Demo/non-production: no real accounts, nothing validated against stored data; any entry shows a "Welcome back" card with the typed identifier and a sign-out button.
- Possible future step: real backend/auth — user previously hinted at storage.

## Brand personality & voice

- Dark, sleek aesthetic matching the "DARKLUKA" name.
- Friendly, casual tone in error/success messaging.

## Visual design & UX direction

- Dark-themed sign-in screen is the sole page.
- Identifier field first, password below with show/hide toggle.
- Friendly inline validation and success card on submit.
- Built with the standard stack (React + Tailwind, lucide-react icons, `@/` alias per `.bolt/prompt`).

## Decisions, constraints & rationale

- Sign-up flow removed per user; the page is intentionally sign-in only.
- No backend/auth integration — intentional, "just a look" demo. Nothing is saved.
- No credential values of any kind stored in project memory; if real auth is added later, secrets belong in secure storage, never in code or memory.

## Open questions & assumptions

- Should the form eventually persist data (DB) or gain real authentication?
- Identifier field accepts username, email, or phone — but no per-type validation rules confirmed (e.g., phone format).
- Confirm whether "forgot password" or other auxiliary links are wanted on a sign-in page.