import React, { useState, useCallback, useEffect, useMemo } from "react";
import { View, Text, FlatList, Pressable, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, tagColors } from "@/theme";
import {
  Avatar,
  Tag,
  TextInput,
  Button,
  ClientRowSkeleton,
  EmptyState,
} from "@/components/ui";
import { useClientsPage } from "@/hooks";
import type { Client, ClientTag, ClientStackParamList } from "@/types";

const ALL_TAGS: ClientTag[] = [
  "VIP", "New Client", "Color Client", "Beard",
  "Referral", "Win-back", "Birthday", "Lapsed",
];

type Nav = NativeStackNavigationProp<ClientStackParamList, "ClientList">;

export function ClientListScreen() {
  const { theme } = useTheme();
  const navigation = useNavigation<Nav>();
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<ClientTag | null>(null);
  const [page, setPage] = useState(1);
  const [loadedClients, setLoadedClients] = useState<Client[]>([]);

  const { data: response, isLoading, isFetching, refetch } = useClientsPage({
    search: search || undefined,
    tag: activeTag || undefined,
    page,
  });
  const clients = response?.data || [];
  const meta = response?.meta;
  const hasError = !isLoading && !response;

  useEffect(() => {
    setPage(1);
    setLoadedClients([]);
  }, [search, activeTag]);

  useEffect(() => {
    if (!response) {
      return;
    }

    setLoadedClients((current) => {
      if (page === 1) {
        return clients;
      }

      const existingIds = new Set(current.map((item) => item.id));
      const nextPageItems = clients.filter((item) => !existingIds.has(item.id));
      return [...current, ...nextPageItems];
    });
  }, [clients, page, response]);

  const canLoadMore = useMemo(() => {
    if (!meta) {
      return false;
    }

    return page < meta.totalPages;
  }, [meta, page]);

  const handleClientPress = useCallback(
    (client: Client) => {
      navigation.navigate("ClientDetail", { clientId: client.id });
    },
    [navigation]
  );

  const renderClient = useCallback(
    ({ item }: { item: Client }) => (
      <Pressable
        onPress={() => handleClientPress(item)}
        style={({ pressed }) => [
          styles.clientRow,
          {
            backgroundColor: pressed ? theme.colors.cardHover : theme.colors.card,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Avatar
          initials={`${item.firstName[0]}${item.lastName[0]}`}
          color={theme.colors.primary}
          imageUrl={item.avatarUrl}
          size={36}
        />
        <View style={styles.clientInfo}>
          <Text style={[styles.clientName, { color: theme.colors.text }]}>
            {item.firstName} {item.lastName}
          </Text>
          <View style={styles.tagRow}>
            {item.tags.slice(0, 3).map((t) => (
              <Tag key={t} label={t} size="sm" />
            ))}
          </View>
        </View>
        <View style={styles.clientMeta}>
          <Text style={[styles.spentText, { color: theme.colors.accent }]}>
            ${(item.totalSpent / 100).toFixed(0)}
          </Text>
          <Text style={[styles.lastVisit, { color: theme.colors.textMuted }]}>
            {item.visitCount} visits
          </Text>
        </View>
      </Pressable>
    ),
    [theme, handleClientPress]
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Tag filters */}
      <View style={styles.filters}>
        <Pressable
          onPress={() => setActiveTag(null)}
          style={[
            styles.filterBtn,
            {
              borderColor: !activeTag ? theme.colors.primary : theme.colors.border,
              backgroundColor: !activeTag ? `${theme.colors.primary}18` : "transparent",
            },
          ]}
        >
          <Text style={{ fontSize: 10, color: !activeTag ? theme.colors.primary : theme.colors.textMuted }}>
            All
          </Text>
        </Pressable>
        {ALL_TAGS.map((t) => {
          const tc = tagColors[t];
          const isActive = activeTag === t;
          return (
            <Pressable
              key={t}
              onPress={() => setActiveTag(isActive ? null : t)}
              style={[
                styles.filterBtn,
                {
                  borderColor: isActive ? tc?.color || theme.colors.border : theme.colors.border,
                  backgroundColor: isActive ? tc?.bg || "transparent" : "transparent",
                },
              ]}
            >
              <Text style={{ fontSize: 10, color: isActive ? tc?.color : theme.colors.textMuted }}>
                {t}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Search */}
      <View style={{ paddingHorizontal: 20 }}>
        <TextInput
          placeholder="Search clients…"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Button
          label="+ Add Client"
          onPress={() => navigation.navigate("ClientEdit", {})}
          style={styles.addClientButton}
        />
      </View>

      {/* List */}
      <FlatList
        data={hasError ? [] : loadedClients}
        keyExtractor={(item) => item.id}
        renderItem={renderClient}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onRefresh={refetch}
        refreshing={isLoading && page === 1}
        onEndReached={() => {
          if (!isFetching && canLoadMore) {
            setPage((current) => current + 1);
          }
        }}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          isLoading ? (
            <View>
              {[1, 2, 3, 4, 5].map((i) => (
                <ClientRowSkeleton key={i} />
              ))}
            </View>
          ) : (
            <EmptyState
              title={hasError ? "Couldn't load clients" : "No clients found"}
              description={
                hasError
                  ? "Check your connection and try again."
                  : search
                    ? "Try a different search term"
                    : "Add your first client to get started"
              }
              actionLabel={hasError ? "Retry" : "+ Add Client"}
              onAction={hasError ? refetch : () => navigation.navigate("ClientEdit", {})}
            />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filters: {
    flexDirection: "row",
    gap: 5,
    flexWrap: "wrap",
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  filterBtn: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 6,
  },
  addClientButton: {
    alignSelf: "flex-end",
    marginBottom: 10,
  },
  clientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    padding: 12,
  },
  clientInfo: {
    flex: 1,
    minWidth: 0,
  },
  clientName: {
    fontSize: 13,
    fontWeight: "500",
    marginBottom: 4,
  },
  tagRow: {
    flexDirection: "row",
    gap: 3,
    flexWrap: "wrap",
  },
  clientMeta: {
    alignItems: "flex-end",
    flexShrink: 0,
  },
  spentText: {
    fontSize: 13,
    fontWeight: "500",
  },
  lastVisit: {
    fontSize: 11,
  },
});
