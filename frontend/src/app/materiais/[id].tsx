import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AlertCircle, CheckCircle2, Save, ShieldOff } from 'lucide-react-native';
import { ActionButton, AppShell, SectionHeader, StateView } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsive } from '../../hooks/useResponsive';
import { ApiError } from '../../services/api';
import { materialService } from '../../services/materialService';
import { colors, radius, spacing, typography } from '../../constants/theme';
import type { Material } from '../../types/material';

export default function MaterialDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAuthenticated, usuario } = useAuth();
  const { isMobile } = useResponsive();
  const router = useRouter();

  const isAdmin = isAuthenticated && usuario?.tipo === 'admin';
  const numericId = Number(id);
  const validId = Number.isInteger(numericId) && numericId > 0;

  const [material, setMaterial] = useState<Material | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<{
    message: string;
    status: number | null;
  } | null>(null);

  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);

  const loadMaterial = useCallback(async () => {
    if (!validId || !isAdmin) {
      return;
    }

    setLoading(true);
    setLoadError(null);

    try {
      const data = await materialService.buscarPorId(numericId);
      setMaterial(data);
      setNome(data.nome);
      setDescricao(data.descricao ?? '');
    } catch (error) {
      if (error instanceof ApiError) {
        setLoadError({ message: error.message, status: error.status });
      } else {
        setLoadError({
          message: 'Não foi possível carregar os dados do material.',
          status: null,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin, numericId, validId]);

  useEffect(() => {
    loadMaterial();
  }, [loadMaterial]);

  const handleSave = async () => {
    const trimmedNome = nome.trim();
    const trimmedDescricao = descricao.trim();

    if (!trimmedNome) {
      setSaveError('Informe o nome do material.');
      return;
    }

    setSaveError(null);
    setSaveSuccess(null);
    setIsSaving(true);

    try {
      const response = await materialService.atualizar(numericId, {
        nome: trimmedNome,
        descricao: trimmedDescricao || null,
      });
      setSaveSuccess(response.mensagem);
      await loadMaterial();
    } catch (error) {
      if (error instanceof ApiError) {
        setSaveError(error.message);
      } else {
        setSaveError('Não foi possível atualizar o material.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeactivate = async () => {
    setSaveError(null);
    setSaveSuccess(null);
    setIsDeactivating(true);

    try {
      const response = await materialService.desativar(numericId);
      setConfirmingDeactivate(false);
      setSaveSuccess(response.mensagem);
      await loadMaterial();
    } catch (error) {
      if (error instanceof ApiError) {
        setSaveError(error.message);
      } else {
        setSaveError('Não foi possível desativar o material.');
      }
    } finally {
      setIsDeactivating(false);
    }
  };

  return (
    <AppShell
      mobileTitle="Editar material"
      backHref={isAdmin ? '/materiais' : '/'}
      backLabel={isAdmin ? 'Voltar para Materiais' : 'Voltar para Explorar'}
    >
      <View style={styles.container}>
        <SectionHeader
          title={material ? material.nome : 'Detalhes do material'}
          subtitle="Atualize o nome, a descrição ou desative esta categoria."
        />

        {!isAdmin ? (
          <StateView
            kind="empty"
            title="Área restrita"
            description="Esta seção está disponível apenas para contas administrativas."
            actionLabel="Explorar pontos"
            onAction={() => router.push('/')}
          />
        ) : !validId ? (
          <StateView
            kind="error"
            title="Material inválido"
            description="O identificador informado não é válido."
            actionLabel="Voltar para Materiais"
            onAction={() => router.push('/materiais')}
          />
        ) : loading && !material ? (
          <StateView
            kind="loading"
            title="Carregando material"
            description="Buscando as informações cadastradas."
          />
        ) : loadError && !material ? (
          <StateView
            kind="error"
            title="Não foi possível carregar o material"
            description={loadError.message}
            actionLabel={
              loadError.status === 404 ? 'Voltar para Materiais' : 'Tentar novamente'
            }
            onAction={
              loadError.status === 404
                ? () => router.push('/materiais')
                : loadMaterial
            }
          />
        ) : material ? (
          <View style={[styles.grid, !isMobile && styles.gridDesktop]}>
            <View style={styles.formCard}>
              <Text style={styles.cardTitle}>Editar material</Text>

              {saveSuccess ? (
                <View style={styles.successBanner} accessibilityRole="summary">
                  <CheckCircle2 size={18} color={colors.primary} strokeWidth={2} />
                  <Text style={styles.successBannerText}>{saveSuccess}</Text>
                </View>
              ) : null}

              {saveError ? (
                <View style={styles.errorBanner} accessibilityRole="alert">
                  <AlertCircle size={18} color={colors.error} strokeWidth={2} />
                  <Text style={styles.errorBannerText}>{saveError}</Text>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Nome</Text>
                <TextInput
                  value={nome}
                  onChangeText={(text) => {
                    setNome(text);
                    if (saveError) setSaveError(null);
                    if (saveSuccess) setSaveSuccess(null);
                  }}
                  placeholder="Nome do material"
                  placeholderTextColor={colors.inkMuted}
                  editable={!isSaving && !isDeactivating}
                  accessibilityLabel="Nome"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Descrição (opcional)</Text>
                <TextInput
                  value={descricao}
                  onChangeText={(text) => {
                    setDescricao(text);
                    if (saveError) setSaveError(null);
                    if (saveSuccess) setSaveSuccess(null);
                  }}
                  placeholder="Descrição dos itens aceitos"
                  placeholderTextColor={colors.inkMuted}
                  multiline
                  numberOfLines={3}
                  editable={!isSaving && !isDeactivating}
                  accessibilityLabel="Descrição"
                  style={[styles.input, styles.textArea]}
                />
              </View>

              <View style={styles.actionsRow}>
                <ActionButton
                  label="Salvar alterações"
                  onPress={handleSave}
                  loading={isSaving}
                  disabled={isDeactivating}
                  fullWidth={isMobile}
                  icon={<Save size={16} color={colors.onPrimary} strokeWidth={2} />}
                />
              </View>
            </View>

            <View style={styles.sideColumn}>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>Resumo do material</Text>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Identificador</Text>
                  <Text style={styles.detailValueMono}>#{material.id}</Text>
                </View>
                <View style={styles.divider} />

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Situação</Text>
                  <Text
                    style={[
                      styles.detailValue,
                      material.ativo !== 1 && styles.detailValueInactive,
                    ]}
                  >
                    {material.ativo === 1 ? 'Ativo' : 'Inativo'}
                  </Text>
                </View>
              </View>

              <View style={styles.deactivateCard}>
                <Text style={styles.summaryTitle}>Desativação</Text>
                {material.ativo !== 1 ? (
                  <Text style={styles.deactivateText}>
                    Este material já está marcado como inativo.
                  </Text>
                ) : confirmingDeactivate ? (
                  <View style={styles.confirmBox}>
                    <Text style={styles.confirmText}>
                      Confirma a desativação de {material.nome}?
                    </Text>
                    <View style={styles.confirmActions}>
                      <Pressable
                        onPress={handleDeactivate}
                        disabled={isDeactivating}
                        accessibilityRole="button"
                        accessibilityLabel="Confirmar desativação"
                        style={({ pressed }) => [
                          styles.dangerButton,
                          pressed && styles.dangerButtonPressed,
                          isDeactivating && styles.disabledButton,
                        ]}
                      >
                        <Text style={styles.dangerButtonText}>
                          {isDeactivating ? 'Desativando...' : 'Confirmar desativação'}
                        </Text>
                      </Pressable>
                      <ActionButton
                        label="Cancelar"
                        onPress={() => setConfirmingDeactivate(false)}
                        variant="secondary"
                        disabled={isDeactivating}
                      />
                    </View>
                  </View>
                ) : (
                  <>
                    <Text style={styles.deactivateText}>
                      Desative o material caso ele não deva mais aparecer como opção
                      ativa.
                    </Text>
                    <ActionButton
                      label="Desativar material"
                      onPress={() => setConfirmingDeactivate(true)}
                      variant="secondary"
                      disabled={isSaving}
                      icon={<ShieldOff size={16} color={colors.error} strokeWidth={2} />}
                    />
                  </>
                )}
              </View>
            </View>
          </View>
        ) : null}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
  },
  grid: {
    gap: spacing.xl,
  },
  gridDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xxl,
  },
  formCard: {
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
  summaryCard: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  deactivateCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  deactivateText: {
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 20,
    color: colors.inkSecondary,
  },
  confirmBox: {
    backgroundColor: colors.errorSoft,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
  confirmText: {
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: colors.error,
  },
  confirmActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  dangerButton: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerButtonPressed: {
    opacity: 0.88,
  },
  dangerButtonText: {
    fontFamily: typography.sans,
    fontSize: 14,
    fontWeight: '600',
    color: colors.onPrimary,
  },
  disabledButton: {
    opacity: 0.55,
  },
  cardTitle: {
    fontFamily: typography.sans,
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  summaryTitle: {
    fontFamily: typography.sans,
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  fieldGroup: {
    gap: spacing.xs,
  },
  fieldLabel: {
    fontFamily: typography.sans,
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  input: {
    minHeight: 46,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontFamily: typography.sans,
    fontSize: 15,
    color: colors.ink,
  },
  textArea: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  actionsRow: {
    paddingTop: spacing.xs,
    flexDirection: 'row',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  successBannerText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.primary,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.errorSoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  errorBannerText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.error,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  detailLabel: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSecondary,
  },
  detailValue: {
    fontFamily: typography.sans,
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
    textAlign: 'right',
  },
  detailValueMono: {
    fontFamily: typography.mono,
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
    fontVariant: ['tabular-nums'],
  },
  detailValueInactive: {
    color: colors.error,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
});
