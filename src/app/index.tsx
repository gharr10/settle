import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  Animated, Easing,
  KeyboardAvoidingView, Platform, SafeAreaView,
  ScrollView,
  StyleSheet, Text,
  TextInput, TouchableOpacity,
  View
} from 'react-native';

const C = {
  bg: '#F7F3EE',
  surface: '#FFFFFF',
  border: '#E8DDD0',
  borderLight: '#F0E8E0',
  text: '#1A1108',
  muted: '#9A8878',
  faint: '#C0B0A0',
  accent: '#C47A3A',
  accentLight: '#F5EBE0',
  dark: '#1A1108',
};

const GATE_MINUTES = 15;

type Entry = {
  id: string;
  app: string;
  avoiding: string;
  expecting: string;
  found: string;
  worthIt: string;
  ts: number;
};

type Tab = 'gate' | 'log' | 'checkin';

export default function App() {
  const [tab, setTab] = useState<Tab>('gate');
  const [phase, setPhase] = useState<'before' | 'waiting' | 'after'>('before');
  const [seconds, setSeconds] = useState(GATE_MINUTES * 60);
  const [timerActive, setTimerActive] = useState(false);
  const [avoiding, setAvoiding] = useState('');
  const [expecting, setExpecting] = useState('');
  const [found, setFound] = useState('');
  const [worthIt, setWorthIt] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [checkinAnswer, setCheckinAnswer] = useState('');
  const [checkinDone, setCheckinDone] = useState(false);
  const timerRef = useRef<any>(null);
  const progressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    loadEntries();
  }, []);

  useEffect(() => {
    if (timerActive && seconds > 0) {
      timerRef.current = setTimeout(() => setSeconds(s => s - 1), 1000);
    } else if (timerActive && seconds === 0) {
      setTimerActive(false);
      setPhase('after');
    }
    return () => clearTimeout(timerRef.current);
  }, [timerActive, seconds]);

  const loadEntries = async () => {
    try {
      const raw = await AsyncStorage.getItem('settle_entries');
      if (raw) setEntries(JSON.parse(raw));
    } catch {}
  };

  const saveEntry = async () => {
    const entry: Entry = {
      id: Date.now().toString(),
      app: 'Instagram',
      avoiding,
      expecting,
      found,
      worthIt,
      ts: Date.now(),
    };
    const updated = [entry, ...entries];
    setEntries(updated);
    try {
      await AsyncStorage.setItem('settle_entries', JSON.stringify(updated));
    } catch {}
    setAvoiding('');
    setExpecting('');
    setFound('');
    setWorthIt('');
    setPhase('before');
    setSeconds(GATE_MINUTES * 60);
    setTab('log');
  };

  const startTimer = () => {
    if (!avoiding.trim()) return;
    setPhase('waiting');
    setTimerActive(true);
    Animated.timing(progressAnim, {
      toValue: 0,
      duration: GATE_MINUTES * 60 * 1000,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();
  };

  const skipTimer = () => {
    clearTimeout(timerRef.current);
    setTimerActive(false);
    setPhase('after');
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const timeAgo = (ts: number) => {
    const d = Date.now() - ts;
    if (d < 3600000) return `${Math.floor(d / 60000)}m ago`;
    if (d < 86400000) return `${Math.floor(d / 3600000)}h ago`;
    return `${Math.floor(d / 86400000)}d ago`;
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />

      {/* CONTENT */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 80 }}
          keyboardShouldPersistTaps="handled"
        >

          {/* GATE TAB */}
          {tab === 'gate' && (
            <View>
              {/* Dark header */}
              <View style={styles.header}>
                <View style={styles.appIconWrap}>
                  <Text style={styles.appIconText}>IG</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.headerSub}>you reached for</Text>
                  <Text style={styles.headerApp}>Instagram</Text>
                </View>
                {phase === 'waiting' && (
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.timerNum}>{formatTime(seconds)}</Text>
                    <Text style={styles.timerLabel}>remaining</Text>
                  </View>
                )}
                {phase === 'before' && (
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.timerNum}>{GATE_MINUTES}</Text>
                    <Text style={styles.timerLabel}>min</Text>
                  </View>
                )}
              </View>

              {/* Timer progress bar */}
              {phase === 'waiting' && (
                <View style={styles.progressTrack}>
                  <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
                </View>
              )}

              <View style={styles.body}>

                {/* BEFORE phase */}
                {phase === 'before' && (
                  <>
                    <View style={styles.card}>
                      <Text style={styles.qLabel}>WHAT ARE YOU ACTUALLY AVOIDING RIGHT NOW?</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="be honest with yourself..."
                        placeholderTextColor={C.faint}
                        multiline
                        value={avoiding}
                        onChangeText={setAvoiding}
                      />
                    </View>

                    <View style={styles.card}>
                      <Text style={styles.qLabel}>WHAT DO YOU THINK YOU'LL FIND IN THERE?</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="what are you expecting..."
                        placeholderTextColor={C.faint}
                        multiline
                        value={expecting}
                        onChangeText={setExpecting}
                      />
                    </View>

                    <View style={styles.reflectionBox}>
                      <Text style={styles.reflectionText}>
                        sit with this for a moment.{'\n'}the answers are already in what you wrote.
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[styles.primaryBtn, !avoiding.trim() && { opacity: 0.4 }]}
                      onPress={startTimer}
                      disabled={!avoiding.trim()}
                    >
                      <Text style={styles.primaryBtnText}>start the 15 minutes</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.secondaryBtn}>
                      <Text style={styles.secondaryBtnText}>actually, i'm good</Text>
                    </TouchableOpacity>
                  </>
                )}

                {/* WAITING phase */}
                {phase === 'waiting' && (
                  <>
                    <View style={styles.waitingCard}>
                      <Text style={styles.waitingTitle}>{formatTime(seconds)}</Text>
                      <Text style={styles.waitingSubtitle}>time remaining</Text>
                      <View style={styles.divider} />
                      <Text style={styles.waitingQ}>you said you were avoiding:</Text>
                      <Text style={styles.waitingAnswer}>"{avoiding}"</Text>
                      {expecting ? (
                        <>
                          <Text style={styles.waitingQ}>you were expecting to find:</Text>
                          <Text style={styles.waitingAnswer}>"{expecting}"</Text>
                        </>
                      ) : null}
                    </View>

                    <View style={styles.reflectionBox}>
                      <Text style={styles.reflectionText}>
                        stay here for now.{'\n'}what you're avoiding will still be there after.{'\n'}so will Instagram.
                      </Text>
                    </View>

                    <TouchableOpacity style={styles.secondaryBtn} onPress={skipTimer}>
                      <Text style={styles.secondaryBtnText}>i still want to go back now</Text>
                    </TouchableOpacity>
                  </>
                )}

                {/* AFTER phase */}
                {phase === 'after' && (
                  <>
                    <Text style={styles.afterTitle}>you went back.</Text>
                    <Text style={styles.afterSub}>how was it?</Text>

                    <View style={styles.card}>
                      <Text style={styles.qLabel}>WHAT DID YOU ACTUALLY FIND IN THERE?</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="was it what you expected..."
                        placeholderTextColor={C.faint}
                        multiline
                        value={found}
                        onChangeText={setFound}
                      />
                    </View>

                    <View style={styles.card}>
                      <Text style={styles.qLabel}>WAS IT WORTH IT?</Text>
                      <View style={styles.worthRow}>
                        {['no', 'sometimes', 'yes'].map(opt => (
                          <TouchableOpacity
                            key={opt}
                            style={[styles.worthBtn, worthIt === opt && styles.worthBtnSelected]}
                            onPress={() => setWorthIt(opt)}
                          >
                            <Text style={[styles.worthBtnText, worthIt === opt && styles.worthBtnTextSelected]}>
                              {opt}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    <TouchableOpacity
                      style={[styles.primaryBtn, (!found.trim() || !worthIt) && { opacity: 0.4 }]}
                      onPress={saveEntry}
                      disabled={!found.trim() || !worthIt}
                    >
                      <Text style={styles.primaryBtnText}>save and close</Text>
                    </TouchableOpacity>
                  </>
                )}

                <Text style={styles.disclaimer}>
                  settle. doesn't analyse you.{'\n'}it just listens.
                </Text>

              </View>
            </View>
          )}

          {/* LOG TAB */}
          {tab === 'log' && (
            <View style={styles.body}>
              <Text style={styles.pageTitle}>your log.</Text>
              <Text style={styles.pageSubtitle}>your words. your patterns. nobody else's.</Text>

              {entries.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>nothing here yet.</Text>
                  <Text style={styles.emptyText}>
                    your reflections will appear here after your first session.
                  </Text>
                </View>
              ) : (
                entries.map(e => (
                  <View key={e.id} style={styles.entryCard}>
                    <View style={styles.entryHeader}>
                      <Text style={styles.entryApp}>{e.app}</Text>
                      <Text style={styles.entryTime}>{timeAgo(e.ts)}</Text>
                    </View>
                    <Text style={styles.entryLabel}>was avoiding</Text>
                    <Text style={styles.entryText}>"{e.avoiding}"</Text>
                    {e.found ? (
                      <>
                        <Text style={styles.entryLabel}>actually found</Text>
                        <Text style={styles.entryText}>"{e.found}"</Text>
                      </>
                    ) : null}
                    {e.worthIt ? (
                      <View style={[styles.worthPill, e.worthIt === 'yes' && styles.worthPillYes, e.worthIt === 'no' && styles.worthPillNo]}>
                        <Text style={styles.worthPillText}>worth it: {e.worthIt}</Text>
                      </View>
                    ) : null}
                  </View>
                ))
              )}
            </View>
          )}

          {/* CHECK IN TAB */}
          {tab === 'checkin' && (
            <View style={styles.body}>
              <Text style={styles.pageTitle}>daily check in.</Text>
              <Text style={styles.pageSubtitle}>one honest minute at the end of the day.</Text>

              {checkinDone ? (
                <View style={styles.checkinDoneCard}>
                  <Text style={styles.checkinDoneTitle}>done for today.</Text>
                  <Text style={styles.checkinDoneText}>
                    come back tomorrow.{'\n'}your answer is saved.
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.card}>
                    <Text style={styles.qLabel}>HOW WAS YOUR RELATIONSHIP WITH YOUR PHONE TODAY?</Text>
                    <TextInput
                      style={[styles.input, { minHeight: 100 }]}
                      placeholder="be honest. no judgment here..."
                      placeholderTextColor={C.faint}
                      multiline
                      value={checkinAnswer}
                      onChangeText={setCheckinAnswer}
                    />
                  </View>

                  <View style={styles.card}>
                    <Text style={styles.qLabel}>WHAT WOULD YOU DO DIFFERENTLY TOMORROW?</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="one small thing..."
                      placeholderTextColor={C.faint}
                      multiline
                    />
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryBtn, !checkinAnswer.trim() && { opacity: 0.4 }]}
                    onPress={() => setCheckinDone(true)}
                    disabled={!checkinAnswer.trim()}
                  >
                    <Text style={styles.primaryBtnText}>save check in</Text>
                  </TouchableOpacity>
                </>
              )}

              <Text style={styles.disclaimer}>
                settle. doesn't analyse you.{'\n'}it just listens.
              </Text>
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>

      {/* BOTTOM NAV */}
      <View style={styles.nav}>
        <TouchableOpacity style={styles.navBtn} onPress={() => setTab('gate')}>
          <Text style={[styles.navIcon, tab === 'gate' && styles.navIconActive]}>⏱</Text>
          <Text style={[styles.navLabel, tab === 'gate' && styles.navLabelActive]}>gate</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={() => setTab('log')}>
          <Text style={[styles.navIcon, tab === 'log' && styles.navIconActive]}>📖</Text>
          <Text style={[styles.navLabel, tab === 'log' && styles.navLabelActive]}>log</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={() => setTab('checkin')}>
          <Text style={[styles.navIcon, tab === 'checkin' && styles.navIconActive]}>✦</Text>
          <Text style={[styles.navLabel, tab === 'checkin' && styles.navLabelActive]}>check in</Text>
        </TouchableOpacity>
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: {
    backgroundColor: C.dark,
    padding: 20,
    paddingTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  appIconWrap: {
    width: 44, height: 44, borderRadius: 10,
    backgroundColor: '#251A0E',
    borderWidth: 0.5, borderColor: '#3A2A18',
    alignItems: 'center', justifyContent: 'center',
  },
  appIconText: { color: '#C4A882', fontSize: 14, fontWeight: '600' },
  headerSub: { color: '#7A6A58', fontSize: 11, marginBottom: 2 },
  headerApp: { color: '#F0E8DC', fontSize: 16, fontWeight: '500' },
  timerNum: { color: C.accent, fontSize: 22, fontWeight: '500', lineHeight: 24 },
  timerLabel: { color: '#7A6A58', fontSize: 10 },
  progressTrack: {
    height: 3, backgroundColor: '#2A1F14', width: '100%',
  },
  progressBar: {
    height: 3, backgroundColor: C.accent,
  },
  body: { padding: 20 },
  card: {
    backgroundColor: C.surface, borderWidth: 0.5,
    borderColor: C.border, borderRadius: 12,
    padding: 14, marginBottom: 12,
  },
  qLabel: {
    fontSize: 11, color: C.accent,
    fontWeight: '600', letterSpacing: 0.5, marginBottom: 8,
  },
  input: {
    fontSize: 14, color: C.text,
    minHeight: 64, textAlignVertical: 'top',
  },
  reflectionBox: {
    backgroundColor: C.accentLight, borderRadius: 10,
    padding: 14, marginBottom: 16,
  },
  reflectionText: {
    fontSize: 13, color: '#7A6050',
    lineHeight: 20, textAlign: 'center',
  },
  primaryBtn: {
    backgroundColor: C.dark, borderRadius: 12,
    padding: 14, alignItems: 'center', marginBottom: 10,
  },
  primaryBtnText: { color: '#F0E8DC', fontSize: 14, fontWeight: '500' },
  secondaryBtn: {
    borderWidth: 0.5, borderColor: C.border,
    borderRadius: 12, padding: 14,
    alignItems: 'center', marginBottom: 20,
  },
  secondaryBtnText: { color: C.muted, fontSize: 14 },
  disclaimer: {
    fontSize: 11, color: C.faint,
    textAlign: 'center', lineHeight: 17, marginTop: 8,
  },
  waitingCard: {
    backgroundColor: C.surface, borderWidth: 0.5,
    borderColor: C.border, borderRadius: 12,
    padding: 20, marginBottom: 16, alignItems: 'center',
  },
  waitingTitle: {
    fontSize: 48, fontWeight: '300',
    color: C.accent, letterSpacing: -1,
  },
  waitingSubtitle: { fontSize: 12, color: C.muted, marginBottom: 16 },
  divider: { height: 0.5, backgroundColor: C.border, width: '100%', marginBottom: 16 },
  waitingQ: { fontSize: 11, color: C.faint, marginBottom: 4, alignSelf: 'flex-start' },
  waitingAnswer: {
    fontSize: 14, color: C.text, fontStyle: 'italic',
    marginBottom: 12, alignSelf: 'flex-start',
  },
  afterTitle: { fontSize: 26, fontWeight: '600', color: C.text, marginBottom: 4 },
  afterSub: { fontSize: 13, color: C.muted, marginBottom: 20 },
  worthRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  worthBtn: {
    flex: 1, borderWidth: 0.5, borderColor: C.border,
    borderRadius: 10, padding: 10, alignItems: 'center',
  },
  worthBtnSelected: { backgroundColor: C.dark, borderColor: C.dark },
  worthBtnText: { fontSize: 13, color: C.muted },
  worthBtnTextSelected: { color: '#F0E8DC' },
  pageTitle: {
    fontSize: 28, fontWeight: '600', color: C.text, marginBottom: 4,
  },
  pageSubtitle: { fontSize: 13, color: C.muted, marginBottom: 24 },
  emptyState: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { fontSize: 20, fontWeight: '500', color: C.text, marginBottom: 8 },
  emptyText: { fontSize: 14, color: C.muted, textAlign: 'center', lineHeight: 20 },
  entryCard: {
    backgroundColor: C.surface, borderWidth: 0.5,
    borderColor: C.border, borderRadius: 12,
    padding: 16, marginBottom: 12,
  },
  entryHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10,
  },
  entryApp: { fontSize: 14, fontWeight: '500', color: C.text },
  entryTime: { fontSize: 12, color: C.faint },
  entryLabel: { fontSize: 11, color: C.faint, marginBottom: 3 },
  entryText: {
    fontSize: 13, color: C.text, fontStyle: 'italic',
    marginBottom: 10, lineHeight: 18,
  },
  worthPill: {
    alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 20, backgroundColor: C.border, marginTop: 4,
  },
  worthPillYes: { backgroundColor: '#E8F5E8' },
  worthPillNo: { backgroundColor: '#FAE8E8' },
  worthPillText: { fontSize: 11, color: C.muted },
  checkinDoneCard: {
    backgroundColor: C.accentLight, borderRadius: 12,
    padding: 24, alignItems: 'center', marginTop: 20,
  },
  checkinDoneTitle: { fontSize: 20, fontWeight: '500', color: C.text, marginBottom: 8 },
  checkinDoneText: { fontSize: 14, color: C.muted, textAlign: 'center', lineHeight: 20 },
  nav: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: C.surface,
    borderTopWidth: 0.5, borderTopColor: C.border,
    flexDirection: 'row', paddingBottom: 20, paddingTop: 10,
  },
  navBtn: { flex: 1, alignItems: 'center', gap: 3 },
  navIcon: { fontSize: 20 },
  navIconActive: { opacity: 1 },
  navLabel: { fontSize: 11, color: C.faint },
  navLabelActive: { color: C.text, fontWeight: '500' },
});
