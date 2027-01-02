import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { useTheme } from '@/lib/ThemeContext';

interface ProvinceFeature {
  name: string;
  polys: number[][][][];
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const COMPACT_GEO = require('@/assets/data/vn-provinces-compact.json') as {
  features: ProvinceFeature[];
};

const MIN_LNG = 102.0;
const MAX_LNG = 117.9;
const MIN_LAT = 7.3;
const MAX_LAT = 23.5;
const COS_MID_LAT = 0.961;

function projectSvg(lng: number, lat: number): [number, number] {
  const xNorm = ((lng - MIN_LNG) * COS_MID_LAT) / ((MAX_LNG - MIN_LNG) * COS_MID_LAT);
  const yNorm = (MAX_LAT - lat) / (MAX_LAT - MIN_LAT);
  return [+(18 + xNorm * 460).toFixed(1), +(18 + yNorm * 524).toFixed(1)];
}

const ARCHIPELAGOS = [
  { label: 'Quần đảo Hoàng Sa', lng: 112.0, lat: 16.45 },
  { label: 'Quần đảo Trường Sa', lng: 114.2, lat: 9.75 },
];

const HUBS = [
  { name: 'Hà Nội', lng: 105.85, lat: 21.03 },
  { name: 'Hải Phòng', lng: 106.68, lat: 20.84 },
  { name: 'Đà Nẵng', lng: 108.22, lat: 16.05 },
  { name: 'Nha Trang', lng: 109.19, lat: 12.24 },
  { name: 'TP.HCM', lng: 106.7, lat: 10.78 },
  { name: 'Cần Thơ', lng: 105.78, lat: 10.03 },
];

export function VietnamHeroMap() {
  const { theme, colors } = useTheme();

  const paths = useMemo(() => {
    return (COMPACT_GEO.features || []).map((p) => {
      const dParts: string[] = [];
      p.polys.forEach((poly) => {
        poly.forEach((ring) => {
          ring.forEach(([lng, lat], idx) => {
            const [x, y] = projectSvg(lng, lat);
            dParts.push(`${idx === 0 ? 'M' : 'L'}${x},${y}`);
          });
          dParts.push('Z');
        });
      });
      return { name: p.name, d: dParts.join(' ') };
    });
  }, []);

  const strokeColor = theme === 'dark' ? 'rgba(52, 211, 153, 0.7)' : 'rgba(5, 150, 105, 0.75)';
  const fillColor = theme === 'dark' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.12)';
  const labelColor = theme === 'dark' ? '#94a3b8' : '#475569';

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: theme === 'dark' ? '#041219' : '#ecfdf5',
          borderColor: colors.border,
        },
      ]}
    >
      <Svg viewBox="0 0 500 560" width="100%" height="100%">
        {paths.map((p) => (
          <Path
            key={p.name}
            d={p.d}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={1.1}
            strokeLinejoin="round"
          />
        ))}

        {ARCHIPELAGOS.map((a) => {
          const [ax, ay] = projectSvg(a.lng, a.lat);
          return (
            <G key={a.label}>
              <Circle cx={ax} cy={ay} r={3.5} fill="#34d399" opacity={0.85} />
              <SvgText
                x={ax}
                y={ay + 14}
                fill={labelColor}
                fontSize={10}
                fontWeight="600"
                textAnchor="middle"
              >
                {a.label}
              </SvgText>
            </G>
          );
        })}

        {HUBS.map((h) => {
          const [hx, hy] = projectSvg(h.lng, h.lat);
          return (
            <G key={h.name}>
              <Circle cx={hx} cy={hy} r={9} fill="rgba(16, 185, 129, 0.25)" />
              <Circle cx={hx} cy={hy} r={4.2} fill="#38bdf8" />
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 330,
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 6,
  },
});
