import React from 'react';
import { Stack } from 'expo-router';

export const unstable_settings = {
  anchor: 'index',
};

export default function AppsStackLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
