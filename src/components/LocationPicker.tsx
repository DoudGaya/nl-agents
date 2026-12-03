import React, { useState, useMemo } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
  Platform,
  SafeAreaView,
  StatusBar} from 'react-native';
import { BrandText as Text } from './BrandText';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Radius, FontSize, FontWeight } from '../theme';

export interface LocationPickerProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string, label: string) => void;
  items: Array<{ label: string; value: string }>;
  disabled?: boolean;
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  label,
  placeholder,
  value,
  onChange,
  items,
  disabled = false,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Get the current selected label
  const selectedLabel = items.find((item) => item.value === value)?.label || placeholder;

  // Filter items based on search query
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const query = searchQuery.toLowerCase();
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(query) || item.value.toLowerCase().includes(query)
    );
  }, [searchQuery, items]);

  const handleSelectItem = (selectedValue: string, selectedLabel: string) => {
    onChange(selectedValue, selectedLabel);
    setModalVisible(false);
    setSearchQuery('');
  };

  const renderItem = ({ item }: { item: { label: string; value: string } }) => {
    const isSelected = item.value === value;
    return (
      <TouchableOpacity
        style={[styles.listItem, isSelected && styles.listItemSelected]}
        onPress={() => handleSelectItem(item.value, item.label)}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.listItemText,
            isSelected && styles.listItemTextSelected,
          ]}
        >
          {item.label}
        </Text>
        {isSelected && (
          <Ionicons name="checkmark" size={20} color={Colors.primary} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Trigger Button */}
      <TouchableOpacity
        style={[styles.button, disabled && styles.buttonDisabled]}
        onPress={() => { if (!disabled) { setSearchQuery(''); setModalVisible(true); } }}
        activeOpacity={disabled ? 1 : 0.75}
      >
        <View style={styles.buttonContent}>
          <Text
            style={[styles.buttonText, !value && styles.buttonTextPlaceholder]}
            numberOfLines={1}
          >
            {value ? selectedLabel : placeholder}
          </Text>
          <Ionicons name="chevron-down" size={16} color={disabled ? Colors.textMuted : Colors.textSecondary} />
        </View>
      </TouchableOpacity>

      {/* Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => { setModalVisible(false); setSearchQuery(''); }}
      >
        <SafeAreaView style={styles.modal}>
          <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select {label}</Text>
            <TouchableOpacity
              onPress={() => { setModalVisible(false); setSearchQuery(''); }}
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <Ionicons name="close" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder={`Search ${label.toLowerCase()}…`}
              placeholderTextColor={Colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus={Platform.OS !== 'android'}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* List */}
          <FlatList
            data={filteredItems}
            renderItem={renderItem}
            keyExtractor={(item) => item.value}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No results for "{searchQuery}"</Text>
              </View>
            }
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { width: '100%' },
  button: {
    height: 48,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  buttonText: { flex: 1, fontSize: FontSize.base, color: Colors.text },
  buttonTextPlaceholder: { color: Colors.textMuted },

  modal: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    margin: Spacing.lg,
    paddingHorizontal: Spacing.md,
    height: 44,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surface,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.base,
    paddingVertical: 0,
    color: Colors.text,
    height: '100%',
  },

  listContent: { paddingBottom: Spacing.xxxl },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  listItemSelected: { backgroundColor: 'rgba(0,0,0,0.03)' },
  listItemText: { flex: 1, fontSize: FontSize.base, color: Colors.textSecondary },
  listItemTextSelected: { color: Colors.text, fontWeight: FontWeight.semiBold },

  emptyContainer: { paddingVertical: Spacing.xxl, alignItems: 'center' },
  emptyText: { fontSize: FontSize.base, color: Colors.textMuted },
});
