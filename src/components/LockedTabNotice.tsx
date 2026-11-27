import React from 'react';
import { SafeAreaView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAppTheme } from '../providers/ThemeProvider';

export function LockedTabNotice({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const router = useRouter();
  const { colors } = useAppTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.walnutGreen[50] }}>
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 24,
        }}
      >
        <Ionicons
          name="lock-closed"
          size={40}
          color={colors.walnutGreen[700]}
        />
        <Text
          style={{
            fontSize: 18,
            fontWeight: '800',
            color: colors.walnutGreen[900],
            marginTop: 12,
            textAlign: 'center',
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            fontSize: 13,
            color: colors.text.secondary,
            marginTop: 6,
            marginBottom: 18,
            textAlign: 'center',
          }}
        >
          {description}
        </Text>
        <TouchableOpacity
          style={{
            backgroundColor: colors.walnutGreen[700],
            paddingHorizontal: 20,
            paddingVertical: 12,
            borderRadius: 12,
          }}
          onPress={() => router.push('/auth')}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>
            Sign In to Unlock
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
