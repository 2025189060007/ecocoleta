import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Recycle,
} from 'lucide-react-native';
import {
  ActionButton,
  AppShell,
  EcoMap,
  type MapPoint,
  SectionHeader,
  StateView,
} from '../../../components';
import { useAuth } from '../../../contexts/AuthContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { ApiError } from '../../../services/api';
import { pontoService } from '../../../services/pontoService';
import { colors, radius, spacing, typography } from '../../../constants/theme';
import type { PontoColeta, PontoStatus } from '../../../types/ponto';
import { getPointCoordinates } from '../../../utils/geo';

type ValidStatus = 'pendente' | 'aprovado' | 'inativo';

const STATUS_OPTIONS: { value: ValidStatus; label: string }[] = [
  { value: 'aprovado', label: 'Aprovado' },
  { value: 'pendente', label: 'Pendente' },
  { value: 'inativo', label: 'Inativo' },
];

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

export default function PontoDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAuthenticated, usuario } = useAuth();
  const { isMobile } = useResponsive();
  const router = useRouter();

  const numericId = Number(id);
  const validId = Number.isInteger(numericId) && numericId > 0;

  const [ponto, setPonto] = useState<PontoColeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorInfo, setErrorInfo] = useState<{
    message: string;
    status: number | null;
  } | null>(null);

  const [pendingStatus, setPendingStatus] = useState<ValidStatus | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const loadPonto = useCallback(async () => {
    if (!validId) {
      return;
    }

    setLoading(true);
    setErrorInfo(null);

    try {
      const data = await pontoService.buscarPorId(numericId);
      setPonto(data);
    } catch (error) {
      if (error instanceof ApiError) {
        let message = error.message;
        if (error.status === 404 && error.message.startsWith('Erro na requisição')) {
          message = 'Ponto de coleta não encontrado.';
        }
        setErrorInfo({ message, status: error.status });
      } else {
        setErrorInfo({
          message: 'Não foi possível carregar os detalhes do ponto de coleta.',
          status: null,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [numericId, validId]);

  useEffect(() => {
    loadPonto();
  }, [loadPonto]);

  useFocusEffect(
    useCallback(() => {
      loadPonto();
    }, [loadPonto])
  );

  const coords = ponto
    ? getPointCoordinates(ponto.latitude, ponto.longitude)
    : null;

  const fullAddress = ponto
    ? [
        [ponto.logradouro, ponto.numero, ponto.complemento]
          .filter(Boolean)
          .join(', '),
        ponto.bairro,
        [ponto.cidade, ponto.estado].filter(Boolean).join(' - '),
        ponto.cep ? `CEP ${ponto.cep}` : null,
      ]
        .filter(Boolean)
        .join(', ')
    : '';

  const detailMapPoints = useMemo<MapPoint[]>(() => {
    if (!ponto || !coords) {
      return [];
    }
    return [
      {
        id: ponto.id,
        nome: ponto.nome,
        endereco: fullAddress,
        latitude: coords.latitude,
        longitude: coords.longitude,
        materiais: Array.isArray(ponto.materiais)
          ? ponto.materiais.map((item) => item.nome).filter(Boolean)
          : [],
      },
    ];
  }, [ponto, coords, fullAddress]);

  const handleOpenExternalMap = () => {
    if (!ponto) {
      return;
    }

    const query = coords
      ? `${coords.latitude},${coords.longitude}`
      : encodeURIComponent(fullAddress);

    const url =
      Platform.OS === 'ios'
        ? `https://maps.apple.com/?q=${query}`
        : `https://www.google.com/maps/search/?api=1&query=${query}`;

    Linking.openURL(url).catch(() => {});
  };

  const handleConfirmStatusChange = async () => {
    if (!ponto || !pendingStatus) {
      return;
    }

    setUpdatingStatus(true);
    setStatusError(null);
    setStatusFeedback(null);

    try {
      const response = await pontoService.alterarStatus(ponto.id, {
        status: pendingStatus,
      });
      setPendingStatus(null);
      setStatusFeedback(response.mensagem);
      await loadPonto();
    } catch (error) {
      if (error instanceof ApiError) {
        setStatusError(error.message);
      } else {
        setStatusError('Não foi possível alterar o status do ponto.');
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  const isAdmin = isAuthenticated && usuario?.tipo === 'admin';
  const canEdit =
    isAuthenticated &&
    ponto !== null &&
    (isAdmin ||
      (usuario?.tipo === 'parceiro' && ponto.responsavel_id === usuario.id));

  return (
    <AppShell
      mobileTitle="Ponto de coleta"
      backHref="/"
      backLabel="Voltar para Explorar"
    >
      <View style={styles.container}>
        {!validId ? (
          <StateView
            kind="error"
            title="Ponto inválido"
            description="O identificador informado não é válido."
            actionLabel="Voltar para Explorar"
            onAction={() => router.push('/')}
          />
        ) : loading && !ponto ? (
          <StateView
            kind="loading"
            title="Carregando ponto de coleta"
            description="Buscando as informações completas do local selecionado."
          />
        ) : errorInfo && !ponto ? (
          <StateView
            kind="error"
            title="Não foi possível carregar o ponto"
            description={errorInfo.message}
            actionLabel={
              errorInfo.status === 404 ? 'Voltar para Explorar' : 'Tentar novamente'
            }
            onAction={
              errorInfo.status === 404 ? () => router.push('/') : loadPonto
            }
          />
        ) : ponto ? (
          <>
            <SectionHeader
              title={ponto.nome}
              subtitle={ponto.descricao || undefined}
              rightSlot={
                <View style={styles.headerActions}>
                  {canEdit ? (
                    <ActionButton
                      label="Editar ponto"
                      onPress={() => router.push(`/pontos/${ponto.id}/editar`)}
                      variant="primary"
                      icon={<Edit3 size={16} color={colors.onPrimary} strokeWidth={2} />}
                    />
                  ) : null}
                  <ActionButton
                    label="Abrir no mapa externo"
                    onPress={handleOpenExternalMap}
                    variant="secondary"
                    icon={<ExternalLink size={16} color={colors.ink} strokeWidth={2} />}
                  />
                </View>
              }
            />

            {detailMapPoints.length > 0 ? (
              <View style={styles.mapBlock}>
                <EcoMap points={detailMapPoints} height={280} />
              </View>
            ) : null}

            <View style={[styles.grid, !isMobile && styles.gridDesktop]}>
              <View style={styles.card}>
                <View style={styles.cardTitleRow}>
                  <Text style={styles.cardTitle}>Localização e atendimento</Text>
                  {isAdmin || ponto.status !== 'aprovado' ? (
                    <Text
                      style={[
                        styles.statusText,
                        ponto.status === 'pendente' && styles.statusPending,
                        ponto.status === 'inativo' && styles.statusInactive,
                      ]}
                    >
                      {formatStatusLabel(ponto.status)}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.infoRow}>
                  <View style={styles.iconBox}>
                    <MapPin size={18} color={colors.primary} strokeWidth={2} />
                  </View>
                  <View style={styles.infoTextBlock}>
                    <Text style={styles.infoLabel}>Endereço</Text>
                    <Text style={styles.infoValue}>
                      {[ponto.logradouro, ponto.numero, ponto.complemento]
                        .filter(Boolean)
                        .join(', ')}
                    </Text>
                    <Text style={styles.infoSubvalue}>
                      {[
                        ponto.bairro,
                        [ponto.cidade, ponto.estado].filter(Boolean).join('/'),
                        ponto.cep ? `CEP ${ponto.cep}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.infoRow}>
                  <View style={styles.iconBox}>
                    <Clock size={18} color={colors.primary} strokeWidth={2} />
                  </View>
                  <View style={styles.infoTextBlock}>
                    <Text style={styles.infoLabel}>Funcionamento</Text>
                    <Text style={styles.infoValue}>
                      {[ponto.dias_funcionamento, formatHorario(ponto)]
                        .filter(Boolean)
                        .join(' · ') || 'Horário não informado'}
                    </Text>
                  </View>
                </View>

                {ponto.telefone ? (
                  <>
                    <View style={styles.divider} />
                    <Pressable
                      onPress={() =>
                        Linking.openURL(`tel:${ponto.telefone}`).catch(() => {})
                      }
                      accessibilityRole="link"
                      accessibilityLabel={`Ligar para ${ponto.telefone}`}
                      style={styles.infoRow}
                    >
                      <View style={styles.iconBox}>
                        <Phone size={18} color={colors.primary} strokeWidth={2} />
                      </View>
                      <View style={styles.infoTextBlock}>
                        <Text style={styles.infoLabel}>Telefone</Text>
                        <Text style={styles.infoLink}>{ponto.telefone}</Text>
                      </View>
                    </Pressable>
                  </>
                ) : null}

                {ponto.email ? (
                  <>
                    <View style={styles.divider} />
                    <Pressable
                      onPress={() =>
                        Linking.openURL(`mailto:${ponto.email}`).catch(() => {})
                      }
                      accessibilityRole="link"
                      accessibilityLabel={`Enviar e-mail para ${ponto.email}`}
                      style={styles.infoRow}
                    >
                      <View style={styles.iconBox}>
                        <Mail size={18} color={colors.primary} strokeWidth={2} />
                      </View>
                      <View style={styles.infoTextBlock}>
                        <Text style={styles.infoLabel}>E-mail</Text>
                        <Text style={styles.infoLink}>{ponto.email}</Text>
                      </View>
                    </Pressable>
                  </>
                ) : null}
              </View>

              <View style={styles.sideColumn}>
                <View style={styles.sideCard}>
                  <View style={styles.sideHeader}>
                    <View style={styles.iconBox}>
                      <Recycle size={18} color={colors.primary} strokeWidth={2} />
                    </View>
                    <Text style={styles.cardTitle}>Materiais aceitos</Text>
                  </View>

                  {Array.isArray(ponto.materiais) && ponto.materiais.length > 0 ? (
                    <View style={styles.materialsList}>
                      {ponto.materiais.map((material, index) => (
                        <View key={material.id}>
                          {index > 0 ? <View style={styles.materialDivider} /> : null}
                          <View style={styles.materialItem}>
                            <Text style={styles.materialName}>{material.nome}</Text>
                            {material.observacao ? (
                              <Text style={styles.materialObs}>
                                {material.observacao}
                              </Text>
                            ) : material.descricao ? (
                              <Text style={styles.materialDesc}>
                                {material.descricao}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={styles.sideDescription}>
                      Nenhum material informado para este ponto de coleta.
                    </Text>
                  )}

                  {!coords ? (
                    <Text style={styles.sideNote}>
                      Coordenadas geográficas ainda não cadastradas para este local;
                      utilize o endereço completo ou o botão de mapa externo acima.
                    </Text>
                  ) : null}
                </View>

                {isAdmin ? (
                  <View style={styles.adminStatusCard}>
                    <Text style={styles.cardTitle}>Situação do ponto</Text>
                    <Text style={styles.sideDescription}>
                      Controle a visibilidade pública deste ponto de coleta.
                    </Text>

                    {statusFeedback ? (
                      <View style={styles.successBanner} accessibilityRole="summary">
                        <CheckCircle2 size={17} color={colors.primary} strokeWidth={2} />
                        <Text style={styles.successBannerText}>{statusFeedback}</Text>
                      </View>
                    ) : null}

                    {statusError ? (
                      <View style={styles.errorBanner} accessibilityRole="alert">
                        <AlertCircle size={17} color={colors.error} strokeWidth={2} />
                        <Text style={styles.errorBannerText}>{statusError}</Text>
                      </View>
                    ) : null}

                    <View style={styles.statusOptionsRow}>
                      {STATUS_OPTIONS.map((option) => {
                        const isCurrent = ponto.status === option.value;
                        const isSelectedPending = pendingStatus === option.value;
                        return (
                          <Pressable
                            key={option.value}
                            onPress={() => {
                              if (isCurrent) {
                                setPendingStatus(null);
                              } else {
                                setPendingStatus(option.value);
                                setStatusError(null);
                                setStatusFeedback(null);
                              }
                            }}
                            disabled={updatingStatus}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isCurrent || isSelectedPending }}
                            style={[
                              styles.statusChoice,
                              isCurrent && styles.statusChoiceCurrent,
                              isSelectedPending && styles.statusChoicePending,
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusChoiceText,
                                (isCurrent || isSelectedPending) &&
                                  styles.statusChoiceTextActive,
                              ]}
                            >
                              {option.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    {pendingStatus ? (
                      <View style={styles.confirmBox}>
                        <Text style={styles.confirmText}>
                          Alterar a situação deste ponto para{' '}
                          {formatStatusLabel(pendingStatus)}?
                        </Text>
                        <View style={styles.confirmActions}>
                          <ActionButton
                            label="Confirmar alteração"
                            onPress={handleConfirmStatusChange}
                            loading={updatingStatus}
                            variant="primary"
                          />
                          <ActionButton
                            label="Cancelar"
                            onPress={() => setPendingStatus(null)}
                            disabled={updatingStatus}
                            variant="secondary"
                          />
                        </View>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            </View>
          </>
        ) : null}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
  },
  headerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  mapBlock: {
    gap: spacing.sm,
  },
  grid: {
    gap: spacing.xl,
  },
  gridDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xxl,
  },
  card: {
    flex: 1.35,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    gap: spacing.lg,
  },
  sideColumn: {
    flex: 1,
    gap: spacing.lg,
  },
  sideCard: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  adminStatusCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  statusOptionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statusChoice: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusChoiceCurrent: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  statusChoicePending: {
    backgroundColor: colors.warningSoft,
    borderColor: colors.warning,
  },
  statusChoiceText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  statusChoiceTextActive: {
    color: colors.ink,
  },
  confirmBox: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  confirmText: {
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: colors.ink,
  },
  confirmActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  successBannerText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.errorSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  errorBannerText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '500',
    color: colors.error,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  cardTitle: {
    fontFamily: typography.sans,
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  statusText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  statusPending: {
    color: colors.warning,
  },
  statusInactive: {
    color: colors.error,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  infoTextBlock: {
    flex: 1,
    gap: 2,
  },
  infoLabel: {
    fontFamily: typography.sans,
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  infoValue: {
    fontFamily: typography.sans,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 21,
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  infoSubvalue: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  infoLink: {
    fontFamily: typography.sans,
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  sideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  sideDescription: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 21,
    color: colors.inkSecondary,
  },
  sideNote: {
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    color: colors.inkMuted,
  },
  materialsList: {
    gap: spacing.sm,
  },
  materialDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: spacing.sm,
  },
  materialItem: {
    gap: 2,
  },
  materialName: {
    fontFamily: typography.sans,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  materialObs: {
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    color: colors.primary,
  },
  materialDesc: {
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    color: colors.inkSecondary,
  },
});
