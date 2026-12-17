import React, { useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { hapticSelection } from '@/utils/haptics';

export interface PatternLockPadProps {
  accentColor: string;
  accentBright: string;
  surfaceColor: string;
  borderColor: string;
  errorColor: string;
  hasError?: boolean;
  onComplete: (nodes: number[]) => void;
  size?: number;
}

const GRID_POINTS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export function PatternLockPad({
  accentColor,
  accentBright,
  surfaceColor,
  borderColor,
  errorColor,
  hasError = false,
  onComplete,
  size = 264,
}: PatternLockPadProps) {
  const [selected, setSelected] = useState<number[]>([]);
  const selectedRef = useRef<number[]>([]);
  const padRef = useRef<View | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const cellSize = size / 3;
  const hitRadius = cellSize * 0.36;

  const centers = useMemo(
    () =>
      GRID_POINTS.map((idx) => {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        return {
          idx,
          x: col * cellSize + cellSize / 2,
          y: row * cellSize + cellSize / 2,
        };
      }),
    [cellSize]
  );

  const measureOrigin = () => {
    padRef.current?.measureInWindow((x, y) => {
      originRef.current = { x, y };
    });
  };

  const tryHit = (evt: GestureResponderEvent) => {
    const localX = evt.nativeEvent.pageX - originRef.current.x;
    const localY = evt.nativeEvent.pageY - originRef.current.y;

    for (const c of centers) {
      const dist = Math.hypot(localX - c.x, localY - c.y);
      if (dist <= hitRadius && !selectedRef.current.includes(c.idx)) {
        const next = [...selectedRef.current, c.idx];
        selectedRef.current = next;
        setSelected(next);
        hapticSelection();
        break;
      }
    }
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          measureOrigin();
          selectedRef.current = [];
          setSelected([]);
          tryHit(evt);
        },
        onPanResponderMove: (evt) => {
          tryHit(evt);
        },
        onPanResponderRelease: () => {
          const result = [...selectedRef.current];
          if (result.length > 0) {
            onComplete(result);
          }
          setTimeout(() => {
            selectedRef.current = [];
            setSelected([]);
          }, 260);
        },
      }),
    [centers, hitRadius, onComplete]
  );

  const activeStroke = hasError ? errorColor : accentBright;

  // Build connector segments between consecutive selected nodes
  const segments = useMemo(() => {
    const list: Array<{ key: string; left: number; top: number; length: number; angle: number }> = [];
    for (let i = 0; i < selected.length - 1; i++) {
      const a = centers[selected[i]];
      const b = centers[selected[i + 1]];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy);
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      list.push({
        key: `${a.idx}-${b.idx}`,
        left: (a.x + b.x) / 2 - length / 2,
        top: (a.y + b.y) / 2 - 2,
        length,
        angle,
      });
    }
    return list;
  }, [selected, centers]);

  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <View
        ref={padRef}
        onLayout={measureOrigin}
        {...panResponder.panHandlers}
        style={[
          styles.pad,
          {
            width: size,
            height: size,
            backgroundColor: surfaceColor,
            borderColor: hasError ? errorColor : borderColor,
          },
        ]}
      >
        {segments.map((seg) => (
          <View
            key={seg.key}
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: seg.left,
              top: seg.top,
              width: seg.length,
              height: 4,
              borderRadius: 2,
              backgroundColor: activeStroke,
              transform: [{ rotate: `${seg.angle}deg` }],
            }}
          />
        ))}

        {centers.map((c) => {
          const isActive = selected.includes(c.idx);
          const orderNum = selected.indexOf(c.idx) + 1;
          return (
            <View
              key={c.idx}
              pointerEvents="none"
              style={[
                styles.nodeOuter,
                {
                  left: c.x - 24,
                  top: c.y - 24,
                  borderColor: isActive ? activeStroke : borderColor,
                  backgroundColor: isActive ? `${accentColor}28` : 'rgba(255,255,255,0.03)',
                },
              ]}
            >
              <View
                style={[
                  styles.nodeInner,
                  {
                    backgroundColor: isActive ? activeStroke : borderColor,
                  },
                ]}
              />
              {isActive ? (
                <Text
                  style={{
                    position: 'absolute',
                    bottom: 2,
                    fontSize: 9,
                    fontWeight: '800',
                    color: activeStroke,
                  }}
                >
                  {orderNum}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      <Text style={{ color: '#8893a6', fontSize: 11 }}>
        Desliza conectando al menos 4 puntos
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    borderRadius: 26,
    borderWidth: 1.5,
    position: 'relative',
  },
  nodeOuter: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeInner: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
});
