# Layout System

## Grid
- 12-column content logic for wide screens
- Sidebar plus content split for authenticated portal experiences
- Single-column collapse for tablet and mobile

## Spacing System
- Base unit: 8px
- Common steps: 8 / 12 / 16 / 24 / 32 / 48
- Prefer generous outer padding and compact inner card spacing

## Page Structure
- Public root page introduces the product and current build state
- Portal routes use a persistent sidebar, a structured top header, and stacked content panels
- Each page should expose one dominant purpose: learn, manage, verify, or review

## Rules
- Do not overload a single view with competing KPIs
- Put status, due signals, and completion evidence near the top of the page
- Preserve readable margins on desktop and strong stacking behavior on mobile
