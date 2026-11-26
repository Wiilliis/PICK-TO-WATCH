import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import Logo from './Logo';

export default function AnimatedBrandLogo({ logoProps = { size: 180, iconSize: 98 } }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.86)).current;
  const translateY = useRef(new Animated.Value(10)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 75,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.04,
          duration: 950,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 950,
          useNativeDriver: true,
        }),
      ])
    );

    const timer = setTimeout(() => {
      pulseLoop.start();
    }, 500);

    return () => {
      clearTimeout(timer);
      pulseLoop.stop();
    };
  }, []);

  return (
    <Animated.View
      style={{
        alignItems: 'center',
        opacity,
        transform: [
          { translateY },
          { scale: Animated.multiply(scale, pulse) },
        ],
      }}
    >
      <Logo {...logoProps} />
    </Animated.View>
  );
}