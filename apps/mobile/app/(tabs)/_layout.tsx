import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMobileStore } from '@/context/mobile-store';
import { getUniverseAsset } from '@/assets-map';
import { hapticSelection } from '@/utils/haptics';

interface TabMeta {
  routeName: string;
  label: string;
  asset?: string;
  emoji?: string;
  wendyOnly?: boolean;
}

const TAB_ITEMS: TabMeta[] = [
  { routeName: 'index', label: 'Resumen', asset: 'resumen.png' },
  { routeName: 'calendar', label: 'Tu Mes', asset: '3d-payment-deadline.png' },
  { routeName: 'universe', label: 'Universo', asset: 'luna.png' },
  { routeName: 'wendy', label: 'Wendy VIP 💖', emoji: '💖', asset: '3d-money-bag.png', wendyOnly: true },
  { routeName: 'profile', label: 'Perfil', asset: '3d-financial-management.png' },
];

export default function TabsLayout() {
  const { theme, state, isLoggedIn } = useMobileStore();
  const insets = useSafeAreaInsets();
  const isWendyVip = state.profile.isWendyVip;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.colors.bg },
      }}
      tabBar={({ state: navState, navigation }) => {
        if (!isLoggedIn) {
          return null;
        }

        const visibleTabs = TAB_ITEMS.filter((t) => !t.wendyOnly || isWendyVip);
        const currentRouteName = navState.routes[navState.index]?.name;

        return (
          <View
            style={[
              styles.tabBarContainer,
              {
                backgroundColor: theme.colors.surface,
                borderTopColor: theme.colors.border,
                paddingBottom: Math.max(insets.bottom, 10),
              },
            ]}
          >
            {visibleTabs.map((item) => {
              const isFocused = currentRouteName === item.routeName;
              const isWendyTab = item.routeName === 'wendy';

              return (
                <Pressable
                  key={item.routeName}
                  onPress={() => {
                    hapticSelection();
                    if (!isFocused) {
                      navigation.navigate(item.routeName as never);
                    }
                  }}
                  style={[
                    styles.tabButton,
                    isFocused && {
                      backgroundColor: theme.colors.accentSoftBg,
                      borderColor: theme.colors.borderAccent,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <View style={styles.iconWrap}>
                    {item.asset ? (
                      <Image
                        source={getUniverseAsset(item.asset)}
                        style={styles.tabIcon}
                        contentFit="contain"
                      />
                    ) : (
                      <Text style={{ fontSize: 18 }}>{item.emoji}</Text>
                    )}
                    {isWendyTab ? (
                      <View style={styles.vipDot}>
                        <Text style={{ fontSize: 9 }}>💖</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.tabLabel,
                      {
                        color: isFocused
                          ? theme.colors.accentBright
                          : theme.colors.textMuted,
                        fontWeight: isFocused ? '800' : '600',
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        );
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Resumen' }} />
      <Tabs.Screen name="calendar" options={{ title: 'Tu Mes' }} />
      <Tabs.Screen name="universe" options={{ title: 'Universo' }} />
      <Tabs.Screen
        name="wendy"
        options={{
          title: 'Wendy VIP 💖',
          href: isWendyVip ? '/(tabs)/wendy' : null,
        }}
      />
      <Tabs.Screen name="profile" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 14,
    gap: 3,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  iconWrap: {
    position: 'relative',
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIcon: {
    width: 24,
    height: 24,
  },
  vipDot: {
    position: 'absolute',
    top: -4,
    right: -8,
  },
  tabLabel: {
    fontSize: 10.5,
  },
});
