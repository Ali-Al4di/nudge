import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import {
  buildIntervalSeconds,
  formatInterval,
  formatRelativeTime,
  getNextOccurrence,
  type IntervalUnit,
  type Reminder,
} from "@/lib/reminders";
import { cancelReminderNotification, scheduleReminderNotification } from "@/lib/reminder-notifications";

const STORAGE_KEY = "nudge.reminders.v1";
const ICON_PREVIEW_URI = "/manus-storage/public/async-images/WFxmeXFVIrqutQ3QP3pNuJ/image-1.webp";
const BRAND_MARK = require("../../assets/images/brand-mark.png");
const COLORS = {
  background: "#F7F8F5",
  paper: "#FFFFFF",
  ink: "#172B2A",
  muted: "#73817E",
  line: "#E5EAE6",
  teal: "#146B66",
  tealDark: "#0E5652",
  mint: "#E2F0EA",
  peach: "#F5A184",
  pale: "#F0F4F0",
  warning: "#8C5C35",
  warningBg: "#FFF2E8",
  white: "#FFFFFF",
};

const INTERVAL_PRESETS = [
  { label: "30 min", seconds: 30 * 60 },
  { label: "1 hour", seconds: 60 * 60 },
  { label: "2 hours", seconds: 2 * 60 * 60 },
  { label: "4 hours", seconds: 4 * 60 * 60 },
  { label: "8 hours", seconds: 8 * 60 * 60 },
  { label: "Daily", seconds: 24 * 60 * 60 },
] as const;

type IntervalChoice = number | "custom";

export default function HomeScreen() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState("");
  const [intervalChoice, setIntervalChoice] = useState<IntervalChoice>(INTERVAL_PRESETS[1].seconds);
  const [customAmount, setCustomAmount] = useState("2");
  const [customUnit, setCustomUnit] = useState<IntervalUnit>("hours");
  const [notice, setNotice] = useState("");
  const [nowMs, setNowMs] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let live = true;
    const initialClock = setTimeout(() => setNowMs(Date.now()), 0);
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (!live) return;
        if (value) {
          const parsed = JSON.parse(value) as Reminder[];
          if (Array.isArray(parsed)) setReminders(parsed);
        }
      })
      .catch(() => setNotice("Your saved reminders could not be loaded."))
      .finally(() => {
        if (live) setLoaded(true);
      });

    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => {
      live = false;
      clearTimeout(initialClock);
      clearInterval(timer);
    };
  }, []);

  const activeReminders = useMemo(() => reminders.filter((reminder) => reminder.enabled), [reminders]);
  const nextReminder = useMemo(() => {
    return activeReminders
      .map((reminder) => ({
        reminder,
        nextAt: getNextOccurrence(reminder.startedAtMs, reminder.intervalSeconds, nowMs),
      }))
      .sort((a, b) => a.nextAt - b.nextAt)[0];
  }, [activeReminders, nowMs]);

  const customIntervalSeconds = useMemo(
    () => buildIntervalSeconds(Number(customAmount), customUnit),
    [customAmount, customUnit],
  );
  const selectedIntervalSeconds =
    intervalChoice === "custom" ? customIntervalSeconds : intervalChoice;
  const canAdd = text.trim().length > 0 && selectedIntervalSeconds !== null;

  async function persist(next: Reminder[]) {
    setReminders(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      setNotice("Couldn’t save just now. Please try again.");
    }
  }

  async function addReminder() {
    if (!canAdd || selectedIntervalSeconds === null || adding) return;
    setAdding(true);
    setNotice("");
    const startedAtMs = Date.now();
    const draft: Reminder = {
      id: `${startedAtMs}-${Math.random().toString(36).slice(2, 8)}`,
      text: text.trim(),
      intervalSeconds: selectedIntervalSeconds,
      enabled: true,
      startedAtMs,
    };

    try {
      const notificationId = await scheduleReminderNotification(draft);
      if (Platform.OS !== "web" && !notificationId) {
        draft.enabled = false;
        setNotice("Notifications are off. Allow them in Android settings, then switch this reminder on.");
      } else if (Platform.OS === "web") {
        setNotice("Saved for preview only. Browser preview cannot play alerts; install the Android app and allow notifications.");
      }
      if (notificationId) draft.notificationId = notificationId;
      await persist([draft, ...reminders]);
      setText("");
    } catch {
      draft.enabled = false;
      setNotice("The reminder was saved, but its notification couldn’t be scheduled. Try switching it on again.");
      await persist([draft, ...reminders]);
      setText("");
    } finally {
      setAdding(false);
    }
  }

  async function toggleReminder(reminder: Reminder, enabled: boolean, actionTimeMs: number) {
    setBusyId(reminder.id);
    setNotice("");
    try {
      if (enabled) {
        const restarted: Reminder = { ...reminder, enabled: true, startedAtMs: actionTimeMs, notificationId: undefined };
        const notificationId = await scheduleReminderNotification(restarted);
        if (Platform.OS !== "web" && !notificationId) {
          setNotice("Notifications are off. Allow them in Android settings to enable this reminder.");
          return;
        }
        if (notificationId) restarted.notificationId = notificationId;
        await persist(reminders.map((item) => (item.id === reminder.id ? restarted : item)));
      } else {
        await cancelReminderNotification(reminder.notificationId);
        const paused = { ...reminder, enabled: false, notificationId: undefined };
        await persist(reminders.map((item) => (item.id === reminder.id ? paused : item)));
      }
    } catch {
      setNotice("That reminder couldn’t be updated. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function removeReminder(reminder: Reminder) {
    setBusyId(reminder.id);
    try {
      await cancelReminderNotification(reminder.notificationId);
      await persist(reminders.filter((item) => item.id !== reminder.id));
      setNotice("");
    } catch {
      setNotice("That reminder couldn’t be removed. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  function chooseInterval(choice: IntervalChoice) {
    setIntervalChoice(choice);
    setNotice("");
  }

  const formattedNextTime = nextReminder
    ? new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(nextReminder.nextAt))
    : "";

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]} containerClassName="bg-[#F7F8F5]">
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={styles.brandIcon}>
                {Platform.OS === "web" ? (
                  <Image source={{ uri: ICON_PREVIEW_URI }} style={styles.brandImage} resizeMode="cover" />
                ) : (
                  <Image source={BRAND_MARK} style={styles.nativeBrandMark} resizeMode="contain" />
                )}
              </View>
              <Text style={styles.brandName}>nudge</Text>
              <View style={styles.brandSpacer} />
              <Text style={styles.brandCaption}>YOUR DAY, GENTLY</Text>
            </View>
            <Text style={styles.headline}>Remember the{ "\n" }little things.</Text>
            <Text style={styles.subhead}>A small nudge for anything on your mind.</Text>
          </View>

          <View style={styles.nextCard}>
            <View style={styles.nextCardTop}>
              <View>
                <Text style={styles.nextEyebrow}>{nextReminder ? "COMING UP NEXT" : "A FRESH START"}</Text>
                {nextReminder ? (
                  <Text style={styles.nextTitle} numberOfLines={2}>{nextReminder.reminder.text}</Text>
                ) : (
                  <Text style={styles.nextTitle}>Nothing queued yet</Text>
                )}
              </View>
              <View style={styles.nextIconCircle}>
                <Ionicons name="time-outline" size={22} color={COLORS.white} />
              </View>
            </View>
            <View style={styles.nextDivider} />
            <View style={styles.nextCardBottom}>
              <Text style={styles.nextMeta}>
                {nextReminder
                  ? `${formatRelativeTime(nextReminder.nextAt, nowMs)}  ·  ${formattedNextTime}`
                  : "Add a reminder and we’ll take it from here."}
              </Text>
              <View style={styles.activeCountPill}>
                <View style={styles.activeCountDot} />
                <Text style={styles.activeCountText}>{activeReminders.length} active</Text>
              </View>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Create a reminder</Text>
            <Text style={styles.sectionStep}>01 / SET IT UP</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.fieldLabel}>WHAT DO YOU WANT TO REMEMBER?</Text>
            <TextInput
              value={text}
              onChangeText={(value) => { setText(value); setNotice(""); }}
              placeholder="Type what you want to remember"
              placeholderTextColor="#A2AEAA"
              style={styles.textInput}
              maxLength={80}
              returnKeyType="done"
              onSubmitEditing={addReminder}
              accessibilityLabel="What do you want to remember?"
            />

            <View style={styles.formRule} />
            <View style={styles.intervalHeading}>
              <View>
                <Text style={styles.fieldLabel}>REMIND ME</Text>
                <Text style={styles.intervalTitle}>How often?</Text>
              </View>
              <View style={styles.intervalIcon}>
                <Ionicons name="repeat-outline" size={19} color={COLORS.teal} />
              </View>
            </View>

            <View style={styles.presetGrid}>
              {INTERVAL_PRESETS.map((preset) => {
                const selected = intervalChoice === preset.seconds;
                return (
                  <Pressable
                    key={preset.seconds}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => chooseInterval(preset.seconds)}
                    style={[styles.presetChip, selected && styles.presetChipSelected]}
                  >
                    <Text style={[styles.presetText, selected && styles.presetTextSelected]}>{preset.label}</Text>
                  </Pressable>
                );
              })}
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: intervalChoice === "custom" }}
                onPress={() => chooseInterval("custom")}
                style={[styles.presetChip, intervalChoice === "custom" && styles.presetChipSelected]}
              >
                <Text style={[styles.presetText, intervalChoice === "custom" && styles.presetTextSelected]}>Custom</Text>
              </Pressable>
            </View>

            {intervalChoice === "custom" && (
              <View style={styles.customRow}>
                <TextInput
                  value={customAmount}
                  onChangeText={setCustomAmount}
                  keyboardType="number-pad"
                  style={styles.customInput}
                  maxLength={3}
                  accessibilityLabel="Custom repeat interval amount"
                />
                {(["minutes", "hours", "days"] as const).map((unit) => {
                  const selected = customUnit === unit;
                  return (
                    <Pressable
                      key={unit}
                      onPress={() => setCustomUnit(unit)}
                      style={[styles.unitChip, selected && styles.unitChipSelected]}
                    >
                      <Text style={[styles.unitText, selected && styles.unitTextSelected]}>
                        {unit === "minutes" ? "min" : unit === "hours" ? "hr" : "day"}
                      </Text>
                    </Pressable>
                  );
                })}
                <Text style={styles.customPreview}>
                  {customIntervalSeconds ? formatInterval(customIntervalSeconds) : "1 min – 7 days"}
                </Text>
              </View>
            )}

            <Pressable
              onPress={addReminder}
              disabled={!canAdd || !loaded || adding}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.addButton,
                (!canAdd || !loaded || adding) && styles.addButtonDisabled,
                pressed && canAdd && styles.pressed,
              ]}
            >
              <Ionicons name="add" size={21} color={COLORS.white} />
              <Text style={styles.addButtonText}>{adding ? "Adding…" : "Add reminder"}</Text>
              <Ionicons name="arrow-forward" size={17} color={COLORS.white} style={styles.addButtonArrow} />
            </Pressable>
            {!!notice && <Text style={styles.notice}>{notice}</Text>}
          </View>

          <View style={styles.listHeader}>
            <View>
              <Text style={styles.sectionTitle}>Your reminders</Text>
              <Text style={styles.listSubtitle}>{reminders.length === 0 ? "Your list starts with one small step." : `${reminders.length} ${reminders.length === 1 ? "reminder" : "reminders"} saved on this device`}</Text>
            </View>
            <View style={styles.listCounter}>
              <Text style={styles.listCounterText}>{String(reminders.length).padStart(2, "0")}</Text>
            </View>
          </View>

          {!loaded ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color={COLORS.teal} />
              <Text style={styles.loadingText}>Loading your reminders…</Text>
            </View>
          ) : reminders.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Image source={BRAND_MARK} style={styles.emptyMark} resizeMode="contain" />
              </View>
              <View style={styles.emptyCopy}>
                <Text style={styles.emptyTitle}>Make room in your mind.</Text>
                <Text style={styles.emptyText}>Write anything above, choose a rhythm, and we’ll give you a gentle nudge.</Text>
              </View>
            </View>
          ) : (
            <View style={styles.reminderList}>
              {reminders.map((reminder) => {
                const nextAt = getNextOccurrence(reminder.startedAtMs, reminder.intervalSeconds, nowMs);
                const isBusy = busyId === reminder.id;
                return (
                  <View key={reminder.id} style={[styles.reminderCard, !reminder.enabled && styles.reminderCardPaused]}>
                    <View style={styles.reminderCardTop}>
                      <View style={[styles.reminderMark, !reminder.enabled && styles.reminderMarkPaused]}>
                        <View style={[styles.reminderMarkDot, !reminder.enabled && styles.reminderMarkDotPaused]} />
                      </View>
                      <Text style={[styles.reminderText, !reminder.enabled && styles.reminderTextPaused]} numberOfLines={2}>
                        {reminder.text}
                      </Text>
                      <Switch
                        value={reminder.enabled}
                        onValueChange={(value) => toggleReminder(reminder, value, Date.now())}
                        disabled={isBusy}
                        trackColor={{ false: "#DCE3DE", true: "#A6D1C3" }}
                        thumbColor={reminder.enabled ? COLORS.teal : "#FFFFFF"}
                        accessibilityLabel={`${reminder.enabled ? "Pause" : "Enable"} ${reminder.text}`}
                      />
                    </View>
                    <View style={styles.reminderCardBottom}>
                      <View style={styles.repeatBadge}>
                        <Ionicons name="repeat-outline" size={13} color={reminder.enabled ? COLORS.teal : COLORS.muted} />
                        <Text style={[styles.repeatBadgeText, !reminder.enabled && styles.pausedLabel]}>{formatInterval(reminder.intervalSeconds)}</Text>
                      </View>
                      <Text style={styles.nextSmall}>
                        {reminder.enabled ? `Next ${formatRelativeTime(nextAt, nowMs)}` : "Paused"}
                      </Text>
                      <Pressable
                        onPress={() => removeReminder(reminder)}
                        disabled={isBusy}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${reminder.text}`}
                        style={({ pressed }) => [styles.removeButton, pressed && styles.removePressed]}
                      >
                        <Ionicons name="trash-outline" size={17} color="#899590" />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {Platform.OS === "web" && (
            <View style={styles.previewNote}>
              <Ionicons name="phone-portrait-outline" size={16} color={COLORS.teal} />
              <Text style={styles.previewNoteText}>Browser preview cannot send alerts. Android notifications and sound require the installed app and notification permission.</Text>
            </View>
          )}

          <View style={styles.footer}>
            <View style={styles.footerLine} />
            <Text style={styles.footerText}>A little nudge can go a long way.</Text>
            <Text style={styles.footerTiny}>YOUR REMINDERS STAY ON THIS DEVICE</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 34, maxWidth: 560, width: "100%", alignSelf: "center" },
  header: { marginBottom: 22 },
  brandRow: { flexDirection: "row", alignItems: "center", marginBottom: 22 },
  brandIcon: { width: 36, height: 36, borderRadius: 13, backgroundColor: COLORS.mint, alignItems: "center", justifyContent: "center", position: "relative" },
  brandImage: { width: 36, height: 36, borderRadius: 13 },
  nativeBrandMark: { width: 27, height: 27 },
  brandName: { color: COLORS.ink, fontSize: 21, fontWeight: "800", letterSpacing: -0.8, marginLeft: 9 },
  brandSpacer: { flex: 1 },
  brandCaption: { color: COLORS.muted, fontSize: 9, fontWeight: "700", letterSpacing: 1.5 },
  headline: { color: COLORS.ink, fontSize: 34, lineHeight: 38, fontWeight: "800", letterSpacing: -1.4 },
  subhead: { color: COLORS.muted, fontSize: 14, lineHeight: 21, marginTop: 8 },
  nextCard: { backgroundColor: COLORS.teal, borderRadius: 22, padding: 20, marginBottom: 26, overflow: "hidden" },
  nextCardTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  nextEyebrow: { color: "#BEE0D5", fontSize: 9, letterSpacing: 1.6, fontWeight: "800", marginBottom: 7 },
  nextTitle: { color: COLORS.white, fontSize: 20, lineHeight: 26, fontWeight: "700", maxWidth: 250 },
  nextIconCircle: { width: 42, height: 42, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center" },
  nextDivider: { height: 1, backgroundColor: "rgba(255,255,255,0.17)", marginTop: 17, marginBottom: 13 },
  nextCardBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  nextMeta: { color: "#E1F1EA", fontSize: 12, lineHeight: 17, flex: 1 },
  activeCountPill: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.13)", borderRadius: 20, paddingHorizontal: 9, paddingVertical: 6 },
  activeCountDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#B9E5CF", marginRight: 6 },
  activeCountText: { color: COLORS.white, fontSize: 10, fontWeight: "700" },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 11 },
  sectionTitle: { color: COLORS.ink, fontSize: 18, fontWeight: "700", letterSpacing: -0.35 },
  sectionStep: { color: COLORS.muted, fontSize: 9, fontWeight: "700", letterSpacing: 1.1 },
  formCard: { backgroundColor: COLORS.paper, borderWidth: 1, borderColor: COLORS.line, borderRadius: 20, padding: 17, marginBottom: 28 },
  fieldLabel: { color: COLORS.muted, fontSize: 9, letterSpacing: 1.2, fontWeight: "800" },
  textInput: { minHeight: 48, fontSize: 16, color: COLORS.ink, fontWeight: "600", paddingVertical: 10 },
  formRule: { height: 1, backgroundColor: COLORS.line, marginTop: 5, marginBottom: 16 },
  intervalHeading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  intervalTitle: { color: COLORS.ink, fontSize: 15, fontWeight: "700", marginTop: 4 },
  intervalIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: COLORS.mint, alignItems: "center", justifyContent: "center" },
  presetGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  presetChip: { minHeight: 36, borderRadius: 13, borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.background, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  presetChipSelected: { backgroundColor: COLORS.teal, borderColor: COLORS.teal },
  presetText: { color: COLORS.muted, fontSize: 12, fontWeight: "600" },
  presetTextSelected: { color: COLORS.white, fontWeight: "700" },
  customRow: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 11 },
  customInput: { width: 54, height: 38, borderRadius: 11, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.line, textAlign: "center", fontSize: 15, fontWeight: "700", color: COLORS.ink },
  unitChip: { height: 34, paddingHorizontal: 9, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.line },
  unitChipSelected: { backgroundColor: COLORS.mint, borderColor: "#B5D5C8" },
  unitText: { color: COLORS.muted, fontSize: 11, fontWeight: "700" },
  unitTextSelected: { color: COLORS.tealDark },
  customPreview: { flex: 1, textAlign: "right", color: COLORS.teal, fontSize: 10, fontWeight: "600" },
  addButton: { minHeight: 49, borderRadius: 15, backgroundColor: COLORS.teal, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingHorizontal: 16, marginTop: 15 },
  addButtonDisabled: { backgroundColor: "#AFC4BD" },
  addButtonText: { color: COLORS.white, fontSize: 14, fontWeight: "700", marginLeft: 7 },
  addButtonArrow: { position: "absolute", right: 15 },
  pressed: { opacity: 0.84, transform: [{ scale: 0.99 }] },
  notice: { color: COLORS.warning, backgroundColor: COLORS.warningBg, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9, fontSize: 11, lineHeight: 16, marginTop: 11 },
  listHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  listSubtitle: { color: COLORS.muted, fontSize: 11, marginTop: 4 },
  listCounter: { width: 34, height: 34, borderRadius: 12, backgroundColor: COLORS.mint, alignItems: "center", justifyContent: "center" },
  listCounterText: { color: COLORS.teal, fontSize: 12, fontWeight: "800" },
  loadingRow: { minHeight: 82, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: COLORS.paper, borderRadius: 18 },
  loadingText: { color: COLORS.muted, fontSize: 13 },
  emptyCard: { backgroundColor: COLORS.paper, borderWidth: 1, borderColor: COLORS.line, borderStyle: "dashed", borderRadius: 18, padding: 17, flexDirection: "row", alignItems: "center", gap: 13 },
  emptyIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: COLORS.mint, alignItems: "center", justifyContent: "center" },
  emptyMark: { width: 24, height: 24 },
  emptyCopy: { flex: 1 },
  emptyTitle: { color: COLORS.ink, fontSize: 13, fontWeight: "700", marginBottom: 3 },
  emptyText: { color: COLORS.muted, fontSize: 11, lineHeight: 16 },
  reminderList: { gap: 10 },
  reminderCard: { backgroundColor: COLORS.paper, borderWidth: 1, borderColor: COLORS.line, borderRadius: 18, padding: 15 },
  reminderCardPaused: { backgroundColor: "#FAFBFA" },
  reminderCardTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  reminderMark: { width: 31, height: 31, borderRadius: 11, backgroundColor: COLORS.mint, alignItems: "center", justifyContent: "center" },
  reminderMarkPaused: { backgroundColor: "#EFF1EF" },
  reminderMarkDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.teal },
  reminderMarkDotPaused: { backgroundColor: "#AAB3AF" },
  reminderText: { flex: 1, color: COLORS.ink, fontSize: 14, lineHeight: 19, fontWeight: "700" },
  reminderTextPaused: { color: COLORS.muted },
  reminderCardBottom: { flexDirection: "row", alignItems: "center", marginTop: 12, paddingLeft: 40, gap: 8 },
  repeatBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: COLORS.pale, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 5 },
  repeatBadgeText: { color: COLORS.teal, fontSize: 9, fontWeight: "700" },
  pausedLabel: { color: COLORS.muted },
  nextSmall: { flex: 1, color: COLORS.muted, fontSize: 10 },
  removeButton: { width: 29, height: 29, borderRadius: 9, backgroundColor: COLORS.background, alignItems: "center", justifyContent: "center" },
  removePressed: { backgroundColor: "#FCEBE7" },
  previewNote: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: COLORS.mint, borderRadius: 14, padding: 12, marginTop: 17 },
  previewNoteText: { flex: 1, color: COLORS.tealDark, fontSize: 10, lineHeight: 15 },
  footer: { alignItems: "center", paddingTop: 25 },
  footerLine: { width: 34, height: 2, backgroundColor: COLORS.peach, borderRadius: 2, marginBottom: 11 },
  footerText: { color: COLORS.muted, fontSize: 12, fontWeight: "600" },
  footerTiny: { color: "#A7B1AD", fontSize: 8, fontWeight: "700", letterSpacing: 1.2, marginTop: 8 },
});
