<p align="center">
  <img src="assets/images/icon.png" width="132" alt="Nudge app icon">
</p>

<h1 align="center">Nudge</h1>

<p align="center">
  <strong>A little nudge for the things you don’t want to forget.</strong><br>
  A calm, lightweight reminder app for Android with flexible repeat intervals.
</p>

<p align="center">
  Android-first&nbsp; · &nbsp;React Native&nbsp; · &nbsp;Expo&nbsp; · &nbsp;TypeScript
</p>

---

## A little more headspace

Write a reminder, choose how often it should repeat, and let Nudge keep it on your list. The interface is designed to feel clear and quiet: one quick setup flow, a glanceable next reminder, and simple controls for each item.

## Interface preview

<p align="center">
  <img src="assets/screenshots/nudge-home.png" width="395" alt="Nudge home screen with a one-hour Stretch break reminder">
</p>

<p align="center"><sub>Example reminder shown in the browser preview.</sub></p>

## What it does

- **Choose a rhythm:** presets for 30 minutes, 1, 2, 4, or 8 hours, and daily.
- **Make it your own:** set a custom interval from 1 minute up to 7 days.
- **Stay in control:** pause, resume, or remove reminders at any time.
- **See what’s next:** a home-screen summary shows the next active reminder.
- **Keep it on your device:** reminder details are saved locally; no account is needed for the reminder list.
- **Get a gentle alert on Android:** reminders use local notifications with the device’s default notification sound and vibration when notification permission is allowed.

## Built with

| Part | Technology |
| --- | --- |
| App | React Native, Expo Router, TypeScript |
| Reminder storage | AsyncStorage on the device |
| Local alerts | Expo Notifications and Android notification channels |
| Tests | Vitest |

## Notification notes

The browser preview is for trying the interface and reminder list; it **does not send system notifications or play alert sounds**. To test alerts, run the app on Android, allow notification permission, and make sure the Nudge notification channel is not silenced. Do Not Disturb and Android device settings can also affect sound.

An installable APK is not included in this repository. Android release builds are started from the project’s Manus Dashboard.

## Project checks

```bash
pnpm check
pnpm test
pnpm lint
```

---

<p align="center">
  <sub>Small prompts. A calmer day.</sub>
</p>
