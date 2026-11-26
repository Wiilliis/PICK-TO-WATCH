import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  StatusBar,
  TextInput,
  Share,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { colors } from '../theme/colors';
import {
  useRoom,
  ensureRoomSynced,
  refreshRoomFromApi,
  updateRoomOnApi,
  joinRoomByCode,
  createNewRoom,
} from '../data/roomStore';
import { useT } from '../data/languageStore';
import useIsDesktop from '../hooks/useIsDesktop';

const EXTRA_STRINGS = {
  sk: {
    copyFailed: 'Nepodarilo sa skopírovať kód.',
    shareMessage: (code) => `Pridaj sa do mojej Pick to Watch skupiny! Kód izby: ${code}`,
    newRoomCreated: (code) => `Vytvorená nová izba ${code}.`,
    joinFailed: 'Nepodarilo sa pripojiť do izby.',
    joinedRoom: (code) => `Pripojené k izbe ${code}.`,
    joinError: 'Chyba pri pripájaní do izby.',
    roomReady: (code, members, cap) => `Izba ${code} (${members}/${cap} členov) je pripravená.`,
    genNewCodeLabel: 'Vygenerovať nový kód izby',
    decreaseCapLabel: 'Zmenšiť limit miestnosti',
    increaseCapLabel: 'Zväčšiť limit miestnosti',
  },
  en: {
    copyFailed: 'Failed to copy room code.',
    shareMessage: (code) => `Join my Pick to Watch group! Room code: ${code}`,
    newRoomCreated: (code) => `Created a new room ${code}.`,
    joinFailed: 'Failed to join the room.',
    joinedRoom: (code) => `Joined room ${code}.`,
    joinError: 'Error while joining the room.',
    roomReady: (code, members, cap) => `Room ${code} (${members}/${cap} members) is ready.`,
    genNewCodeLabel: 'Generate a new room code',
    decreaseCapLabel: 'Decrease room capacity',
    increaseCapLabel: 'Increase room capacity',
  },
};

export default function GroupScreen({ navigation }) {
  const isDesktop = useIsDesktop();
  const room = useRoom();
  const { lang, t } = useT();
  const extra = EXTRA_STRINGS[lang] || EXTRA_STRINGS.sk;

  const [copied, setCopied] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);

  const memberCount = Number(room?.members) || 1;
  const capacity = Math.max(2, Number(room?.capacity) || 3);
  const activeCode = room?.code || 'PICK-8842';

  useEffect(() => {
    ensureRoomSynced();
  }, []);

  useEffect(() => {
    if (!activeCode || joining) return;
    let active = true;

    const tick = async () => {
      if (!active) return;
      await refreshRoomFromApi(activeCode);
    };

    const interval = setInterval(tick, 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [activeCode, joining]);

  const showBanner = (text, isError = false) => {
    setStatusBanner({ text, isError });
  };

  const copyCode = async () => {
    try {
      await Clipboard.setStringAsync(activeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (e) {
      showBanner(extra.copyFailed, true);
    }
  };

  const shareInvite = async () => {
    try {
      await Share.share({
        message: extra.shareMessage(activeCode),
      });
    } catch (e) {
      // používateľ zavrel okno zdieľania
    }
  };

  const handleNewRoom = async () => {
    const fresh = await createNewRoom();
    showBanner(extra.newRoomCreated(fresh.code));
  };

  const joinRoom = async () => {
    if (joining) return;
    setJoining(true);
    setStatusBanner(null);

    try {
      const result = await joinRoomByCode(joinCode);
      if (!result?.ok) {
        showBanner(result?.message || extra.joinFailed, true);
      } else {
        const targetCode = result.room?.code || joinCode.trim().toUpperCase();
        setJoinCode('');
        await refreshRoomFromApi(targetCode);
        showBanner(result.message || extra.joinedRoom(targetCode));
      }
    } catch (e) {
      showBanner(extra.joinError, true);
    } finally {
      setJoining(false);
    }
  };

  const changeCapacity = (delta) => {
    const nextCapacity = Math.max(memberCount, Math.min(8, capacity + delta));
    updateRoomOnApi({ capacity: nextCapacity });
  };

  const toggleMatchRule = () => {
    const nextRule = room?.matchRule === 'all' ? 'any2' : 'all';
    updateRoomOnApi({ matchRule: nextRule });
  };

  const handleStartMatch = async () => {
    await updateRoomOnApi({ isMatchStarted: true });

    if (navigation?.navigate) {
      navigation.navigate('Home');
    } else {
      showBanner(extra.roomReady(activeCode, memberCount, capacity));
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar barStyle="light-content" />

      <Text style={styles.title}>{t.groupTitle}</Text>
      <Text style={styles.subtitle}>{t.groupSubtitle}</Text>

      {statusBanner && (
        <View
          style={[
            styles.banner,
            statusBanner.isError ? styles.bannerError : styles.bannerOk,
          ]}
        >
          <MaterialCommunityIcons
            name={statusBanner.isError ? 'alert-circle' : 'check-circle'}
            size={18}
            color="#FFFFFF"
          />
          <Text style={styles.bannerText}>{statusBanner.text}</Text>
        </View>
      )}

      <View style={isDesktop && styles.columns}>
        <View style={isDesktop && styles.column}>
          {/* Kód izby + nový kód + kopírovať + zdieľať */}
          <View style={styles.codeCard}>
            <View>
              <Text style={styles.codeLabel}>{t.roomCode}</Text>
              <Text style={styles.codeValue}>{activeCode}</Text>
            </View>
            <View style={styles.codeBtns}>
              <Pressable
                style={styles.shareBtn}
                onPress={handleNewRoom}
                accessibilityLabel={extra.genNewCodeLabel}
              >
                <MaterialCommunityIcons name="refresh" size={20} color={colors.text} />
              </Pressable>
              <Pressable style={styles.copyBtn} onPress={copyCode}>
                <MaterialCommunityIcons
                  name={copied ? 'check' : 'content-copy'}
                  size={18}
                  color="#0B0B0D"
                />
                <Text style={styles.copyText}>
                  {copied ? t.copied : t.copy}
                </Text>
              </Pressable>
              <Pressable style={styles.shareBtn} onPress={shareInvite}>
                <MaterialCommunityIcons
                  name="share-variant"
                  size={20}
                  color={colors.text}
                />
              </Pressable>
            </View>
          </View>

          {/* Pripojenie sa k existujúcej izbe */}
          <Text style={styles.sectionTitle}>{t.haveFriendCode}</Text>
          <View style={styles.joinRow}>
            <TextInput
              style={styles.joinInput}
              placeholder={t.enterRoomCode}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              autoCorrect={false}
              value={joinCode}
              onChangeText={setJoinCode}
              maxLength={16}
            />
            <Pressable
              style={[styles.joinBtn, joining && { opacity: 0.6 }]}
              onPress={joinRoom}
              disabled={joining}
            >
              <Text style={styles.joinBtnText}>
                {joining ? t.joining : t.join}
              </Text>
            </Pressable>
          </View>

          {/* Kapacita miestnosti */}
          <Text style={styles.sectionTitle}>{t.roomCapacity}</Text>
          <View style={styles.capacityCard}>
            <View style={styles.capacityIcon}>
              <MaterialCommunityIcons
                name="account-group"
                size={26}
                color={colors.primary}
              />
            </View>

            <View style={styles.capacityInfo}>
              <Text style={styles.capacityLabel}>{t.membersCount}</Text>
              <Text style={styles.capacityValue}>
                {memberCount} / {capacity}
              </Text>
              <View style={styles.dotsRow}>
                {Array.from({ length: capacity }).map((_, i) => (
                  <View
                    key={i}
                    style={[styles.dot, i < memberCount && styles.dotActive]}
                  />
                ))}
              </View>
            </View>

            <View style={styles.stepper}>
              <Pressable
                style={[
                  styles.stepBtn,
                  capacity <= Math.max(2, memberCount) && styles.stepBtnDisabled,
                ]}
                onPress={() => changeCapacity(-1)}
                disabled={capacity <= Math.max(2, memberCount)}
                accessibilityLabel={extra.decreaseCapLabel}
              >
                <MaterialCommunityIcons name="minus" size={20} color="#FFFFFF" />
              </Pressable>
              <Pressable
                style={[styles.stepBtn, capacity >= 8 && styles.stepBtnDisabled]}
                onPress={() => changeCapacity(1)}
                disabled={capacity >= 8}
                accessibilityLabel={extra.increaseCapLabel}
              >
                <MaterialCommunityIcons name="plus" size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          <Pressable style={styles.ruleToggle} onPress={toggleMatchRule}>
            <MaterialCommunityIcons
              name="heart-multiple"
              size={18}
              color={colors.primary}
            />
            <Text style={styles.ruleToggleText}>
              {t.matchAt}{' '}
              {room?.matchRule === 'all'
                ? `${t.matchAllInRoom} (${memberCount})`
                : t.matchAtLeast2}
            </Text>
            <Text style={styles.ruleToggleAction}>{t.change}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.startBtn, pressed && { opacity: 0.8 }]}
            onPress={handleStartMatch}
          >
            <MaterialCommunityIcons
              name="play-circle"
              size={22}
              color="#FFFFFF"
            />
            <Text style={styles.startText}>{t.startMatch}</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  contentDesktop: {
    maxWidth: 1100,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 36,
  },
  columns: {
    flexDirection: 'row',
    gap: 28,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  column: {
    flex: 1,
    maxWidth: 620,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 15,
    marginTop: 4,
    marginBottom: 16,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    marginBottom: 18,
  },
  bannerOk: {
    backgroundColor: 'rgba(46, 204, 113, 0.2)',
    borderWidth: 1,
    borderColor: '#2ECC71',
  },
  bannerError: {
    backgroundColor: 'rgba(255, 46, 60, 0.2)',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  bannerText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  codeCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    marginBottom: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
  },
  codeValue: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
    marginTop: 2,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#C9C9CE',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
  },
  copyText: {
    color: '#0B0B0D',
    fontSize: 13,
    fontWeight: '800',
  },
  codeBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shareBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.cardDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#3A3A3E',
  },
  joinRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 26,
  },
  joinInput: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
    borderWidth: 1,
    borderColor: '#3A3A3E',
  },
  joinBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 14,
  },
  capacityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    marginBottom: 12,
  },
  capacityIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,46,60,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  capacityInfo: {
    flex: 1,
  },
  capacityLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  capacityValue: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
    marginTop: 2,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#3A3A3E',
  },
  dotActive: {
    backgroundColor: colors.success,
  },
  stepper: {
    flexDirection: 'row',
    gap: 8,
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.cardDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#3A3A3E',
  },
  stepBtnDisabled: {
    opacity: 0.35,
  },
  ruleToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
  },
  ruleToggleText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  ruleToggleAction: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: 14,
    marginTop: 26,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  startText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
});