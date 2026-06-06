import React from 'react';
import { Polyline } from 'react-native-maps';

import { colors } from '../../constants/colors';
import type { LatLng } from '../../types';

interface RoutePolylineProps {
  coordinates: LatLng[];
  color?: string;
  width?: number;
}

/** Draws the route path with a soft "casing" underneath for contrast. */
export const RoutePolyline: React.FC<RoutePolylineProps> = ({
  coordinates,
  color = colors.primary,
  width = 5,
}) => {
  if (!coordinates || coordinates.length < 2) {
    return null;
  }
  return (
    <>
      <Polyline
        coordinates={coordinates}
        strokeColor="rgba(21,101,192,0.18)"
        strokeWidth={width + 6}
        lineCap="round"
        lineJoin="round"
      />
      <Polyline
        coordinates={coordinates}
        strokeColor={color}
        strokeWidth={width}
        lineCap="round"
        lineJoin="round"
      />
    </>
  );
};
