import React from 'react';
import { Stack } from 'expo-router';

export const unstable_settings = {
  anchor: 'index',
};

export default function WorkStackLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
