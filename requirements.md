# Product requirements

## Purpose
Nudge is a lightweight, Android-first app for reminders about anything the user chooses to type. It is not limited to medication or medical use.

## User experience
- The reminder prompt is an empty, free-text field with a clear question such as “What do you need to remember?”
- A user can create more than one reminder, choose a common repeat interval or enter a custom interval, and add it to a personal list.
- Each saved reminder can be switched on or off and removed.
- The home screen makes the next upcoming reminder and its time easy to see; an empty state explains how to start.
- Use a clean, light, modern visual style with a calm tone and a compact one-handed mobile layout.

## Scheduling and persistence
- Save reminder text, interval, enabled state, and schedule anchor locally on the device; no account or network is required for the reminder feature.
- On Android, enabled reminders use repeating local notifications on a high-importance channel with the device's default notification sound and vibration; OS notification permission is required. Users can disable a reminder from within the app.
- Previewing the project in a web browser can show and edit the reminder list, but is not a substitute for verifying native Android notifications.
- Do not present medical advice, prescription interpretation, or medication-specific language as core product behavior.

## Scope
- The app is for personal reminders and offers no cloud sync, user account, or backend dependency for this feature.
- Custom repeat intervals are bounded to practical values and must be at least one minute; the maximum supported custom interval is seven days.
