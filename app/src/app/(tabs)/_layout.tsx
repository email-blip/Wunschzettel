import { Tabs } from 'expo-router'
import { useEffect } from 'react'
import { Pressable, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { TextKey } from '../../copy/texts'
import { usePushRegistration } from '../../lib/push'
import { useSession } from '../../lib/session'
import { cue } from '../../lib/sound'
import { fonts, seasonalOccasion, themeFor } from '../../lib/theme'
import { scaleFor, useT } from '../../lib/tone'

const TABS: Record<string, { icon: string; label: TextKey }> = {
  index: { icon: '🎁', label: 'tab.schenken' },
  meine: { icon: '📜', label: 'tab.meine' },
  kreise: { icon: '🏡', label: 'tab.kreise' },
  profil: { icon: '🙂', label: 'tab.profil' },
}

function TabItem({ icon, label, focused, onPress }: { icon: string; label: string; focused: boolean; onPress: () => void }) {
  const theme = themeFor(seasonalOccasion())
  const { tone } = useSession()
  const reduced = useReducedMotion()
  const pop = useSharedValue(0)
  useEffect(() => {
    if (focused && !reduced) pop.value = withSequence(withTiming(1, { duration: 110 }), withSpring(0, { damping: 7, stiffness: 240 }))
  }, [focused, pop, reduced])
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -7 * pop.value }, { scale: 1 + 0.22 * pop.value }] }))
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 58, gap: 2 }}>
      <Animated.View style={style}>
        <Text style={{ fontSize: 24 * scaleFor(tone), opacity: focused ? 1 : 0.55 }} allowFontScaling={false}>
          {icon}
        </Text>
      </Animated.View>
      <Text
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        style={{ fontFamily: fonts.bodyBold, fontSize: 12.5, color: focused ? theme.gold : theme.onSkySoft }}>
        {label}
      </Text>
      <View style={{ height: 3, width: 22, borderRadius: 2, backgroundColor: focused ? theme.gold : 'transparent' }} />
    </Pressable>
  )
}

export default function TabsLayout() {
  const t = useT()
  const insets = useSafeAreaInsets()
  const { user } = useSession()
  usePushRegistration(user?.id)
  const theme = themeFor(seasonalOccasion())

  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: theme.sky[0] } }}
      tabBar={({ state, navigateToTab }) => (
        <View
          accessibilityRole="tablist"
          style={{
            flexDirection: 'row',
            backgroundColor: theme.sky[0],
            borderTopWidth: 1,
            borderTopColor: 'rgba(255,255,255,0.14)',
            paddingBottom: Math.max(insets.bottom, 8),
            paddingTop: 6,
          }}>
          {state.routes.map((route, i) => {
            const def = TABS[route.name]
            if (!def) return null
            const focused = state.index === i
            return (
              <TabItem
                key={route.key}
                icon={def.icon}
                label={t(def.label)}
                focused={focused}
                onPress={() => {
                  if (!focused) {
                    cue('tap')
                    navigateToTab(route.key)
                  }
                }}
              />
            )
          })}
        </View>
      )}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="meine" />
      <Tabs.Screen name="kreise" />
      <Tabs.Screen name="profil" />
    </Tabs>
  )
}
