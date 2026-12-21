# Architecture and design

## Architecture
- **Client:** the existing Expo Router / React Native / TypeScript mobile starter, with its single home tab retained and its tab bar hidden for a focused, one-screen experience.
- **State:** local reminder records persisted with the already-installed `@react-native-async-storage/async-storage` package. No server/API or database is used by the reminder feature.
- **Notifications:** `expo-notifications` schedules a repeating time-interval notification for each enabled reminder on native platforms. Android uses a high-importance, versioned channel with default sound and vibration; notification permission is requested as the user creates or enables a reminder. Turning a reminder off cancels its scheduled notification.
- **Data:** each record includes a generated id, free-form text, interval in seconds, enabled state, creation/schedule anchor, and the optional native notification identifier.
- **Preview:** Expo Web exercises the same UI and local saved state. Native local notification behavior must be tested in Expo Go or an Android build; a browser preview cannot verify it.

## Design exploration
- Soft botanical utility — 0.08.
- Swiss-inspired clinical minimalism — 0.06.
- Playful sticker-like cards — 0.04.

### Chosen direction: Calm modern utility

- **Design Movement:** restrained contemporary product design with subtle organic softness rather than medical/clinical styling.
- **Core Principles:** broad breathing room; strong, readable type; calm contrast; clear controls that feel easy to tap.
- **Color Philosophy:** warm off-white grounds the screen; deep teal gives actions and the next-reminder panel a reassuring, dependable anchor; muted mint and peach are small, friendly accents.
- **Layout Paradigm:** a vertical, one-handed flow: brand and short promise, one prominent next-up summary, then the compact add form and a simple reminder list.
- **Signature Elements:** a rounded bell/clock mark; a deep-teal next-up card; restrained pill controls for repeat interval selection.
- **Interaction Philosophy:** save with one clear action, explain notification permission at the moment it matters, and make on/off state visible without opening a detail screen.
- **Animation:** no decorative motion; use only native press feedback and the switch's familiar transition.
- **Typography System:** platform system sans, with a compact bold title, medium-weight section headings, and high-contrast body copy.
- **Brand Essence:** “Small prompts for the things you don’t want to forget.” Personality: calm, warm, practical.
- **Brand Voice:** short, friendly, and direct. Examples: “What do you need to remember?” and “A little nudge, right on time.”
- **Wordmark & Logo:** use a simple bell/clock symbol with a small notification dot; avoid typography embedded in the icon.
- **Signature Brand Color:** deep teal `#146B66`.

## Core source locations
- `app/(tabs)/index.tsx`: home screen and reminder interactions.
- `lib/reminders.ts`: interval validation/formatting and next-occurrence logic.
- `lib/reminder-notifications.ts`: native permission, schedule, and cancellation operations.
- `requirements.md`: product-level acceptance criteria.
