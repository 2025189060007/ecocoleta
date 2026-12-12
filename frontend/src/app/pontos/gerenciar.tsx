import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ChevronRight,
  Info,
  MapPin,
  Plus,
  Recycle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react-native';
import { ActionButton, AppShell, SectionHeader, StateView } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsive } from '../../hooks/useResponsive';
import { ApiError } from '../../services/api';
import { pontoService } from '../../services/pontoService';
import { colors, radius, spacing, typography } from '../../constants/theme';
import type { PontoColeta, PontoStatus } from '../../types/ponto';

type StatusFilter = 'todos' | 'aprovado' | 'pendente' | 'inativo';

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

export default function PontosGerenciarScreen() {
  const { isAuthenticated, usuario } = useAuth();
  const { isMobile } = useResponsive();
  const router = useRouter();

  const isAdmin = isAuthenticated && usuario?.tipo === 'admin';
  const isParceiro = isAuthenticated && usuario?.tipo === 'parceiro';
  const canManage = isAdmin || isParceiro;

  const [pontos, setPontos] = useState<PontoColeta[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');

  const loadPontos = useCallback(async () => {
    if (!canManage) {
      setPontos([]);
      setErrorMessage(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const list = await pontoService.listar();
      const normalized = Array.isArray(list) ? list : [];
      if (isParceiro && usuario) {
        setPontos(normalized.filter((item) => item.responsavel_id === usuario.id));
      } else {
        setPontos(normalized);
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Não foi possível carregar os pontos de coleta.');
      }
    } finally {
      setLoading(false);
    }
  }, [canManage, isParceiro, usuario]);

  useFocusEffect(
    useCallback(() => {
      loadPontos();
    }, [loadPontos])
  );

  const filteredPontos = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return pontos.filter((item) => {
      if (isAdmin && statusFilter !== 'todos' && item.status !== statusFilter) {
        return false;
      }

      if (!query) return true;

      const materialNames = Array.isArray(item.materiais)
        ? item.materiais.map((material) => material.nome)
        : [];
      const fields = [
        item.nome,
        item.logradouro,
        item.bairro,
        item.cidade,
        item.estado,
        ...materialNames,
      ];
      return fields.some(
        (field) => typeof field === 'string' && field.toLowerCase().includes(query)
      );
    });
  }, [pontos, searchTerm, statusFilter, isAdmin]);

  return (
    <AppShell
      mobileTitle={isAdmin ? 'Gerenciar pontos' : 'Meus pontos'}
      backHref={canManage ? '/gestao' : '/'}
      backLabel={canManage ? 'Voltar para Gestão' : 'Voltar para Explorar'}
    >
      <View style={styles.container}>
        <SectionHeader
          title={isAdmin ? 'Gerenciar pontos de coleta' : 'Meus pontos de coleta'}
          subtitle={
            isAdmin
              ? 'Aprove, desative, cadastre ou edite qualquer ponto da rede EcoColeta.'
              : 'Cadastre novos pontos de coleta e atualize os locais sob sua responsabilidade.'
          }
          rightSlot={
            canManage ? (
              <View style={styles.headerActions}>
                <ActionButton
                  label="Novo ponto"
                  onPress={() => router.push('/pontos/novo')}
                  variant="primary"
                  icon={<Plus size={16} color={colors.onPrimary} strokeWidth={2} />}
                />
              </View>
            ) : undefined
          }
        />

        {isParceiro ? (
          <View style={styles.infoBanner}>
            <Info size={18} color={colors.info} strokeWidth={2} />
            <Text style={styles.infoBannerText}>
              Novos pontos cadastrados iniciam como pendentes e passam a aparecer aqui e
              na busca pública após aprovação administrativa.
            </Text>
          </View>
        ) : null}

        {!canManage ? (
          <StateView
            kind="empty"
            title="Área restrita"
            description="Esta seção está disponível apenas para parceiros e administradores."
            actionLabel="Explorar pontos"
            onAction={() => router.push('/')}
          />
        ) : loading && pontos.length === 0 ? (
          <StateView
            kind="loading"
            title="Carregando pontos"
            description="Buscando os pontos de coleta vinculados à sua gestão."
          />
        ) : errorMessage && pontos.length === 0 ? (
          <StateView
            kind="error"
            title="Não foi possível carregar os pontos"
            description={errorMessage}
            actionLabel="Tentar novamente"
            onAction={loadPontos}
          />
        ) : pontos.length === 0 ? (
          <StateView
            kind="empty"
            title={
              isParceiro
                ? 'Nenhum ponto aprovado vinculado à sua conta'
                : 'Nenhum ponto cadastrado'
            }
            description={
              isParceiro
                ? 'Você pode cadastrar um novo ponto de coleta clicando no botão abaixo.'
                : 'Ainda não há pontos cadastrados no sistema.'
            }
            actionLabel="Cadastrar ponto"
            onAction={() => router.push('/pontos/novo')}
          />
        ) : (
          <View style={styles.listSection}>
            <View style={[styles.filterBar, !isMobile && styles.filterBarDesktop]}>
              <View style={styles.searchWrapper}>
                <View style={styles.searchIconSlot}>
                  <Search size={18} color={colors.inkMuted} strokeWidth={2} />
                </View>
                <TextInput
                  value={searchTerm}
                  onChangeText={setSearchTerm}
                  placeholder="Buscar por nome, bairro ou cidade..."
                  placeholderTextColor={colors.inkMuted}
                  accessibilityLabel="Buscar pontos"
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

              {isAdmin ? (
                <View style={styles.segmentedControl} accessibilityRole="tablist">
                  {(
                    [
                      { id: 'todos', label: 'Todos' },
                      { id: 'aprovado', label: 'Aprovados' },
                      { id: 'pendente', label: 'Pendentes' },
                      { id: 'inativo', label: 'Inativos' },
                    ] as const
                  ).map((opt) => {
                    const selected = statusFilter === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        onPress={() => setStatusFilter(opt.id)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                        style={[
                          styles.segmentButton,
                          selected && styles.segmentButtonActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentText,
                            selected && styles.segmentTextActive,
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </View>

            <View style={styles.listHeaderRow}>
              <Text style={styles.countText}>
                {filteredPontos.length}{' '}
                {filteredPontos.length === 1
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
                  styles.refreshIconButton,
                  pressed && !loading && styles.refreshIconButtonPressed,
                  loading && styles.refreshIconButtonDisabled,
                ]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <RefreshCw size={18} color={colors.ink} strokeWidth={2} />
                )}
              </Pressable>
            </View>

            {filteredPontos.length === 0 ? (
              <StateView
                kind="empty"
                title="Nenhum ponto corresponde ao filtro"
                description="Altere a busca ou o filtro de situação para visualizar os pontos."
                actionLabel="Limpar filtros"
                onAction={() => {
                  setSearchTerm('');
                  setStatusFilter('todos');
                }}
              />
            ) : (
              <View style={[styles.grid, !isMobile && styles.gridDesktop]}>
                {filteredPontos.map((ponto) => (
                  <Pressable
                    key={ponto.id}
                    onPress={() => router.push(`/pontos/${ponto.id}`)}
                    accessibilityRole="button"
                    accessibilityLabel={`Gerenciar ${ponto.nome}`}
                    style={({ pressed }) => [
                      styles.card,
                      !isMobile && styles.cardDesktop,
                      pressed && styles.cardPressed,
                    ]}
                  >
                    <View style={styles.cardTop}>
                      <Text style={styles.cardTitle}>{ponto.nome}</Text>
                      <Text
                        style={[
                          styles.statusText,
                          ponto.status === 'pendente' && styles.statusPending,
                          ponto.status === 'inativo' && styles.statusInactive,
                        ]}
                      >
                        {formatStatusLabel(ponto.status)}
                      </Text>
                    </View>

                    <View style={styles.addressRow}>
                      <MapPin size={15} color={colors.primary} strokeWidth={2} />
                      <Text style={styles.addressText}>
                        {[ponto.logradouro, ponto.numero, ponto.bairro, ponto.cidade]
                          .filter(Boolean)
                          .join(', ')}
                      </Text>
                    </View>

                    {Array.isArray(ponto.materiais) && ponto.materiais.length > 0 ? (
                      <View style={styles.addressRow}>
                        <Recycle size={15} color={colors.primary} strokeWidth={2} />
                        <Text style={styles.materialsText}>
                          {ponto.materiais.map((item) => item.nome).join(' · ')}
                        </Text>
                      </View>
                    ) : null}

                    <View style={styles.cardFooter}>
                      <Text style={styles.cardId}>#{ponto.id}</Text>
                      <View style={styles.openHint}>
                        <Text style={styles.openHintText}>Abrir e gerenciar</Text>
                        <ChevronRight size={15} color={colors.primary} strokeWidth={2} />
                      </View>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}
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
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.infoSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  infoBannerText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    color: colors.info,
  },
  listSection: {
    gap: spacing.md,
  },
  filterBar: {
    gap: spacing.md,
  },
  filterBarDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  searchWrapper: {
    flex: 1,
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
  segmentedControl: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
    alignSelf: 'flex-start',
  },
  segmentButton: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentButtonActive: {
    backgroundColor: colors.surface,
  },
  segmentText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '500',
    color: colors.inkSecondary,
  },
  segmentTextActive: {
    color: colors.ink,
    fontWeight: '600',
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  refreshIconButton: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshIconButtonPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  refreshIconButtonDisabled: {
    opacity: 0.6,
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
  gridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  cardDesktop: {
    width: '48.6%',
    minWidth: 320,
  },
  cardPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  cardTitle: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 17,
    fontWeight: '700',
    color: colors.ink,
  },
  statusText: {
    fontFamily: typography.sans,
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  statusPending: {
    color: colors.warning,
  },
  statusInactive: {
    color: colors.error,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  addressText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSecondary,
  },
  materialsText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: colors.primary,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  cardId: {
    fontFamily: typography.mono,
    fontSize: 12,
    color: colors.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  openHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  openHintText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
});
