import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { useT } from '../data/languageStore';

const TAB_LABELS = {
  sk: {
    Home: 'Domov',
    Group: 'Skupina',
    Matches: 'Zhody',
  },
  en: {
    Home: 'Home',
    Group: 'Group',
    Matches: 'Matches',
  },
};

// Vlastná spodná navigácia (3 záložky) podľa dizajnu:
// domov • skupina • zhody (s červenou bodkou)
// Pôvodné menu (3 čiarky / Filters) bolo odstránené z lišty –
// filtre a prispôsobenie sú teraz v pravom hornom rohu Home obrazovky.
export default function CustomTabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  const { lang } = useT();
  const labels = TAB_LABELS[lang] || TAB_LABELS.sk;

  const tabs = [
    {
      key: 'Home',
      label: labels.Home,
      render: (active) => (
        <Ionicons
          name={active ? 'home' : 'home-outline'}
          size={28}
          color={active ? colors.primary : colors.textMuted}
        />
      ),
    },
    {
      key: 'Group',
      label: labels.Group,
      render: (active) => (
        <MaterialCommunityIcons
          name="account-group"
          size={30}
          color={active ? colors.primary : colors.textMuted}
        />
      ),
    },
    {
      key: 'Matches',
      label: labels.Matches,
      badge: true,
      render: (active) => (
        <View>
          <MaterialCommunityIcons
            name={active ? 'heart' : 'heart-outline'}
            size={28}
            color={active ? colors.primary : colors.textMuted}
          />
          <View style={styles.badge} />
        </View>
      ),
    },
    // Filtre (pôvodné menu / 3 čiarky) boli odstránené z lišty –
    // sú dostupné cez tlačidlo v pravom hornom rohu Home obrazovky.
  ];

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      {tabs.map((tab, index) => {
        // Keď sú otvorené Filtre (prístupné z Home), ako aktívna sa
        // zvýrazní ikona Domov – filtre sú súčasťou Home obrazovky.
        const activeRoute = state.routes[state.index];
        const active =
          state.index === index ||
          (tab.key === 'Home' && activeRoute?.name === 'Filters');
        return (
          <Pressable
            key={tab.key}
            style={styles.tab}
            onPress={() => {
              const route = state.routes[index];
              navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (state.index !== index) navigation.navigate(route.name);
            }}
            accessibilityLabel={tab.label}
          >
            {tab.render(active)}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.tabBar,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: '#26262B',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  badge: {
    position: 'absolute',
    top: -1,
    right: -3,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
});