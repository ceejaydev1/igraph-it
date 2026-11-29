import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
  useWindowDimensions,
  Platform,
  TextInput,
  Modal,
  Pressable,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Svg, Path, Rect, Circle, G, Defs, RadialGradient, Stop } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as authService from '../../services/authService';
import API_BASE_URL from '../../constants/api';
import { usePullToRefreshWeb } from '../../hooks/usePullToRefreshWeb';
import { PullToRefreshIndicator } from '../../components/PullToRefreshIndicator';
import { usePageTitle } from '../../utils/usePageTitle';

// ============================================================================
// COLORS
// ============================================================================

const COLORS = {
  primary: '#4c6fff',
  primaryDark: '#3b4fcc',
  primaryLight: '#eef2ff',
  secondary: '#7C5CFC',
  accent: '#F0F4FF',
  success: '#10B981',
  surface: '#FFFFFF',
  surfaceSecondary: '#F8FAFC',
  background: '#f8faff',
  textPrimary: '#1E293B',
  textSecondary: '#475569',
  textTertiary: '#94A3B8',
  border: '#E8ECF1',
  borderLight: '#F1F5F9',
  shadow: '#0F172A',
  danger: '#ef4444',
  dangerLight: '#fef2f2',
  gray100: '#f1f5f9',
  gray200: '#e2e8f0',
  gray300: '#cbd5e1',
  white: '#ffffff',
};

const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  xxxxl: 48,
};

const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 999,
};

// ─── Type color mapping (same palette as Home; falls back for unknown types) ─
const TYPE_COLORS: Record<string, { primary: string; light: string }> = {
  UML: { primary: '#4c6fff', light: '#eef2ff' },
  SDLC: { primary: '#10b981', light: '#ecfdf5' },
  General: { primary: '#4c6fff', light: '#eef2ff' },
};

const getTypeColors = (type: string) => TYPE_COLORS[type] || TYPE_COLORS.General;

// ============================================================================
// DOT GRID PATTERN
// ============================================================================

const DotGrid = () => {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const DOT_SPACING = 32;
  const DOT_SIZE = 1.4;

  return (
    <View style={styles.dotGridContainer} pointerEvents="none">
      <Svg width={screenWidth} height={screenHeight}>
        {Array.from({ length: Math.ceil(screenHeight / DOT_SPACING) }).map((_, row) =>
          Array.from({ length: Math.ceil(screenWidth / DOT_SPACING) }).map((_, col) => (
            <Circle
              key={`${row}-${col}`}
              cx={col * DOT_SPACING}
              cy={row * DOT_SPACING}
              r={DOT_SIZE}
              fill={COLORS.primary}
              opacity={0.12}
            />
          ))
        )}
      </Svg>
    </View>
  );
};

// ============================================================================
// ICONS
// ============================================================================

const BackIcon = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 18l-6-6 6-6"
      stroke={COLORS.textPrimary}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// Empty-state illustration: an empty box with a ghosted (dashed) flowchart
// sheet hovering above it, waiting to be saved.
const EmptyDiagramsIllustration = () => (
  <Svg width={220} height={158} viewBox="0 8 240 172" fill="none">
    <Defs>
      <RadialGradient id="emptyDiagBg" cx="50%" cy="50%" r="50%">
        <Stop offset="0%" stopColor="#e0e7ff" stopOpacity={0.9} />
        <Stop offset="100%" stopColor="#eef2ff" stopOpacity={0} />
      </RadialGradient>
    </Defs>
    <Circle cx={120} cy={96} r={84} fill="url(#emptyDiagBg)" />

    {/* the empty box: nothing inside */}
    <Rect x={72} y={170} width={96} height={6} rx={3} fill="#c7d2fe" opacity={0.4} />
    <Path d="M62 116L78 98H162L178 116Z" fill="#e0e7ff" stroke="#dbe4ff" strokeWidth={1.5} strokeLinejoin="round" />
    <Path d="M70 116L84 103H156L170 116Z" fill="#c7d2fe" opacity={0.45} />
    <Path d="M62 116H178V162a8 8 0 01-8 8H70a8 8 0 01-8-8Z" fill="#ffffff" stroke="#dbe4ff" strokeWidth={1.5} strokeLinejoin="round" />
    <Rect x={104} y={132} width={32} height={8} rx={4} fill="#eef2ff" />

    {/* ghost diagram sheet, dashed = not saved yet */}
    <Rect x={80} y={14} width={80} height={66} rx={10} fill="#ffffff" fillOpacity={0.7} stroke="#a5b4fc" strokeWidth={1.6} strokeDasharray="5 4" />
    <Rect x={108} y={22} width={24} height={10} rx={4} stroke="#a5b4fc" strokeWidth={1.4} strokeDasharray="3 3" />
    <Path d="M120 32V42M120 42H98V50M120 42H142V50" stroke="#c7d2fe" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 3" />
    <Rect x={88} y={50} width={20} height={9} rx={3.5} stroke="#a5b4fc" strokeWidth={1.4} strokeDasharray="3 3" />
    <Rect x={132} y={50} width={20} height={9} rx={3.5} stroke="#a5b4fc" strokeWidth={1.4} strokeDasharray="3 3" />
    <Path d="M98 59V66H142V59" stroke="#c7d2fe" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 3" />

    {/* arrow pointing into the empty box */}
    <Path d="M120 84V96M114.5 91l5.5 6 5.5-6" stroke="#4c6fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

    {/* empty bookmark outline */}
    <Path d="M184 30a2 2 0 012-2h14a2 2 0 012 2v22l-9-5.5-9 5.5V30z" stroke="#a5b4fc" strokeWidth={1.6} strokeLinejoin="round" strokeDasharray="4 3" />

    {/* sparkles */}
    <Path transform="translate(34 78)" d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill="#a5b4fc" />
    <Path transform="translate(206 112) scale(0.8)" d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill="#a5b4fc" />
    <Circle cx={44} cy={142} r={3} fill="#c7d2fe" />
    <Circle cx={200} cy={158} r={3.5} fill="#c7d2fe" />
    <Circle cx={60} cy={40} r={2.5} fill="#c7d2fe" />
  </Svg>
);

const PreviewGlyph = ({ color }: { color: string }) => (
  <Svg width={38} height={38} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="8" height="8" rx="2" stroke={color} strokeWidth={1.6} />
    <Rect x="13" y="3" width="8" height="8" rx="2" stroke={color} strokeWidth={1.6} />
    <Rect x="8" y="13" width="8" height="8" rx="2" stroke={color} strokeWidth={1.6} />
    <Path d="M7 11V13M17 11V13M11 7H13" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
  </Svg>
);

const DeleteIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"
      stroke="#ef4444"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const RenameIcon = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M11 4H4C3.46957 4 3.96086 4.21071 3.58579 4.58579C3.21071 4.96086 3 5.46957 3 6V20C3 20.5304 3.21071 21.0391 3.58579 21.4142C3.7893 21.0391 4.46957 22 5 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13"
      stroke="#4c6fff"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M18.5 2.5L21.5 5.5L12 15H9V12L18.5 2.5Z"
      stroke="#4c6fff"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const CloseIcon = ({ color = '#94a3b8' }: { color?: string }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M18 6L6 18M6 6L18 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

const WarningIcon = () => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
      stroke={COLORS.danger}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

// ============================================================================
// RENAME MODAL
// ============================================================================

const RenameModal = ({
  visible,
  onClose,
  onRename,
  currentName,
  isLoading,
}: {
  visible: boolean;
  onClose: () => void;
  onRename: (newName: string) => void;
  currentName: string;
  isLoading: boolean;
}) => {
  const [newName, setNewName] = useState(currentName);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setNewName(currentName);
      setError('');
    }
  }, [visible, currentName]);

  const handleSubmit = () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setError('Diagram name cannot be empty');
      return;
    }
    if (trimmed === currentName) {
      onClose();
      return;
    }
    onRename(trimmed);
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.modalContainer} onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Rename Diagram</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
              <CloseIcon />
            </TouchableOpacity>
          </View>

          <Text style={styles.modalSubtitle}>Enter a new name for this diagram</Text>

          <TextInput
            style={[styles.modalInput, error && styles.modalInputError]}
            value={newName}
            onChangeText={(text) => {
              setNewName(text);
              if (error) setError('');
            }}
            placeholder="Enter new diagram name"
            placeholderTextColor="#94a3b8"
            autoFocus
            onSubmitEditing={handleSubmit}
            returnKeyType="done"
            maxLength={100}
          />

          {error ? <Text style={styles.modalErrorText}>{error}</Text> : null}

          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalCancelButton]}
              onPress={onClose}
              disabled={isLoading}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalSaveButton, isLoading && styles.modalButtonDisabled]}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <Text style={styles.modalSaveText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// ============================================================================
// CONFIRM DELETE MODAL (replaces Alert.alert, which is a no-op on web)
// ============================================================================

const ConfirmDeleteModal = ({
  visible,
  onClose,
  onConfirm,
  diagramName,
  isLoading,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  diagramName: string;
  isLoading: boolean;
}) => {
  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.modalContainer} onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleRow}>
              <View style={styles.warningIconWrap}>
                <WarningIcon />
              </View>
              <Text style={styles.modalTitle}>Delete Diagram</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn} disabled={isLoading}>
              <CloseIcon />
            </TouchableOpacity>
          </View>

          <Text style={styles.modalSubtitle}>
            Are you sure you want to delete "{diagramName}"? This action cannot be undone.
          </Text>

          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalCancelButton]}
              onPress={onClose}
              disabled={isLoading}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.modalButton,
                styles.modalDeleteButton,
                isLoading && styles.modalButtonDisabled,
              ]}
              onPress={onConfirm}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <Text style={styles.modalSaveText}>Delete</Text>
              )}
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// ============================================================================
// CONFIRM CONTINUE MODAL (open a saved diagram back into the editor)
// ============================================================================

const ConfirmContinueModal = ({
  visible,
  onClose,
  onConfirm,
  diagramName,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  diagramName: string;
}) => {
  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.modalContainer} onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Continue Diagram</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalCloseBtn}>
              <CloseIcon />
            </TouchableOpacity>
          </View>

          <Text style={styles.modalSubtitle}>
            Are you sure you want to continue "{diagramName}"?
          </Text>

          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalCancelButton]}
              onPress={onClose}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.modalSaveButton]}
              onPress={onConfirm}
            >
              <Text style={styles.modalSaveText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

// ============================================================================
// LIGHTWEIGHT TOAST (replaces Alert.alert success/error popups)
// ============================================================================

type ToastState = { message: string; type: 'success' | 'error' } | null;

const Toast = ({ toast, onHide }: { toast: ToastState; onHide: () => void }) => {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Clear any existing timer
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    // Set new timer if toast exists
    if (toast) {
      timerRef.current = setTimeout(() => {
        onHide();
        timerRef.current = null;
      }, 2800);
    }

    // Cleanup on unmount or when toast changes
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [toast, onHide]);

  if (!toast) return null;

  return (
    <View
      style={[
        styles.toast,
        toast.type === 'error' ? styles.toastError : styles.toastSuccess,
      ]}
    >
      <Text style={styles.toastText}>{toast.message}</Text>
    </View>
  );
};

// ============================================================================
// ✅ SKELETON LOADER — matches Home's shimmer skeleton cards
// ============================================================================

const Shimmer = ({
  width,
  height,
  borderRadius = 8,
  style = {},
}: {
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: any;
}) => {
  const shimmerValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerValue, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerValue, {
          toValue: 0,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  const shimmerTranslate = shimmerValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-200, 200],
  });

  const numericWidth = typeof width === 'number' ? width : 400;

  return (
    <View style={[styles.shimmerContainer, { width, height, borderRadius }, style]}>
      <Animated.View
        style={[
          styles.shimmer,
          {
            transform: [{ translateX: shimmerTranslate }],
            width: numericWidth * 2,
          },
        ]}
      />
    </View>
  );
};

const SavedDiagramCardSkeleton = ({ cardWidth }: { cardWidth: number }) => {
  return (
    <View style={[styles.skeletonCardWrap, { width: cardWidth }]}>
      <View style={styles.skeletonStackedCard} />
      <View style={styles.skeletonCard}>
        <Shimmer width="100%" height={130} borderRadius={18} style={{ width: undefined }} />
        <View style={styles.skeletonCardContent}>
          <Shimmer width="80%" height={16} borderRadius={4} style={{ marginBottom: 10 }} />
          <Shimmer width="40%" height={12} borderRadius={4} />
        </View>
      </View>
    </View>
  );
};

const SavedDiagramsGridSkeleton = ({
  isDesktop,
  cardWidth,
  count,
}: {
  isDesktop: boolean;
  cardWidth: number;
  count: number;
}) => {
  return (
    <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
      {[...Array(count)].map((_, i) => (
        <View key={i} style={[styles.gridItem, { width: cardWidth }]}>
          <SavedDiagramCardSkeleton cardWidth={cardWidth} />
        </View>
      ))}
    </View>
  );
};

// ============================================================================
// ✅ SAVED DIAGRAM CARD — restyled to match Home's DiagramCard
// ============================================================================

const SavedDiagramCard = React.memo(({
  diagram,
  isDesktop,
  isDeleting,
  onPress,
  onRename,
  onDelete,
}: {
  diagram: any;
  isDesktop: boolean;
  isDeleting: boolean;
  onPress: () => void;
  onRename: () => void;
  onDelete: () => void;
}) => {
  const type = diagram.type || 'General';
  const colors = getTypeColors(type);
  const [isHovered, setIsHovered] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const shadowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: isHovered ? 1.015 : 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(shadowAnim, {
        toValue: isHovered ? 1 : 0,
        duration: 200,
        useNativeDriver: false,
      }),
    ]).start();
  }, [isHovered]);

  // Shadow deepens and reads pure black (rather than a navy tint) so the
  // lift on hover feels grounded rather than tinted/colored — matches
  // Home's DiagramCard treatment exactly.
  const shadowOpacity = shadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.1, 0.22],
  });

  const elevation = shadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 10],
  });

  // Hairline black border, subtle at rest and inked-in on hover — the
  // border and the shadow move together so the card reads as one solid,
  // deliberate edge instead of two independent effects. Same as Home.
  const borderColor = shadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(15, 23, 42, 0.14)', 'rgba(15, 23, 42, 0.32)'],
  });

  return (
    <Pressable
      onPress={onPress}
      disabled={isDeleting}
      style={({ pressed }) => [
        styles.cardTouchable,
        pressed && styles.cardPressed,
      ]}
      // @ts-ignore - React Native Web specific props
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <View style={[styles.stackedCard, { backgroundColor: colors.light }]} />

      <Animated.View
        style={[
          styles.diagramCard,
          {
            transform: [{ scale: scaleAnim }],
            shadowOpacity,
            elevation,
            borderColor,
          },
        ]}
      >
        <View
          style={[
            styles.cardPreview,
            isDesktop && styles.cardPreviewDesktop,
            { backgroundColor: colors.light },
          ]}
        >
          {diagram.previewImage ? (
            <Image
              source={{ uri: diagram.previewImage }}
              style={styles.cardPreviewImage}
              // "contain" left visible gaps of the card's own background
              // color down the sides whenever the thumbnail's aspect ratio
              // (fixed by DIAGRAM_THUMBNAIL_MIN_SIZE in create.tsx) didn't
              // match this card's box. The thumbnail is generated with a
              // generous grid-background margin around the actual diagram
              // specifically so "cover" cropping into that margin doesn't
              // cut into real content — it fills the card edge-to-edge instead.
              resizeMode="cover"
            />
          ) : (
            <PreviewGlyph color={colors.primary} />
          )}
          {isHovered && (
            <View style={[styles.hoverOverlay, { backgroundColor: colors.primary + '0F' }]} />
          )}
        </View>

        <View style={styles.cardContent}>
          <Text
            style={[styles.cardTitle, isDesktop && styles.cardTitleDesktop]}
            numberOfLines={2}
          >
            {diagram.name || `Diagram ${diagram.id}`}
          </Text>

          <View style={styles.cardFooterRow}>
            <Text style={styles.diagramDate}>
              {diagram.updated_at ? new Date(diagram.updated_at).toLocaleDateString() : ''}
            </Text>
          </View>
        </View>
      </Animated.View>

      {/* Action Buttons */}
      <View style={styles.cardActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.renameButton]}
          onPress={onRename}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          disabled={isDeleting}
        >
          <RenameIcon />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton, isDeleting && styles.actionButtonDisabled]}
          onPress={onDelete}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          disabled={isDeleting}
        >
          {isDeleting ? (
            <ActivityIndicator size="small" color={COLORS.danger} />
          ) : (
            <DeleteIcon />
          )}
        </TouchableOpacity>
      </View>
    </Pressable>
  );
});

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function SavedDiagrams() {
  usePageTitle('Saved Diagrams');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // Lazily seeded from the same in-memory cache userAccount.tsx writes to —
  // this screen and the account screen's "N saved" both otherwise start
  // empty and fetch on mount/focus, flashing "0 saved diagrams" on remount.
  const [savedDiagrams, setSavedDiagrams] = useState<any[]>(() => authService.getCachedDiagrams() ?? []);
  const [loading, setLoading] = useState(() => (authService.getCachedDiagrams()?.length ?? 0) === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);

  // ─── Rename state ──────────────────────────────────────────────────────────
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [renamingDiagram, setRenamingDiagram] = useState<any>(null);
  const [isRenaming, setIsRenaming] = useState(false);

  // ─── Delete state ──────────────────────────────────────────────────────────
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletingDiagram, setDeletingDiagram] = useState<any>(null);

  const [continueModalVisible, setContinueModalVisible] = useState(false);
  const [continuingDiagram, setContinuingDiagram] = useState<any>(null);

  const isDesktop = width >= 1024;
  const isTablet = width >= 768 && width < 1024;
  const isMobile = width < 768;

  const cardWidth = isMobile ? width - SPACING.xxl * 2 - SPACING.sm : isTablet ? (width - 44) / 2 : 300;

  // freezeOnBlur (see app/(tabs)/_layout.tsx) means navigating away just
  // freezes this screen instead of unmounting it, so a mount-only effect
  // never re-fires when coming back — useFocusEffect re-runs on every
  // return to this tab, matching the same fix used in userAccount.tsx.
  useFocusEffect(
    useCallback(() => {
      loadSavedDiagrams();
      // Fire-and-forget warm-up for a Render free-tier cold backend — same
      // call signin.tsx/signup.tsx already use while the user's attention is
      // elsewhere. loadSavedDiagrams() above would eventually wake it too,
      // but only once that request itself resolves; opening a diagram from
      // this list is a *separate* request (create.tsx's own diagramId
      // fetch), so without this, a user who lands here and taps a diagram
      // quickly still eats the full cold-start delay on THAT request instead.
      // Firing this in parallel, right on arrival, gives the backend the
      // entire "browsing the list, picking one" window to finish waking up
      // before that click ever happens.
      authService.pingBackend?.();
    }, [])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSavedDiagrams();
    setRefreshing(false);
  }, []);

  // <RefreshControl> is a no-op on web (see the hook's own comment) — this
  // drives the same onRefresh via a hand-rolled swipe-down gesture there.
  const pullToRefreshWeb = usePullToRefreshWeb(onRefresh);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  };

 const loadSavedDiagrams = async () => {
  try {
    setError(null);

    const signedIn = await authService.hasActiveSession();

    if (!signedIn) {
      console.log('🔴 No active session, redirecting to signin');
      router.replace('/(auth)/signin');
      return;
    }

    const API_URL = API_BASE_URL;
    const url = `${API_URL}/api/diagrams/user`;

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📋 Loading saved diagrams');
    console.log('🌐 URL:', url);
    console.log('🌐 API_BASE_URL:', API_BASE_URL);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    const response = await authService.authFetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    });

    console.log('📥 Status:', response.status);
    console.log('📥 OK:', response.ok);
    console.log(
      '📥 Content-Type:',
      response.headers.get('content-type')
    );

    // Read the body as text FIRST.
    // This lets us see exactly what the server/proxy returned.
    const rawResponse = await response.text();

    console.log('📥 Raw response:', rawResponse);

    if (!response.ok) {
      console.error(
        `❌ GET /api/diagrams/user failed with HTTP ${response.status}`
      );

      if (response.status === 401) {
        // authFetch() already tried a silent refresh-and-retry internally
        // (see that function's own comment) — a 401 that survives that
        // means the session is genuinely dead (the refresh token itself is
        // expired or invalid), not a transient blip. hasActiveSession()
        // above can't catch this case ahead of time: on web it only checks
        // the cached user object in storage, which persists independently
        // of whether the cookie-backed session is actually still alive, so
        // it reports "signed in" right up until a real request proves
        // otherwise. Surfacing that as a generic in-page error instead of
        // redirecting left the user stuck on a dead screen reading
        // "Unable to load diagrams (HTTP 401)" instead of just being sent
        // back to sign in, which is what a dead session should always do.
        console.error('🔴 Authentication failed after refresh/retry — session is dead, redirecting to signin.');
        await authService.clearTokens();
        router.replace('/(auth)/signin');
        return;
      }

      throw new Error(
        `Unable to load diagrams (HTTP ${response.status})`
      );
    }

    if (!rawResponse || !rawResponse.trim()) {
      console.error('❌ Server returned an empty response body.');
      throw new Error('Server returned an empty response.');
    }

    let result;

    try {
      result = JSON.parse(rawResponse);
    } catch (parseError) {
      console.error('❌ Response is not valid JSON:', parseError);
      console.error('❌ Actual response:', rawResponse);

      throw new Error('Server returned an invalid response.');
    }

    console.log('📦 Parsed response:', result);

    if (result.success === true && Array.isArray(result.data)) {
      console.log(
        `✅ Successfully loaded ${result.data.length} saved diagrams`
      );

      authService.setCachedDiagrams(result.data);
      setSavedDiagrams(result.data);
      setError(null);

      return;
    }

    console.warn('⚠️ API returned an unsuccessful response:', result);

    if (Array.isArray(result.data)) {
      authService.setCachedDiagrams(result.data);
      setSavedDiagrams(result.data);
    }

    throw new Error(
      result.message || 'Could not load your diagrams right now.'
    );
  } catch (error: any) {
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error('❌ FAILED TO LOAD SAVED DIAGRAMS');
    console.error('❌ Error:', error);
    console.error('❌ Message:', error?.message);
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    // Keep an already-loaded/cached list visible.
    const cached = authService.getCachedDiagrams();

    if (cached && Array.isArray(cached)) {
      setSavedDiagrams(cached);
    } else {
      setSavedDiagrams([]);
    }

    setError(
      error?.message ||
        'Could not load your diagrams right now. Please try again.'
    );
  } finally {
    setLoading(false);
  }
};

  // ─── ✅ DELETE DIAGRAM (custom modal instead of Alert.alert) ──────────────

  const openDeleteModal = (diagram: any) => {
    if (deletingId === diagram.id) {
      console.log('⏳ Delete already in progress for this diagram');
      return;
    }
    setDeletingDiagram(diagram);
    setDeleteModalVisible(true);
  };

  const closeDeleteModal = () => {
    setDeleteModalVisible(false);
    setDeletingDiagram(null);
  };

  const confirmDeleteDiagram = async () => {
    if (!deletingDiagram) return;
    const diagram = deletingDiagram;

    try {
      setDeletingId(diagram.id);

      const signedIn = await authService.hasActiveSession();
      if (!signedIn) {
        showToast('Please sign in again.', 'error');
        setDeletingId(null);
        setDeleteModalVisible(false);
        return;
      }

      // No `|| 'https://...'` fallback here on purpose: API_BASE_URL is '' on
      // a Vercel web deployment (same-origin, proxied through vercel.json —
      // see that file's own comment), and '' is falsy, so a fallback here
      // would silently send this request straight back to the cross-site
      // URL the proxy exists to avoid.
      const API_URL = API_BASE_URL;
      const url = `${API_URL}/api/diagrams/${diagram.id}`;
      console.log(`🗑️ DELETE request to: ${url}`);
      console.log(`🗑️ Diagram ID: ${diagram.id}`);
      console.log(`🗑️ Diagram Name: ${diagram.name}`);

      const response = await authService.authFetch(url, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log(`📥 DELETE response status: ${response.status}`);

      let result;
      const textResponse = await response.text();
      console.log(`📥 Raw response: ${textResponse}`);

      try {
        result = JSON.parse(textResponse);
      } catch (parseError) {
        console.error('❌ Failed to parse response:', parseError);
        showToast('Server returned an invalid response. Please try again.', 'error');
        setDeletingId(null);
        return;
      }

      console.log(`📥 DELETE response data:`, result);

      if (result.success) {
        setSavedDiagrams(prev => prev.filter(d => d.id !== diagram.id));
        setDeleteModalVisible(false);
        showToast(`"${diagram.name}" has been deleted.`, 'success');

        // Create screen caches the last-opened diagram locally (so it can
        // resume it across tab switches / logins) keyed by its id. If this
        // was that diagram, clear the cache — otherwise Create silently
        // resumes editing a "ghost" of a now-deleted diagram, and saving it
        // later 404s because the backend can't find that id anymore.
        try {
          const uid = await authService.getCurrentUserId();
          if (uid) {
            await AsyncStorage.removeItem(`diagram_draft_${uid}_${diagram.id}`);
            const pointerRaw = await AsyncStorage.getItem(`diagram_active_${uid}`);
            const pointer = pointerRaw ? JSON.parse(pointerRaw) : null;
            if (pointer?.diagramId === diagram.id) {
              await AsyncStorage.removeItem(`diagram_active_${uid}`);
            }
          }
        } catch (cleanupError) {
          console.warn('Could not clear local draft cache for deleted diagram:', cleanupError);
        }
      } else {
        showToast(result.message || 'Failed to delete diagram', 'error');
      }
    } catch (error: any) {
      console.error('❌ Delete error:', error);
      showToast(error.message || 'Failed to delete diagram. Please try again.', 'error');
    } finally {
      setDeletingId(null);
      setDeletingDiagram(null);
    }
  };

  // ─── RENAME DIAGRAM ────────────────────────────────────────────────────────

  const openRenameModal = (diagram: any) => {
    setRenamingDiagram(diagram);
    setRenameModalVisible(true);
  };

  const handleRename = async (newName: string) => {
    if (!renamingDiagram) return;

    setIsRenaming(true);
    try {
      const signedIn = await authService.hasActiveSession();
      if (!signedIn) {
        showToast('Please sign in again.', 'error');
        setIsRenaming(false);
        return;
      }

      // No `|| 'https://...'` fallback here on purpose: API_BASE_URL is '' on
      // a Vercel web deployment (same-origin, proxied through vercel.json —
      // see that file's own comment), and '' is falsy, so a fallback here
      // would silently send this request straight back to the cross-site      // URL the proxy exists to avoid.
      const API_URL = API_BASE_URL;
      const url = `${API_URL}/api/diagrams/${renamingDiagram.id}`;
      console.log(`📝 PUT request to: ${url}`);
      console.log(`📝 New name: "${newName}"`);

      const response = await authService.authFetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: newName }),
      });

      console.log(`📥 PUT response status: ${response.status}`);
      const result = await response.json();
      console.log(`📥 PUT response data:`, result);

      if (result.success) {
        setSavedDiagrams(prev =>
          prev.map(d =>
            d.id === renamingDiagram.id
              ? { ...d, name: newName, updated_at: result.data?.updated_at || d.updated_at }
              : d
          )
        );
        setRenameModalVisible(false);
        setRenamingDiagram(null);
        showToast('Diagram renamed successfully!', 'success');
      } else {
        showToast(result.message || 'Failed to rename diagram', 'error');
      }
    } catch (error: any) {
      console.error('❌ Rename error:', error);
      showToast(error.message || 'Failed to rename diagram. Please try again.', 'error');
    } finally {
      setIsRenaming(false);
    }
  };

  const handleDiagramPress = (diagram: any) => {
    setContinuingDiagram(diagram);
    setContinueModalVisible(true);
    // Starts fetching this diagram's real content right now, in parallel
    // with the "Continue?" modal above — by the time the user reads it and
    // taps Continue, create.tsx often has this already waiting for it (see
    // takePrefetchedDiagram there) instead of only starting the fetch after
    // navigation.
    authService.prefetchDiagram(diagram.id);
  };

  const closeContinueModal = () => {
    setContinueModalVisible(false);
    setContinuingDiagram(null);
  };

  const confirmContinueDiagram = () => {
    if (!continuingDiagram) return;
    const diagramId = continuingDiagram.id;
    closeContinueModal();
    router.navigate({
      pathname: '/(tabs)/create',
      // openedAt: a fresh value on every single tap, even re-opening the
      // diagram already sitting open there — create.tsx's own screen
      // instance never unmounts across tab switches, so without something
      // that changes on every navigation, re-opening a diagram whose only
      // change was e.g. a rename made right here wouldn't register as
      // anything worth re-fetching for. See loadedOpenedAtRef's comment in
      // create.tsx for the full story.
      params: { diagramId, openedAt: String(Date.now()) },
    });
  };

  // Always back to Account, regardless of actual navigation history — this
  // screen is only ever reached from there (see userAccount.tsx's "Saved
  // diagrams" action), but router.back() follows whatever the real previous
  // route was, which isn't always Account (e.g. arriving via the tab bar),
  // and would land back on Home instead.
  //
  // navigate, not replace/push: both of the latter mount a brand-new
  // instance of the (tabs) group on top of the persistently-mounted
  // anchored one (see unstable_settings.anchor in app/_layout.tsx) instead
  // of resurfacing the existing Account screen already sitting there —
  // repeating Account -> Saved Diagrams -> back stacked one more duplicate
  // (extra Navbar, extra everything) on every round trip. navigate reuses
  // the existing route instead of stacking a new one, same fix already
  // applied to Create's own nav entry (see Navbar's handleNavigation).
  const handleBackPress = () => {
    router.navigate('/(tabs)/userAccount');
  };

  return (
    <View style={styles.container}>
      <DotGrid />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + SPACING.sm }]}>
        <TouchableOpacity
          onPress={handleBackPress}
          style={styles.backButton}
          activeOpacity={0.6}
        >
          <BackIcon />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Saved Diagrams</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: isDesktop ? 32 : 120 },
          ]}
        >
          <SavedDiagramsGridSkeleton
            isDesktop={isDesktop}
            cardWidth={cardWidth}
            count={isDesktop ? 9 : isTablet ? 6 : 4}
          />
        </ScrollView>
      ) : (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: isDesktop ? 32 : 120 },
          savedDiagrams.length === 0 && styles.emptyScrollContent,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        {...pullToRefreshWeb.scrollHandlers}
      >
        <PullToRefreshIndicator
          pullDistance={pullToRefreshWeb.pullDistance}
          refreshing={pullToRefreshWeb.refreshing}
          tintColor={COLORS.primary}
        />
        {savedDiagrams.length === 0 ? (
          // Empty State
          <View style={styles.emptyState}>
            <EmptyDiagramsIllustration />
            <Text style={[styles.emptyStateTitle, { marginTop: SPACING.xs }]}>
              {error ? 'Error Loading Diagrams' : 'No Saved Diagrams Yet'}
            </Text>
            <Text style={styles.emptyStateText}>
              {error || 'Create your first diagram and save it to see it here.'}
            </Text>
            <TouchableOpacity
              style={styles.browseButton}
              // Create lives on a plain Stack, not real tabs (see Navbar's
              // own handleNavigation) — router.push would mount a brand-new
              // instance on top instead of resurfacing the existing one.
              onPress={() => router.navigate('/(tabs)/create')}
            >
              <Text style={styles.browseButtonText}>Create Diagram</Text>
            </TouchableOpacity>
          </View>
        ) : (
          // Diagrams Grid
          <View style={[styles.grid, isDesktop && styles.gridDesktop]}>
            {savedDiagrams.map((diagram, index) => (
              <View
                key={diagram.id || index}
                style={[styles.gridItem, { width: cardWidth }]}
              >
                <SavedDiagramCard
                  diagram={diagram}
                  isDesktop={isDesktop}
                  isDeleting={deletingId === diagram.id}
                  onPress={() => handleDiagramPress(diagram)}
                  onRename={() => openRenameModal(diagram)}
                  onDelete={() => openDeleteModal(diagram)}
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      )}

      {/* Rename Modal */}
      <RenameModal
        visible={renameModalVisible}
        onClose={() => {
          setRenameModalVisible(false);
          setRenamingDiagram(null);
        }}
        onRename={handleRename}
        currentName={renamingDiagram?.name || ''}
        isLoading={isRenaming}
      />

      {/* Delete Confirm Modal */}
      <ConfirmDeleteModal
        visible={deleteModalVisible}
        onClose={closeDeleteModal}
        onConfirm={confirmDeleteDiagram}
        diagramName={deletingDiagram?.name || ''}
        isLoading={!!deletingDiagram && deletingId === deletingDiagram.id}
      />

      {/* Continue Diagram Confirm Modal */}
      <ConfirmContinueModal
        visible={continueModalVisible}
        onClose={closeContinueModal}
        onConfirm={confirmContinueDiagram}
        diagramName={continuingDiagram?.name || ''}
      />

      {/* Toast feedback */}
      <Toast toast={toast} onHide={() => setToast(null)} />
    </View>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  dotGridContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.sm,
    backgroundColor: COLORS.background,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  headerSpacer: {
    width: 36,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
    // Bottom clearance is set per-screen-size where this style is used (see
    // the ScrollViews below) — Navbar floats as an absolutely-positioned bar
    // docked to the bottom on mobile/tablet, so a flat padding here isn't
    // enough; without extra room the last row of cards renders underneath it.
  },
  emptyScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxxl,
    paddingVertical: SPACING.xxxl * 2,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  emptyStateText: {
    fontSize: 14,
    color: COLORS.textTertiary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.xxl,
  },
  // Colored shadow matching the fill + a slightly darker border — same
  // "lifted" treatment signin/signup's primary button already uses.
  browseButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  browseButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.md,
  },
  gridDesktop: {
    justifyContent: 'flex-start',
  },
  gridItem: {
    marginBottom: 4,
    alignSelf: 'center',
  },

  // ─── Card styling — matches Home's DiagramCard ───────────────────────────
  cardTouchable: {
    flex: 1,
    paddingRight: 8,
    paddingBottom: 8,
    position: 'relative',
  },
  cardPressed: {
    opacity: 0.92,
  },
  stackedCard: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 0,
    bottom: 0,
    borderRadius: 26,
    // Lighter hairline than the front card's, so the back sheet still
    // reads as sitting behind it rather than competing with it — same as
    // Home's stackedCard.
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
  },
  diagramCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 8,
    // Hairline black border — base color set here, animated toward a
    // darker black on hover via the borderColor Animated.Value above.
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.14)',
    // Pure black shadow for a crisper, more deliberate lift — matches
    // Home's diagramCard exactly.
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 3,
  },
  cardPreview: {
    height: 130,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  cardPreviewDesktop: {
    height: 150,
  },
  cardPreviewImage: {
    width: '100%',
    height: '100%',
  },
  hoverOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  cardContent: {
    paddingHorizontal: 6,
    paddingTop: 12,
    paddingBottom: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 6,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  cardTitleDesktop: {
    fontSize: 16,
    lineHeight: 22,
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  cardTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  cardTypeText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  diagramDate: {
    fontSize: 11,
    color: COLORS.textTertiary,
  },

  // ─── Skeleton loader ──────────────────────────────────────────────────────
  shimmerContainer: {
    backgroundColor: COLORS.gray200,
    overflow: 'hidden',
    position: 'relative',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    ...Platform.select({
      web: {
        background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)',
      },
    }),
  },
  skeletonCardWrap: {
    position: 'relative',
    paddingRight: 8,
    paddingBottom: 8,
  },
  skeletonStackedCard: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 0,
    bottom: 0,
    borderRadius: 26,
    backgroundColor: COLORS.gray100,
  },
  skeletonCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 8,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.05,
        shadowRadius: 16,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  skeletonCardContent: {
    paddingHorizontal: 6,
    paddingTop: 12,
    paddingBottom: 4,
  },

  cardActions: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    flexDirection: 'row',
    gap: SPACING.xs,
    zIndex: 10,
  },
  actionButton: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
  renameButton: {
    borderColor: `${COLORS.primary}40`,
  },
  deleteButton: {
    borderColor: `${COLORS.danger}40`,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  modalContainer: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xxl,
    padding: SPACING.xxl,
    width: '100%',
    maxWidth: 400,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  warningIconWrap: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalCloseBtn: {
    padding: SPACING.xs,
  },
  modalSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
    lineHeight: 20,
  },
  modalInput: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    fontSize: 16,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surfaceSecondary,
    marginBottom: SPACING.sm,
  },
  modalInputError: {
    borderColor: COLORS.danger,
  },
  modalErrorText: {
    fontSize: 13,
    color: COLORS.danger,
    marginBottom: SPACING.md,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  modalButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  modalCancelButton: {
    backgroundColor: COLORS.gray100,
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  modalSaveButton: {
    backgroundColor: COLORS.primary,
  },
  modalDeleteButton: {
    backgroundColor: COLORS.danger,
  },
  modalSaveText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
  modalButtonDisabled: {
    opacity: 0.6,
  },

  // ─── Toast ──────────────────────────────────────────────────────────────
  toast: {
    position: 'absolute',
    bottom: SPACING.xxxl,
    left: SPACING.xl,
    right: SPACING.xl,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  toastSuccess: {
    backgroundColor: COLORS.primary, // Changed to match savedNotes.tsx (was COLORS.textPrimary)
  },
  toastError: {
    backgroundColor: COLORS.danger,
  },
  toastText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});