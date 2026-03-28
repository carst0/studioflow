# Studioflow — React Native Mobile App

Salon/barber studio management platform built with React Native (Expo).

## Architecture

```
studioflow/
├── App.tsx                       # Root — providers, font loading, auth bootstrap
├── app.json                      # Expo config
├── package.json
├── tsconfig.json
│
├── assets/fonts/                 # DM Serif Display + DM Sans
│
└── src/
    ├── api/
    │   ├── client.ts             # HTTP client, auth interceptors, token refresh
    │   └── endpoints.ts          # Domain API modules (clients, appointments, etc.)
    │
    ├── components/
    │   ├── ui/                   # Design system primitives
    │   │   ├── Avatar.tsx        Button.tsx       Card.tsx
    │   │   ├── EmptyState.tsx    SectionHeader.tsx
    │   │   ├── Skeleton.tsx      StatCard.tsx     StatusBadge.tsx
    │   │   ├── Tag.tsx           TextInput.tsx    Toast.tsx
    │   │   └── Toggle.tsx
    │   └── layout/
    │       └── Screen.tsx        # SafeArea + scroll + pull-to-refresh
    │
    ├── config/app.ts             # Centralized constants
    ├── hooks/useData.ts          # React Query hooks for every entity
    │
    ├── navigation/
    │   └── AppNavigator.tsx      # Tabs: Dashboard, Calendar, Clients, Payments, More
    │
    ├── screens/
    │   ├── DashboardScreen.tsx   CalendarScreen.tsx
    │   ├── ClientListScreen.tsx  ClientDetailScreen.tsx
    │   ├── PaymentsScreen.tsx    MoreScreen.tsx
    │   └── LoginScreen.tsx
    │
    ├── store/                    # Redux Toolkit
    │   ├── index.ts              # Store + typed hooks
    │   └── slices/               # auth, clients, appointments, ui
    │
    ├── theme/
    │   ├── tokens.ts             # Palette, typography, shadows, spacing, tag colors
    │   └── ThemeProvider.tsx      # Context with light/dark support
    │
    ├── types/index.ts            # All entity types, nav params, API envelope
    │
    └── utils/
        ├── helpers.ts            # Money, dates, initials, phone formatting
        └── schemas.ts            # Zod validation for all forms
```

## Tech Stack

| Layer          | Choice                     | Why                                           |
|----------------|----------------------------|-----------------------------------------------|
| Framework      | React Native + Expo SDK 52 | Cross-platform, OTA updates                   |
| Navigation     | React Navigation 7         | Type-safe params, native transitions           |
| Server state   | TanStack React Query       | Caching, dedup, background refetch             |
| Global state   | Redux Toolkit              | Auth, UI flags, cross-screen state             |
| Animation      | Reanimated 3               | 60fps native-thread animations                 |
| Forms          | react-hook-form + Zod      | Performant validation                          |
| HTTP           | Custom fetch client        | Token refresh, typed errors, zero deps         |
| Secure storage | expo-secure-store          | Encrypted keychain/keystore                    |
| Styling        | StyleSheet + theme tokens  | No runtime overhead, full type safety          |

## Getting Started

```bash
npm install

# Download fonts from Google Fonts → assets/fonts/
#   DMSerifDisplay-Regular.ttf
#   DMSans-Light.ttf  DMSans-Regular.ttf  DMSans-Medium.ttf

npx expo start
npx expo run:ios      # or run:android
```

## Remaining Work

### Backend
- REST API matching `api/endpoints.ts`
- Postgres schema matching `types/index.ts`
- JWT auth with refresh token rotation
- Stripe integration for payments/billing

### Screens to flesh out
- Calendar — appointment block positioning in timeline
- Appointment booking flow (service picker + time slots)
- Client create/edit form (react-hook-form + Zod)
- All "More" sub-screens (Services, Loyalty, Memberships, Marketing, Reviews, Workflows, Billing, Settings)

### Features
- Push notifications (expo-notifications)
- Client avatar image upload
- SMS/email for marketing automations
- Offline support (MMKV cache)
- Analytics charts (Victory Native)
- Deep linking
- Onboarding flow

### Polish
- Dark mode toggle (theme already wired)
- Haptic feedback
- Screen transition animations
- Accessibility labels
- Error boundaries
- E2E tests (Detox or Maestro)
