import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { useTheme } from "../theme/ThemeContext";
import {
  RecordingMeta,
  deleteAllRecordings,
  listRecordings,
  shareRecording,
} from "../services/recordingStore";

/**
 * Hidden screen (long-press "About" in the profile) for exporting the raw
 * sensor data of the last recordings as ZIP files, for offline analysis.
 */
const RecordingsScreen = () => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState<RecordingMeta[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setItems(await listRecordings());
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleShare = async (id: string) => {
    try {
      await shareRecording(id);
    } catch (error) {
      Alert.alert(t("recordings.shareFailed"), error instanceof Error ? error.message : String(error));
    }
  };

  const handleDeleteAll = () => {
    Alert.alert(t("recordings.deleteAllTitle"), t("recordings.deleteAllConfirm"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("recordings.deleteAll"),
        style: "destructive",
        onPress: async () => {
          await deleteAllRecordings();
          load();
        },
      },
    ]);
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return `${d.toLocaleDateString(i18n.language)} ${d.toLocaleTimeString(i18n.language, {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  };

  const renderItem = ({ item }: { item: RecordingMeta }) => (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      <View style={styles.cardInfo}>
        <Text style={[styles.cardTitle, { color: colors.text }]} numberOfLines={1}>
          {item.label}
        </Text>
        <Text style={[styles.cardMeta, { color: colors.textSecondary }]}>
          {formatDate(item.startTime)}
        </Text>
        <Text style={[styles.cardMeta, { color: colors.textSecondary }]}>
          {t("recordings.details", { seconds: item.durationSec, sensors: item.sensors })}
        </Text>
      </View>
      <TouchableOpacity
        style={[styles.shareButton, { backgroundColor: colors.primary }]}
        onPress={() => handleShare(item.id)}
      >
        <Ionicons name="share-outline" size={18} color="#fff" />
        <Text style={styles.shareText}>{t("recordings.export")}</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["left", "right", "bottom"]}>
      <Text style={[styles.intro, { color: colors.textSecondary }]}>{t("recordings.intro")}</Text>
      {loading ? (
        <ActivityIndicator style={{ marginTop: 32 }} color={colors.primary} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={[styles.empty, { color: colors.textSecondary }]}>{t("recordings.empty")}</Text>
          }
          ListFooterComponent={
            items.length > 0 ? (
              <TouchableOpacity style={[styles.deleteButton, { borderColor: colors.error }]} onPress={handleDeleteAll}>
                <Text style={[styles.deleteText, { color: colors.error }]}>{t("recordings.deleteAll")}</Text>
              </TouchableOpacity>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  intro: { fontSize: 13, lineHeight: 19, paddingHorizontal: 16, paddingTop: 16 },
  list: { padding: 16, paddingBottom: 32 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  cardInfo: { flex: 1, marginRight: 12 },
  cardTitle: { fontSize: 15, fontWeight: "600", marginBottom: 4 },
  cardMeta: { fontSize: 12, marginTop: 2 },
  shareButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  shareText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  empty: { textAlign: "center", marginTop: 32, fontSize: 14 },
  deleteButton: {
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
  },
  deleteText: { fontWeight: "600" },
});

export default RecordingsScreen;
