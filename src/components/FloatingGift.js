// The floating gift button — Leafhaus's own take on the floating
// promo gift in the reference app's Me screen: a gold circle with a
// little gift box drawn from plain Views, bobbing gently above the
// tab bar. Every few seconds the box OPENS: its lid lifts and tilts
// away, confetti spills out of the box, and the lid settles back.
// Tapping it opens the Me tab (vouchers live under My Benefits there).
//
// The gift is Leafhaus's own (theme colours, no icon font) — no brand
// imagery from the reference app is used anywhere here. Motion uses
// React Native's built-in Animated API; no new package. One shared
// `open` value (0..1) drives the lid and the confetti together, so
// the burst always lines up with the lid lifting.
//
// The ribbon and bow are red, not gold: the bow sits against the
// gold button behind it, so a gold ribbon disappeared into the
// background. Red is the theme's own red (#b05545).

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, TouchableOpacity, View } from 'react-native';
import { COLORS } from '../theme';
import { useLanguage } from '../i18n';

// Seven confetti dots around the gift. Each has its own colour and
// spill direction (angle); the shared `open` value is interpolated
// into each dot's outward flight and fade.
const CONFETTI_COLORS = [
  '#9c7c2e',
  '#1e3a2f',
  '#c96f4a',
  '#e8b4b8',
  '#7fb069',
  '#f4d35e',
  '#ee964b',
];
const CONFETTI = CONFETTI_COLORS.map((color, i) => {
  const angle = (i / CONFETTI_COLORS.length) * Math.PI * 2;
  return { color, dx: Math.cos(angle) * 36, dy: Math.sin(angle) * 36 };
});

export default function FloatingGift({ onPress }) {
  const bob = useRef(new Animated.Value(0)).current;
  const open = useRef(new Animated.Value(0)).current;
  const { t } = useLanguage();

  // Gentle up-down bob, forever.
  useEffect(() => {
    const bobbing = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: -8,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    bobbing.start();
    return () => bobbing.stop();
  }, [bob]);

  // The box opens every few seconds: lid lifts and tilts, confetti
  // spills out, lid closes again.
  useEffect(() => {
    const opening = Animated.loop(
      Animated.sequence([
        Animated.delay(2600),
        Animated.timing(open, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.delay(200),
        Animated.timing(open, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ])
    );
    opening.start();
    return () => opening.stop();
  }, [open]);

  return (
    <Animated.View style={[styles.float, { transform: [{ translateY: bob }] }]}>
      {CONFETTI.map((dot, i) => (
        <Animated.View
          key={i}
          testID="gift-confetti"
          style={[
            styles.confetti,
            { backgroundColor: dot.color },
            {
              opacity: open.interpolate({
                inputRange: [0, 0.5, 1],
                outputRange: [0, 1, 0],
              }),
              transform: [
                {
                  translateX: open.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, dot.dx],
                  }),
                },
                {
                  translateY: open.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, dot.dy],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
      <TouchableOpacity
        style={styles.button}
        onPress={onPress}
        testID="floating-gift"
        accessibilityRole="button"
        accessibilityLabel={t('gift.label')}
      >
        <View style={styles.gift}>
          <View style={styles.giftBody}>
            <View style={styles.giftBodyRibbon} />
          </View>
          <Animated.View
            testID="gift-lid"
            style={[
              styles.giftLid,
              {
                transform: [
                  {
                    translateY: open.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -16],
                    }),
                  },
                  {
                    translateX: open.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -5],
                    }),
                  },
                  {
                    rotate: open.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '-18deg'],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.giftBowLeft} />
            <View style={styles.giftBowRight} />
            <View style={styles.giftLidRect} />
            <View style={styles.giftLidRibbon} />
          </Animated.View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  float: {
    position: 'absolute',
    right: 16,
    bottom: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  confetti: {
    position: 'absolute',
    left: 25,
    top: 25,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  gift: {
    width: 34,
    height: 34,
  },
  giftBody: {
    position: 'absolute',
    left: 3,
    top: 14,
    width: 28,
    height: 20,
    backgroundColor: COLORS.navy,
    borderRadius: 2,
  },
  giftBodyRibbon: {
    position: 'absolute',
    left: 12,
    top: 0,
    width: 4,
    height: 20,
    backgroundColor: COLORS.red,
  },
  giftLid: {
    position: 'absolute',
    left: 1,
    top: 0,
    width: 32,
    height: 14,
  },
  giftLidRect: {
    position: 'absolute',
    left: 0,
    top: 6,
    width: 32,
    height: 8,
    backgroundColor: COLORS.navy,
    borderRadius: 2,
  },
  giftLidRibbon: {
    position: 'absolute',
    left: 14,
    top: 6,
    width: 4,
    height: 8,
    backgroundColor: COLORS.red,
  },
  giftBowLeft: {
    position: 'absolute',
    left: 8,
    top: 0,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.red,
  },
  giftBowRight: {
    position: 'absolute',
    left: 17,
    top: 0,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.red,
  },
});
