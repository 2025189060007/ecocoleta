import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  AlertCircle,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Recycle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react-native';
import {
  AppShell,
  EcoMap,
  SectionHeader,
  StateView,
  type MapPoint,
  type UserCoordinates,
} from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsive } from '../../hooks/useResponsive';
import { ApiError } from '../../services/api';
import { materialService } from '../../services/materialService';
import { pontoService } from '../../services/pontoService';
import { colors, radius, spacing, typography } from '../../constants/theme';
import type { Material } from '../../types/material';
import type {
  ModoFiltroMateriais,
  PontoColeta,
  PontoStatus,
} from '../../types/ponto';
import {
  calculateDistanceKm,
  formatDistance,
  getPointCoordinates,
} from '../../utils/geo';

function formatTime(value: string | null): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed.slice(0, 5);
  }
  return trimmed;
}

function formatHorario(ponto: PontoColeta): string | null {
  const abertura = formatTime(ponto.horario_abertura);
  const fechamento = formatTime(ponto.horario_fechamento);

  if (abertura && fechamento) {
    return `${abertura} às ${fechamento}`;
  }
  if (abertura) {
    return `A partir de ${abertura}`;
  }
  if (fechamento) {
    return `Até ${fechamento}`;
  }
  return null;
}

function formatStatusLabel(status: PontoStatus): string {
  switch (status) {
    case 'aprovado':
      return 'Aprovado';
    case 'pendente':
      return 'Pendente';
    case 'inativo':
      return 'Inativo';
    default:
      return status;
  }
}

export default function ExplorarScreen() {
  const { isMobile } = useResponsive();
  const { isAuthenticated, usuario } = useAuth();
  const router = useRouter();

  const [pontos, setPontos] = useState<PontoColeta[]>([]);
  const [materiaisDisponiveis, setMateriaisDisponiveis] = useState<Material[]>([]);
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<number[]>([]);
  const [modoMateriais, setModoMateriais] =
    useState<ModoFiltroMateriais>('qualquer');

  const [loading, setLoading] = useState(true);
  const [errorInfo, setErrorInfo] = useState<{
    message: string;
    status: number | null;
  } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [userLocation, setUserLocation] = useState<UserCoordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const loadMateriais = useCallback(async () => {
    try {
      const data = await materialService.listar();
      const ativos = Array.isArray(data)
        ? data.filter((item) => Boolean(item.ativo))
        : [];
      setMateriaisDisponiveis(ativos);
    } catch {
      // Mantém a listagem de pontos utilizável mesmo se os filtros de materiais falharem.
    }
  }, []);

  const loadPontos = useCallback(async () => {
    setLoading(true);
    setErrorInfo(null);

    try {
      const params =
        selectedMaterialIds.length > 0
          ? {
              materiais: selectedMaterialIds,
              modo_materiais: modoMateriais,
            }
          : undefined;
      const data = await pontoService.listar(params);
      setPontos(Array.isArray(data) ? data : []);
    } catch (error) {
      if (error instanceof ApiError) {
        let message = error.message;
        if (error.status === 401 && error.message.startsWith('Erro na requisição')) {
          message = 'Sua sessão expirou ou é inválida. Entre novamente para continuar.';
        }
        setErrorInfo({ message, status: error.status });
      } else {
        setErrorInfo({
          message: 'Não foi possível carregar os pontos de coleta.',
          status: null,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [selectedMaterialIds, modoMateriais]);

  useFocusEffect(
    useCallback(() => {
      loadMateriais();
    }, [loadMateriais])
  );

  useFocusEffect(
    useCallback(() => {
      loadPontos();
    }, [loadPontos, isAuthenticated])
  );

  const handleToggleMaterial = (materialId: number) => {
    setSelectedMaterialIds((prev) =>
      prev.includes(materialId)
        ? prev.filter((id) => id !== materialId)
        : [...prev, materialId]
    );
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedMaterialIds([]);
    setModoMateriais('qualquer');
  };

  const handleRequestLocation = async () => {
    setLocating(true);
    setLocationNotice(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationNotice(
          'Permissão de localização recusada. Você pode continuar buscando pontos pelo bairro, cidade ou endereço.'
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setUserLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    } catch {
      setLocationNotice(
        'Não foi possível obter sua localização no momento. Tente novamente ou busque pelo endereço.'
      );
    } finally {
      setLocating(false);
    }
  };

  const filteredWithDistance = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    const filtered = query
      ? pontos.filter((item) => {
          const materialNames = Array.isArray(item.materiais)
            ? item.materiais.map((material) => material.nome)
            : [];
          const fields = [
            item.nome,
            item.descricao,
            item.logradouro,
            item.bairro,
            item.cidade,
            item.estado,
            item.cep,
            ...materialNames,
          ];
          return fields.some(
            (field) =>
              typeof field === 'string' && field.toLowerCase().includes(query)
          );
        })
      : pontos;

    const enriched = filtered.map((ponto) => {
      const coords = getPointCoordinates(ponto.latitude, ponto.longitude);
      const distanceKm =
        userLocation && coords
          ? calculateDistanceKm(userLocation, coords)
          : null;
      return { ponto, coords, distanceKm };
    });

    if (userLocation) {
      enriched.sort((a, b) => {
        if (a.distanceKm !== null && b.distanceKm !== null) {
          return a.distanceKm - b.distanceKm;
        }
        if (a.distanceKm !== null) return -1;
        if (b.distanceKm !== null) return 1;
        return 0;
      });
    }

    return enriched;
  }, [pontos, searchTerm, userLocation]);

  const mapPoints = useMemo<MapPoint[]>(() => {
    return filteredWithDistance
      .filter((entry) => entry.coords !== null)
      .map(({ ponto, coords }) => ({
        id: ponto.id,
        nome: ponto.nome,
        endereco: [
          [ponto.logradouro, ponto.numero].filter(Boolean).join(', '),
          ponto.bairro,
          [ponto.cidade, ponto.estado].filter(Boolean).join('/'),
        ]
          .filter(Boolean)
          .join(' · '),
        latitude: coords!.latitude,
        longitude: coords!.longitude,
        materiais: Array.isArray(ponto.materiais)
          ? ponto.materiais.map((item) => item.nome).filter(Boolean)
          : [],
      }));
  }, [filteredWithDistance]);

  const pointsWithoutCoords = filteredWithDistance.length - mapPoints.length;
  const showStatus = usuario?.tipo === 'admin';
  const hasActiveFilter =
    searchTerm.trim().length > 0 || selectedMaterialIds.length > 0;

  return (
    <AppShell mobileTitle="Explorar">
      <View style={styles.sectionBlock}>
        <SectionHeader
          title="Encontre pontos de coleta"
          subtitle="Visualize locais de entrega voluntária no mapa, filtre por materiais aceitos ou pesquise pelo endereço."
          rightSlot={
            <View style={styles.headerActions}>
              <Pressable
                onPress={handleRequestLocation}
                disabled={locating}
                accessibilityRole="button"
                accessibilityLabel={
                  userLocation
                    ? 'Atualizar localização GPS'
                    : 'Usar minha localização GPS'
                }
                accessibilityState={{ disabled: locating, busy: locating }}
                style={({ pressed }) => [
                  styles.iconButton,
                  userLocation && styles.iconButtonActive,
                  pressed && !locating && styles.iconButtonPressed,
                  locating && styles.iconButtonDisabled,
                ]}
              >
                {locating ? (
                  <ActivityIndicator
                    size="small"
                    color={userLocation ? colors.onPrimary : colors.primary}
                  />
                ) : (
                  <Navigation
                    size={18}
                    color={userLocation ? colors.onPrimary : colors.primary}
                    strokeWidth={2}
                  />
                )}
              </Pressable>

              {userLocation ? (
                <Pressable
                  onPress={() => {
                    setUserLocation(null);
                    setLocationNotice(null);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Limpar localização GPS"
                  style={({ pressed }) => [
                    styles.iconButton,
                    pressed && styles.iconButtonPressed,
                  ]}
                >
                  <X size={18} color={colors.inkSecondary} strokeWidth={2} />
                </Pressable>
              ) : null}
            </View>
          }
        />

        {locationNotice ? (
          <View style={styles.noticeBanner} accessibilityRole="alert">
            <AlertCircle size={18} color={colors.warning} strokeWidth={2} />
            <Text style={styles.noticeBannerText}>{locationNotice}</Text>
          </View>
        ) : null}

        <View style={styles.mapCard}>
          <EcoMap
            points={mapPoints}
            userLocation={userLocation}
            height={isMobile ? 300 : 340}
            onSelectPoint={(id) => router.push(`/pontos/${id}`)}
          />
          <View style={styles.mapLegendRow}>
            <Text style={styles.mapLegendText}>
              {mapPoints.length}{' '}
              {mapPoints.length === 1 ? 'ponto no mapa' : 'pontos no mapa'}
              {pointsWithoutCoords > 0
                ? ` · ${pointsWithoutCoords} sem coordenadas cadastradas`
                : ''}
              {userLocation ? ' · Sua localização ativa' : ''}
            </Text>
          </View>
        </View>

        <View style={styles.filtersBlock}>
          <View style={styles.searchWrapper}>
            <View style={styles.searchIconSlot}>
              <Search size={18} color={colors.inkMuted} strokeWidth={2} />
            </View>
            <TextInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder="Buscar por nome, bairro, cidade ou endereço..."
              placeholderTextColor={colors.inkMuted}
              accessibilityLabel="Buscar pontos de coleta"
              style={styles.searchInput}
            />
            {searchTerm.length > 0 ? (
              <Pressable
                onPress={() => setSearchTerm('')}
                accessibilityRole="button"
                accessibilityLabel="Limpar busca"
                style={styles.clearButton}
              >
                <X size={16} color={colors.inkSecondary} strokeWidth={2} />
              </Pressable>
            ) : null}
          </View>

          {materiaisDisponiveis.length > 0 ? (
            <View style={styles.materialFilterSection}>
              <View style={styles.materialFilterHeader}>
                <Text style={styles.materialFilterLabel}>
                  Filtrar por materiais aceitos
                </Text>

                <View style={styles.materialFilterMetaActions}>
                  {selectedMaterialIds.length > 1 ? (
                    <View
                      style={styles.modeSegmented}
                      accessibilityRole="tablist"
                    >
                      {(
                        [
                          { id: 'qualquer', label: 'Qualquer um' },
                          { id: 'todos', label: 'Todos' },
                        ] as const
                      ).map((opt) => {
                        const selected = modoMateriais === opt.id;
                        return (
                          <Pressable
                            key={opt.id}
                            onPress={() => setModoMateriais(opt.id)}
                            accessibilityRole="tab"
                            accessibilityState={{ selected }}
                            style={[
                              styles.modeSegmentButton,
                              selected && styles.modeSegmentButtonActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.modeSegmentText,
                                selected && styles.modeSegmentTextActive,
                              ]}
                            >
                              {opt.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}

                  {selectedMaterialIds.length > 0 ? (
                    <Pressable
                      onPress={() => {
                        setSelectedMaterialIds([]);
                        setModoMateriais('qualquer');
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Limpar filtro de materiais"
                      style={styles.clearMaterialsButton}
                    >
                      <Text style={styles.clearMaterialsText}>Limpar</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.materialFilterRow}
              >
                {materiaisDisponiveis.map((material) => {
                  const selected = selectedMaterialIds.includes(material.id);
                  return (
                    <Pressable
                      key={material.id}
                      onPress={() => handleToggleMaterial(material.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`Filtrar por ${material.nome}`}
                      style={({ pressed }) => [
                        styles.materialFilterButton,
                        selected && styles.materialFilterButtonActive,
                        pressed &&
                          !selected &&
                          styles.materialFilterButtonPressed,
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.materialFilterButtonText,
                          selected && styles.materialFilterButtonTextActive,
                        ]}
                      >
                        {material.nome}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}
        </View>

        {loading && pontos.length === 0 ? (
          <StateView
            kind="loading"
            title="Carregando pontos de coleta"
            description="Buscando os locais de entrega disponíveis no EcoColeta."
          />
        ) : errorInfo && pontos.length === 0 ? (
          <StateView
            kind="error"
            title="Não foi possível carregar os pontos de coleta"
            description={errorInfo.message}
            actionLabel={
              errorInfo.status === 401 ? 'Entrar novamente' : 'Tentar novamente'
            }
            onAction={
              errorInfo.status === 401 ? () => router.push('/conta') : loadPontos
            }
          />
        ) : (
          <View style={styles.listBlock}>
            <View style={styles.listHeaderRow}>
              <Text style={styles.countText}>
                {filteredWithDistance.length}{' '}
                {filteredWithDistance.length === 1
                  ? 'ponto encontrado'
                  : 'pontos encontrados'}
              </Text>

              <Pressable
                onPress={loadPontos}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel="Atualizar lista de pontos"
                accessibilityState={{ disabled: loading, busy: loading }}
                style={({ pressed }) => [
                  styles.iconButton,
                  pressed && !loading && styles.iconButtonPressed,
                  loading && styles.iconButtonDisabled,
                ]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <RefreshCw size={18} color={colors.ink} strokeWidth={2} />
                )}
              </Pressable>
            </View>

            {filteredWithDistance.length === 0 ? (
              <StateView
                kind="empty"
                title={
                  hasActiveFilter
                    ? 'Nenhum ponto encontrado'
                    : 'Nenhum ponto de coleta disponível ainda'
                }
                description={
                  hasActiveFilter
                    ? 'Nenhum ponto corresponde aos filtros aplicados. Tente outro material, termo ou limpe os filtros.'
                    : 'Não há pontos de coleta disponíveis para exibição no momento.'
                }
                actionLabel={hasActiveFilter ? 'Limpar filtros' : undefined}
                onAction={hasActiveFilter ? handleClearFilters : undefined}
              />
            ) : (
              <View style={[styles.grid, !isMobile && styles.gridTwoCol]}>
                {filteredWithDistance.map(({ ponto, distanceKm }) => {
                  const horario = formatHorario(ponto);
                  const materiaisNomes = Array.isArray(ponto.materiais)
                    ? ponto.materiais.map((item) => item.nome)
                    : [];
                  const addressLine1 = [
                    ponto.logradouro,
                    ponto.numero,
                    ponto.complemento,
                  ]
                    .filter(Boolean)
                    .join(', ');
                  const addressLine2 = [
                    ponto.bairro,
                    [ponto.cidade, ponto.estado].filter(Boolean).join('/'),
                    ponto.cep ? `CEP ${ponto.cep}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <Pressable
                      key={ponto.id}
                      onPress={() => router.push(`/pontos/${ponto.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={`Ver detalhes de ${ponto.nome}`}
                      style={({ pressed }) => [
                        styles.pointCard,
                        !isMobile && styles.pointCardDesktop,
                        pressed && styles.pointCardPressed,
                      ]}
                    >
                      <View style={styles.pointHeader}>
                        <Text style={styles.pointTitle}>{ponto.nome}</Text>
                        {distanceKm !== null ? (
                          <Text style={styles.distanceText}>
                            {formatDistance(distanceKm)}
                          </Text>
                        ) : showStatus || ponto.status !== 'aprovado' ? (
                          <Text
                            style={[
                              styles.pointStatus,
                              ponto.status === 'pendente' &&
                                styles.pointStatusPending,
                              ponto.status === 'inativo' &&
                                styles.pointStatusInactive,
                            ]}
                          >
                            {formatStatusLabel(ponto.status)}
                          </Text>
                        ) : null}
                      </View>

                      {distanceKm !== null &&
                      (showStatus || ponto.status !== 'aprovado') ? (
                        <Text
                          style={[
                            styles.pointStatus,
                            ponto.status === 'pendente' &&
                              styles.pointStatusPending,
                            ponto.status === 'inativo' &&
                              styles.pointStatusInactive,
                          ]}
                        >
                          {formatStatusLabel(ponto.status)}
                        </Text>
                      ) : null}

                      {ponto.descricao ? (
                        <Text numberOfLines={2} style={styles.pointDescription}>
                          {ponto.descricao}
                        </Text>
                      ) : null}

                      <View style={styles.pointDivider} />

                      <View style={styles.metaGroup}>
                        <View style={styles.metaRow}>
                          <MapPin
                            size={16}
                            color={colors.primary}
                            strokeWidth={2}
                          />
                          <View style={styles.metaTextBlock}>
                            <Text style={styles.metaPrimary}>{addressLine1}</Text>
                            {addressLine2 ? (
                              <Text style={styles.metaSecondary}>
                                {addressLine2}
                              </Text>
                            ) : null}
                          </View>
                        </View>

                        {materiaisNomes.length > 0 ? (
                          <View style={styles.metaRow}>
                            <Recycle
                              size={16}
                              color={colors.primary}
                              strokeWidth={2}
                            />
                            <View style={styles.metaTextBlock}>
                              <Text style={styles.metaMaterials}>
                                {materiaisNomes.join(' · ')}
                              </Text>
                            </View>
                          </View>
                        ) : null}

                        {horario || ponto.dias_funcionamento ? (
                          <View style={styles.metaRow}>
                            <Clock
                              size={16}
                              color={colors.inkSecondary}
                              strokeWidth={2}
                            />
                            <View style={styles.metaTextBlock}>
                              <Text style={styles.metaSecondary}>
                                {[ponto.dias_funcionamento, horario]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </Text>
                            </View>
                          </View>
                        ) : null}

                        {ponto.telefone || ponto.email ? (
                          <View style={styles.contactRow}>
                            {ponto.telefone ? (
                              <View style={styles.contactItem}>
                                <Phone
                                  size={15}
                                  color={colors.inkSecondary}
                                  strokeWidth={2}
                                />
                                <Text style={styles.metaSecondary}>
                                  {ponto.telefone}
                                </Text>
                              </View>
                            ) : null}
                            {ponto.email ? (
                              <View style={styles.contactItem}>
                                <Mail
                                  size={15}
                                  color={colors.inkSecondary}
                                  strokeWidth={2}
                                />
                                <Text style={styles.metaSecondary}>
                                  {ponto.email}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        ) : null}
                      </View>

                      <View style={styles.cardActionRow}>
                        <Text style={styles.cardActionText}>Ver detalhes</Text>
                        <ChevronRight
                          size={16}
                          color={colors.primary}
                          strokeWidth={2}
                        />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  sectionBlock: {
    gap: spacing.lg,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconButton: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  iconButtonPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  iconButtonDisabled: {
    opacity: 0.6,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.warningSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  noticeBannerText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    color: colors.warning,
  },
  mapCard: {
    gap: spacing.sm,
  },
  mapLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mapLegendText: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  filtersBlock: {
    gap: spacing.md,
  },
  searchWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  searchIconSlot: {
    position: 'absolute',
    left: spacing.lg,
    zIndex: 1,
  },
  searchInput: {
    minHeight: 46,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingLeft: 44,
    paddingRight: 48,
    paddingVertical: spacing.md,
    fontFamily: typography.sans,
    fontSize: 15,
    color: colors.ink,
  },
  clearButton: {
    position: 'absolute',
    right: 4,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  materialFilterSection: {
    gap: spacing.sm,
  },
  materialFilterHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  materialFilterLabel: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  materialFilterMetaActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  modeSegmented: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: 2,
    gap: 2,
  },
  modeSegmentButton: {
    minHeight: 32,
    paddingHorizontal: spacing.sm,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeSegmentButtonActive: {
    backgroundColor: colors.surface,
  },
  modeSegmentText: {
    fontFamily: typography.sans,
    fontSize: 12,
    fontWeight: '500',
    color: colors.inkSecondary,
  },
  modeSegmentTextActive: {
    color: colors.ink,
    fontWeight: '600',
  },
  clearMaterialsButton: {
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearMaterialsText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  materialFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 2,
  },
  materialFilterButton: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  materialFilterButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  materialFilterButtonPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  materialFilterButtonText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  materialFilterButtonTextActive: {
    color: colors.onPrimary,
  },
  listBlock: {
    gap: spacing.md,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  countText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  grid: {
    gap: spacing.md,
  },
  gridTwoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  pointCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  pointCardDesktop: {
    width: '48.6%',
    minWidth: 320,
  },
  pointCardPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  pointHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  pointTitle: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  distanceText: {
    fontFamily: typography.mono,
    fontSize: 13,
    fontWeight: '700',
    color: colors.info,
    fontVariant: ['tabular-nums'],
  },
  pointStatus: {
    fontFamily: typography.sans,
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  pointStatusPending: {
    color: colors.warning,
  },
  pointStatusInactive: {
    color: colors.error,
  },
  pointDescription: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSecondary,
  },
  pointDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  metaGroup: {
    gap: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  metaTextBlock: {
    flex: 1,
    gap: 2,
  },
  metaPrimary: {
    fontFamily: typography.sans,
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  metaSecondary: {
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    color: colors.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  metaMaterials: {
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: colors.primary,
  },
  contactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
    paddingTop: spacing.xs,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  cardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    paddingTop: spacing.xs,
  },
  cardActionText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
});
