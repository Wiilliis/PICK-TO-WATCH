import React, {
  forwardRef,
  useImperativeHandle,
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react';
import { StyleSheet, useWindowDimensions, View, Text, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

const FLY_FACTOR = 1.5;
const BUTTON_FLY_MS = 260;
const SPRING = { damping: 20, stiffness: 220, mass: 0.7 };
const LOWER_SCALE_STEP = 0.05;
const LOWER_Y_STEP = 14;

function SwipeCard({
  item,
  depth,
  isTop,
  renderItem,
  screenWidth,
  register,
  onSwipeDone,
}) {
  const tx = useSharedValue(0);
  const scale = useSharedValue(1 - depth * LOWER_SCALE_STEP);
  const offsetY = useSharedValue(-depth * LOWER_Y_STEP);
  const finishedRef = useRef(false);
  const itemRef = useRef(item);
  const onSwipeDoneRef = useRef(onSwipeDone);

  useEffect(() => {
    itemRef.current = item;
  }, [item]);

  useEffect(() => {
    onSwipeDoneRef.current = onSwipeDone;
  }, [onSwipeDone]);

  useEffect(() => {
    finishedRef.current = false;
    tx.value = 0;
  }, [tx]);

  useEffect(() => {
    scale.value = withSpring(1 - depth * LOWER_SCALE_STEP, SPRING);
    offsetY.value = withSpring(-depth * LOWER_Y_STEP, SPRING);
  }, [depth, scale, offsetY]);

  const finish = useCallback((dir) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onSwipeDoneRef.current?.(dir, itemRef.current);
  }, []);

  const flyOut = useCallback(
    (dir) => {
      const toX = (dir === 'right' ? 1 : -1) * screenWidth * FLY_FACTOR;
      tx.value = withTiming(toX, { duration: BUTTON_FLY_MS }, (finished) => {
        if (finished) {
          runOnJS(finish)(dir);
        }
      });
    },
    [screenWidth, tx, finish]
  );

  useEffect(() => {
    if (!isTop) return undefined;
    const api = { swipe: flyOut };
    register(api);
    return () => register(null, api);
  }, [isTop, flyOut, register]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: offsetY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <Animated.View
      pointerEvents={isTop ? 'auto' : 'none'}
      style={[
        StyleSheet.absoluteFill,
        { zIndex: 10 - depth, backfaceVisibility: 'hidden' },
        animatedStyle,
      ]}
    >
      {renderItem(item)}
    </Animated.View>
  );
}

const SwipeDeck = forwardRef(function SwipeDeck(
  {
    data = [],
    onSwiped,
    onIndexChange,
    renderItem,
    cardStyle,
    emptyText = 'Žiadne ďalšie filmy',
    onRestart,
  },
  ref
) {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const topApiRef = useRef(null);
  const onSwipedRef = useRef(onSwiped);
  const onIndexChangeRef = useRef(onIndexChange);

  useEffect(() => {
    onSwipedRef.current = onSwiped;
  }, [onSwiped]);

  useEffect(() => {
    onIndexChangeRef.current = onIndexChange;
  }, [onIndexChange]);

  useEffect(() => {
    onIndexChangeRef.current?.(index);
  }, [index]);

  const handleSwipeDone = useCallback((dir, item) => {
    setIndex((prev) => prev + 1);
    onSwipedRef.current?.(dir, item);
  }, []);

  const registerTop = useCallback((api, prevApi) => {
    if (api === null && prevApi && topApiRef.current !== prevApi) {
      return;
    }
    topApiRef.current = api;
  }, []);

  const swipe = useCallback((dir) => {
    topApiRef.current?.swipe(dir);
  }, []);

  const undo = useCallback(() => {
    setIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const reset = useCallback(() => {
    setIndex(0);
  }, []);

  useImperativeHandle(ref, () => ({ swipe, undo, reset }), [swipe, undo, reset]);

  if (index >= data.length) {
    return (
      <View style={[styles.container, cardStyle, styles.empty]}>
        <MaterialCommunityIcons name="movie-open-outline" size={64} color={colors.textMuted} />
        <Text style={styles.emptyText}>{emptyText}</Text>
        {onRestart && (
          <Pressable
            style={({ pressed }) => [styles.restartBtn, pressed && { opacity: 0.8 }]}
            onPress={onRestart}
            accessibilityLabel="Začať znova"
          >
            <MaterialCommunityIcons name="restart" size={16} color="#FFFFFF" />
            <Text style={styles.restartText}>Začať znova</Text>
          </Pressable>
        )}
      </View>
    );
  }

  const visible = [index + 2, index + 1, index].filter((i) => i < data.length);

  return (
    <View style={[styles.container, cardStyle]}>
      {visible.map((i) => {
        const item = data[i];
        const depth = i - index;
        return (
          <SwipeCard
            key={item.id ?? `card-${i}`}
            item={item}
            depth={depth}
            isTop={depth === 0}
            renderItem={renderItem}
            screenWidth={width}
            register={registerTop}
            onSwipeDone={handleSwipeDone}
          />
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: 320,
    height: 450,
    overflow: 'visible',
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    gap: 12,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  restartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 4,
  },
  restartText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});

export default SwipeDeck;