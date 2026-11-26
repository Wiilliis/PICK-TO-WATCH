import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Poster from './Poster';
import { colors } from '../theme/colors';
import { useT } from '../data/languageStore';

const MATCH_ITEM_STRINGS = {
  sk: {
    myPick: 'Tvoj výber',
    detailLabel: (title) => `Detail filmu ${title}`,
    playLabel: (title) => `Prehrať ${title}`,
  },
  en: {
    myPick: 'Your pick',
    detailLabel: (title) => `Movie details ${title}`,
    playLabel: (title) => `Play ${title}`,
  },
};

// Odznak platformy (NETFLIX / HBO MAX / ...) – farebný podľa platformy.
const PLATFORM_COLORS = {
  NETFLIX: { bg: '#0B0B0D', fg: '#E50914' },
  'HBO MAX': { bg: '#1B0B3B', fg: '#B08BE8' },
  'PRIME VIDEO': { bg: '#0B2A47', fg: '#37A6EC' },
  'DISNEY+': { bg: '#0C1E4E', fg: '#7FB2FF' },
};

function PlatformBadge({ name }) {
  const c = PLATFORM_COLORS[name] || { bg: colors.cardDark, fg: colors.text };
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.badgeText, { color: c.fg }]}>{name}</Text>
    </View>
  );
}

// Mini avatar člena – zelený, ak film označil srdcom, inak stmavený.
function VoteAvatar({ member, liked }) {
  return (
    <View style={[styles.voteWrap, !liked && styles.voteWrapOff]}>
      <View style={[styles.voteAvatar, { backgroundColor: member.color }]}>
        <Text style={styles.voteInitials}>{member.initials}</Text>
      </View>
      <View style={[styles.voteDot, { backgroundColor: liked ? colors.success : '#55555C' }]}>
        {liked ? (
          <Ionicons name="heart" size={9} color="#0B0B0D" />
        ) : (
          <Ionicons name="remove" size={10} color="#0B0B0D" />
        )}
      </View>
    </View>
  );
}

// Položka v zozname zhôd: plagát + názov + platforma + play.
// V sólo miestnosti (jeden člen) sa namiesto stĺpcov hlasov členov
// zobrazí len „Tvoj výber" – žiadne cudzie mená ani zlomky 3/3.
// Celý riadok je klikateľný (onPress) – otvorí detail filmu s popisom.
export default function MatchListItem({ match, members = [], onPlay, onPress }) {
  const { lang } = useT();
  const s = MATCH_ITEM_STRINGS[lang] || MATCH_ITEM_STRINGS.sk;

  const likedBy = match.likedBy || [];
  const matched = likedBy.length;
  const total = members.length || match.total || matched;
  const isFull = matched >= total;
  const solo = members.length <= 1;

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onPress}
      accessibilityLabel={s.detailLabel(match.title ?? '')}
    >
      <Poster movie={match} style={styles.thumb} borderRadius={12} showTitle={false} />

      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {match.title}
          </Text>
          {match.rating != null && (
            <View style={styles.rating}>
              <Ionicons name="star" size={12} color={colors.gold} />
              <Text style={styles.ratingText}>{match.rating.toFixed(1)}</Text>
            </View>
          )}
        </View>

        <Text style={styles.meta}>
          {match.genres} • {match.duration}
        </Text>

        <View style={styles.badgeRow}>
          {match.platform ? <PlatformBadge name={match.platform} /> : null}
          {solo ? (
            <View style={styles.myPick}>
              <Ionicons name="heart" size={11} color={colors.success} />
              <Text style={styles.myPickText}>{s.myPick}</Text>
            </View>
          ) : (
            <>
              {/* Porovnanie: kto film označil (zelený) a kto nie (stmavený) */}
              {members.map((m) => (
                <VoteAvatar key={m.id} member={m} liked={likedBy.includes(m.id)} />
              ))}
              <Text style={[styles.match, isFull ? styles.matchFull : styles.matchPartial]}>
                {matched}/{total}
              </Text>
            </>
          )}
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [styles.play, pressed && { opacity: 0.7 }]}
        onPress={() => onPlay && onPlay(match)}
        accessibilityLabel={s.playLabel(match.title ?? '')}
      >
        <Ionicons name="play" size={26} color="#FFFFFF" />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 10,
    marginBottom: 14,
    gap: 12,
  },
  rowPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.995 }],
  },
  thumb: {
    // Presný pomer plagátu 2:3 (64 × 96) – resizeMode="cover" potom
    // zobrazí CELÝ plagát bez orezania (žiadny „zoom" do stredu).
    width: 64,
    height: 96,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
    flex: 1,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '800',
  },
  meta: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 5,
  },
  voteWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  voteWrapOff: {
    opacity: 0.35,
  },
  voteAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.card,
  },
  voteInitials: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  voteDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
    borderWidth: 2,
    borderColor: colors.card,
  },
  match: {
    fontSize: 13,
    fontWeight: '800',
    fontStyle: 'italic',
    marginLeft: 2,
  },
  matchFull: {
    color: colors.success,
  },
  matchPartial: {
    color: colors.gold,
  },
  badge: {
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  // Sólo: malý odznak „Tvoj výber" namiesto stĺpcov členov
  myPick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(31,169,85,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  myPickText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '800',
  },
  play: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },
});