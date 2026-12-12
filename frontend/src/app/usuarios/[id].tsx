import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AlertCircle, CheckCircle2, Save, ShieldOff } from 'lucide-react-native';
import { ActionButton, AppShell, SectionHeader, StateView } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsive } from '../../hooks/useResponsive';
import { ApiError } from '../../services/api';
import { usuarioService } from '../../services/usuarioService';
import { colors, radius, spacing, typography } from '../../constants/theme';
import type { UsuarioDetail, UsuarioTipo } from '../../types/usuario';

const TIPO_OPTIONS: { value: UsuarioTipo; label: string }[] = [
  { value: 'usuario', label: 'Usuário' },
  { value: 'parceiro', label: 'Parceiro' },
  { value: 'admin', label: 'Administrador' },
];

function formatDatePtBr(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

function formatTipoLabel(tipo: UsuarioTipo): string {
  switch (tipo) {
    case 'admin':
      return 'Administrador';
    case 'parceiro':
      return 'Parceiro';
    case 'usuario':
      return 'Usuário';
    default:
      return tipo;
  }
}

export default function UsuarioDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAuthenticated, usuario: authUsuario } = useAuth();
  const { isMobile } = useResponsive();
  const router = useRouter();

  const isAdmin = isAuthenticated && authUsuario?.tipo === 'admin';
  const numericId = Number(id);
  const validId = Number.isInteger(numericId) && numericId > 0;

  const [usuario, setUsuario] = useState<UsuarioDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<{
    message: string;
    status: number | null;
  } | null>(null);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [tipo, setTipo] = useState<UsuarioTipo>('usuario');

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);

  const loadUsuario = useCallback(async () => {
    if (!validId || !isAdmin) {
      return;
    }

    setLoading(true);
    setLoadError(null);

    try {
      const data = await usuarioService.buscarPorId(numericId);
      setUsuario(data);
      setNome(data.nome);
      setEmail(data.email);
      setTelefone(data.telefone ?? '');
      setTipo(data.tipo);
    } catch (error) {
      if (error instanceof ApiError) {
        let message = error.message;
        if (error.message.startsWith('Erro na requisição')) {
          if (error.status === 401) {
            message = 'Sessão inválida ou expirada. Faça login novamente.';
          } else if (error.status === 403) {
            message = 'Acesso permitido somente para administradores.';
          } else if (error.status === 404) {
            message = 'Usuário não encontrado.';
          }
        }
        setLoadError({ message, status: error.status });
      } else {
        setLoadError({
          message: 'Não foi possível carregar os dados do usuário.',
          status: null,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin, numericId, validId]);

  useEffect(() => {
    loadUsuario();
  }, [loadUsuario]);

  const handleSave = async () => {
    const trimmedNome = nome.trim();
    const trimmedEmail = email.trim();
    const trimmedTelefone = telefone.trim();

    if (!trimmedNome || !trimmedEmail) {
      setSaveError('Preencha nome e e-mail para atualizar.');
      return;
    }

    setSaveError(null);
    setSaveSuccess(null);
    setIsSaving(true);

    try {
      const response = await usuarioService.atualizar(numericId, {
        nome: trimmedNome,
        email: trimmedEmail,
        telefone: trimmedTelefone || null,
        tipo,
      });

      setSaveSuccess(response.mensagem);
      await loadUsuario();
    } catch (error) {
      if (error instanceof ApiError) {
        let message = error.message;
        if (error.message.startsWith('Erro na requisição')) {
          if (error.status === 401) {
            message = 'Sessão inválida ou expirada. Faça login novamente.';
          } else if (error.status === 403) {
            message = 'Acesso permitido somente para administradores.';
          } else if (error.status === 404) {
            message = 'Usuário não encontrado.';
          }
        }
        setSaveError(message);
      } else {
        setSaveError('Não foi possível atualizar os dados do usuário.');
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
      const response = await usuarioService.desativar(numericId);
      setConfirmingDeactivate(false);
      setSaveSuccess(response.mensagem);
      await loadUsuario();
    } catch (error) {
      if (error instanceof ApiError) {
        setSaveError(error.message);
      } else {
        setSaveError('Não foi possível desativar o usuário.');
      }
    } finally {
      setIsDeactivating(false);
    }
  };

  const isOwnAccount = usuario !== null && authUsuario?.id === usuario.id;

  return (
    <AppShell
      mobileTitle="Editar usuário"
      backHref={isAdmin ? '/usuarios' : '/'}
      backLabel={isAdmin ? 'Voltar para Usuários' : 'Voltar para Explorar'}
    >
      <View style={styles.container}>
        <SectionHeader
          title={usuario ? usuario.nome : 'Detalhes do usuário'}
          subtitle="Consulte as informações cadastrais, ajuste o perfil de acesso ou desative a conta quando necessário."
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
            title="Usuário inválido"
            description="O identificador informado não é válido."
            actionLabel="Voltar para Usuários"
            onAction={() => router.push('/usuarios')}
          />
        ) : loading && !usuario ? (
          <StateView
            kind="loading"
            title="Carregando usuário"
            description="Buscando os dados cadastrados."
          />
        ) : loadError && !usuario ? (
          <StateView
            kind="error"
            title="Não foi possível carregar o usuário"
            description={loadError.message}
            actionLabel={
              loadError.status === 401
                ? 'Entrar novamente'
                : loadError.status === 404
                  ? 'Voltar para Usuários'
                  : 'Tentar novamente'
            }
            onAction={
              loadError.status === 401
                ? () => router.push('/conta')
                : loadError.status === 404
                  ? () => router.push('/usuarios')
                  : loadUsuario
            }
          />
        ) : usuario ? (
          <View style={[styles.grid, !isMobile && styles.gridDesktop]}>
            <View style={styles.formCard}>
              <Text style={styles.cardTitle}>Editar dados</Text>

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
                  placeholder="Nome do usuário"
                  placeholderTextColor={colors.inkMuted}
                  autoCapitalize="words"
                  editable={!isSaving && !isDeactivating}
                  accessibilityLabel="Nome"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>E-mail</Text>
                <TextInput
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (saveError) setSaveError(null);
                    if (saveSuccess) setSaveSuccess(null);
                  }}
                  placeholder="email@exemplo.com"
                  placeholderTextColor={colors.inkMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isSaving && !isDeactivating}
                  accessibilityLabel="E-mail"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Telefone (opcional)</Text>
                <TextInput
                  value={telefone}
                  onChangeText={(text) => {
                    setTelefone(text);
                    if (saveError) setSaveError(null);
                    if (saveSuccess) setSaveSuccess(null);
                  }}
                  placeholder="71999999999"
                  placeholderTextColor={colors.inkMuted}
                  keyboardType="phone-pad"
                  editable={!isSaving && !isDeactivating}
                  accessibilityLabel="Telefone"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Perfil de acesso</Text>
                <View style={styles.segmentedControl} accessibilityRole="tablist">
                  {TIPO_OPTIONS.map((option) => {
                    const selected = tipo === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => {
                          setTipo(option.value);
                          if (saveError) setSaveError(null);
                          if (saveSuccess) setSaveSuccess(null);
                        }}
                        disabled={isSaving || isDeactivating}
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
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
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
                <Text style={styles.summaryTitle}>Resumo do cadastro</Text>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Identificador</Text>
                  <Text style={styles.detailValueMono}>#{usuario.id}</Text>
                </View>
                <View style={styles.divider} />

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Situação</Text>
                  <Text
                    style={[
                      styles.detailValue,
                      usuario.ativo !== 1 && styles.detailValueInactive,
                    ]}
                  >
                    {usuario.ativo === 1 ? 'Ativo' : 'Inativo'}
                  </Text>
                </View>
                <View style={styles.divider} />

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Perfil atual</Text>
                  <Text style={styles.detailValue}>{formatTipoLabel(usuario.tipo)}</Text>
                </View>
                <View style={styles.divider} />

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Cadastrado em</Text>
                  <Text style={styles.detailValue}>
                    {formatDatePtBr(usuario.criado_em)}
                  </Text>
                </View>
              </View>

              <View style={styles.deactivateCard}>
                <Text style={styles.summaryTitle}>Situação da conta</Text>
                {usuario.ativo !== 1 ? (
                  <Text style={styles.deactivateText}>
                    Este usuário já está desativado e não consegue acessar o aplicativo.
                  </Text>
                ) : isOwnAccount ? (
                  <Text style={styles.deactivateText}>
                    Você está conectado com esta conta. Para evitar bloqueio acidental do
                    seu acesso administrativo, a desativação está oculta aqui.
                  </Text>
                ) : confirmingDeactivate ? (
                  <View style={styles.confirmBox}>
                    <Text style={styles.confirmText}>
                      Confirma a desativação de {usuario.nome}? A conta perderá acesso ao
                      login imediatamente.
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
                      Caso este usuário não deva mais acessar o EcoColeta, você pode
                      desativar o cadastro.
                    </Text>
                    <ActionButton
                      label="Desativar usuário"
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
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentButtonActive: {
    backgroundColor: colors.surface,
  },
  segmentText: {
    fontFamily: typography.sans,
    fontSize: 14,
    fontWeight: '500',
    color: colors.inkSecondary,
  },
  segmentTextActive: {
    color: colors.ink,
    fontWeight: '600',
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
    fontVariant: ['tabular-nums'],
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
