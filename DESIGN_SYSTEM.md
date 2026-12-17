# Raseedi (رصيدي) — Fintech Design System Specification

## 1. Visual Philosophy & Inspiration
Inspired by modern financial dashboards (Stripe, Mercury, Revolut, Linear), Raseedi uses crisp surface layering, calm high-contrast typography, semantic status signaling, and RTL-native Arabic hierarchy (`Cairo` & `Tajawal`).

## 2. Color Tokens & Semantic Meaning
- **Brand Primary (Emerald / Teal `#10b981` → `#14b8a6`)**: Received income, net surplus, primary CTAs, verified cloud sync.
- **Wealth / Goals / Clients (Indigo / Purple `#6366f1` → `#8b5cf6`)**: Savings goals, subscribers/clients/students, financial tools.
- **Obligations / Alerts (Amber `#f59e0b`)**: Pending income, approaching budget limits (`75%–99%`), upcoming installments.
- **Outflows / Exceeded (Rose `#f43f5e`)**: Withdrawals, expenses, exceeded budgets (`>= 100%`), overdue obligations.
- **Vault Surface (`slate-950` → `emerald-950`)**: Executive hero cards (Total Net Balance, Financial Health Score, Sidebar Wallet Summary).

## 3. Typography & Numeric Precision
- **Primary Arabic Fonts**: `Cairo`, `Tajawal`, system-ui fallbacks.
- **Tabular Numbers (`.tabular-nums`)**: Enforced on every monetary KPI, chart readout, and table column so digits align vertically without layout jitter.
- **Privacy Mask (`.privacy-active .sensitive-amount`)**: Blurs all monetary values globally in one toggle without disturbing layout geometry.

## 4. Surfaces, Radius & Elevation
- **Page / Modal Radius**: `rounded-3xl` (`24px`) for primary containers, `rounded-2xl` (`16px`) for inner tiles, `rounded-xl` (`12px`) for controls and inputs.
- **Hairline Borders**: `1px` translucent borders (`border-slate-200/80` in light, `border-slate-800/90` in dark) replace heavy drop shadows.

## 5. Motion, Transitions & Micro-interactions
- **Page Switch Transition (`.page-enter`)**: `320ms cubic-bezier(0.16, 1, 0.3, 1)` translateY + opacity entrance whenever switching tabs.
- **Staggered Card Entrance (`.stagger-1` .. `.stagger-4`)**: Sequential entrance for KPI strips on mount.
- **Interactive Lift (`.ds-card-interactive`)**: Smooth `-3px` lift on hover paired with subtle brand border glow.
- **CTA Shine (`.btn-shine`)**: Subtle diagonal light sweep on hover for primary action buttons.
- **Accessibility**: All motion honors `@media (prefers-reduced-motion: reduce)`.
