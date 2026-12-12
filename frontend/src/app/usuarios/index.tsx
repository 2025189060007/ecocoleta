import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  Search,
  UserPlus,
  X,
} from 'lucide-react-native';
import {
  ActionButton,
  AppShell,
  SectionHeader,
  StateView,
  UsuarioCreateForm,
} from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsive } from '../../hooks/useResponsive';
import { ApiError } from '../../services/api';
import { usuarioService } from '../../services/usuarioService';
import { colors, radius, spacing, typography } from '../../constants/theme';
import type { UsuarioListItem, UsuarioTipo } from '../../types/usuario';

type StatusFilter = 'todos' | 'ativos' | 'inativos';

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

export default function UsuariosScreen() {
  const { isAuthenticated, usuario: authUsuario } = useAuth();
  const { isMobile } = useResponsive();
  const router = useRouter();

  const isAdmin = isAuthenticated && authUsuario?.tipo === 'admin';

  const [usuarios, setUsuarios] = useState<UsuarioListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorInfo, setErrorInfo] = useState<{
    message: string;
    status: number | null;
  } | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');

  const loadUsuarios = useCallback(async () => {
    if (!isAdmin) {
      setUsuarios([]);
      setErrorInfo(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorInfo(null);

    try {
      const list = await usuarioService.listar();
      setUsuarios(Array.isArray(list) ? list : []);
    } catch (error) {
      if (error instanceof ApiError) {
        let message = error.message;
        if (error.message.startsWith('Erro na requisição')) {
          if (error.status === 401) {
            message = 'Sessão inválida ou expirada. Faça login novamente.';
          } else if (error.status === 403) {
            message = 'Acesso permitido somente para administradores.';
          }
        }
        setErrorInfo({ message, status: error.status });
      } else {
        setErrorInfo({
          message: 'Não foi possível carregar os usuários.',
          status: null,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useFocusEffect(
    useCallback(() => {
      loadUsuarios();
    }, [loadUsuarios])
  );

  const filteredUsuarios = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return usuarios.filter((item) => {
      if (statusFilter === 'ativos' && item.ativo !== 1) return false;
      if (statusFilter === 'inativos' && item.ativo === 1) return false;

      if (!query) return true;

      const fields = [
        item.nome,
        item.email,
        item.telefone,
        formatTipoLabel(item.tipo),
        item.tipo,
      ];
      return fields.some(
        (field) => typeof field === 'string' && field.toLowerCase().includes(query)
      );
    });
  }, [usuarios, searchTerm, statusFilter]);

  return (
    <AppShell
      mobileTitle="Usuários"
      backHref={isAdmin ? '/gestao' : '/'}
      backLabel={isAdmin ? 'Voltar para Gestão' : 'Voltar para Explorar'}
    >
      <View style={styles.container}>
        <SectionHeader
          title="Usuários"
          subtitle="Consulte, cadastre, atualize perfis e gerencie a situação das contas do EcoColeta."
          rightSlot={
            isAdmin ? (
              <View style={styles.headerActions}>
                <ActionButton
                  label="Atualizar"
                  onPress={loadUsuarios}
                  variant="secondary"
                  loading={loading}
                  icon={<RefreshCw size={16} color={colors.ink} strokeWidth={2} />}
                />
                <ActionButton
                  label={showCreateForm ? 'Fechar formulário' : 'Novo usuário'}
                  onPress={() => {
                    setShowCreateForm((prev) => !prev);
                    setSuccessMessage(null);
                  }}
                  variant={showCreateForm ? 'secondary' : 'primary'}
                  icon={
                    showCreateForm ? undefined : (
                      <UserPlus size={16} color={colors.onPrimary} strokeWidth={2} />
                    )
                  }
                />
              </View>
            ) : undefined
          }
        />

        {isAdmin && successMessage ? (
          <View style={styles.successBanner} accessibilityRole="summary">
            <CheckCircle2 size={18} color={colors.primary} strokeWidth={2} />
            <Text style={styles.successBannerText}>{successMessage}</Text>
          </View>
        ) : null}

        {isAdmin && showCreateForm ? (
          <View style={styles.formCard}>
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>Cadastrar novo usuário</Text>
              <Text style={styles.formSubtitle}>
                Preencha os dados para incluir um usuário no sistema.
              </Text>
            </View>

            <UsuarioCreateForm
              submitLabel="Cadastrar usuário"
              onCancel={() => setShowCreateForm(false)}
              onSuccess={(response) => {
                setSuccessMessage(response.mensagem);
                setShowCreateForm(false);
                loadUsuarios();
              }}
            />
          </View>
        ) : null}

        {!isAdmin ? (
          <StateView
            kind="empty"
            title="Área restrita"
            description="Esta seção está disponível apenas para contas administrativas."
            actionLabel="Explorar pontos"
            onAction={() => router.push('/')}
          />
        ) : loading && usuarios.length === 0 ? (
          <StateView
            kind="loading"
            title="Carregando usuários"
            description="Buscando os cadastros registrados no EcoColeta."
          />
        ) : errorInfo ? (
          <StateView
            kind="error"
            title="Não foi possível listar os usuários"
            description={errorInfo.message}
            actionLabel={
              errorInfo.status === 401 ? 'Entrar novamente' : 'Tentar novamente'
            }
            onAction={
              errorInfo.status === 401
                ? () => router.push('/conta')
                : loadUsuarios
            }
          />
        ) : usuarios.length === 0 ? (
          <StateView
            kind="empty"
            title="Nenhum usuário cadastrado"
            description="Ainda não existem usuários registrados. Use o botão acima para criar o primeiro cadastro."
            actionLabel="Novo usuário"
            onAction={() => setShowCreateForm(true)}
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
                  placeholder="Buscar por nome, e-mail ou perfil..."
                  placeholderTextColor={colors.inkMuted}
                  accessibilityLabel="Buscar usuários"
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

              <View style={styles.segmentedControl} accessibilityRole="tablist">
                {(
                  [
                    { id: 'todos', label: 'Todos' },
                    { id: 'ativos', label: 'Ativos' },
                    { id: 'inativos', label: 'Inativos' },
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
            </View>

            <Text style={styles.countText}>
              {filteredUsuarios.length}{' '}
              {filteredUsuarios.length === 1
                ? 'usuário encontrado'
                : 'usuários encontrados'}
            </Text>

            {filteredUsuarios.length === 0 ? (
              <StateView
                kind="empty"
                title="Nenhum usuário corresponde ao filtro"
                description="Altere o termo de busca ou o filtro de situação para visualizar os cadastros."
                actionLabel="Limpar filtros"
                onAction={() => {
                  setSearchTerm('');
                  setStatusFilter('todos');
                }}
              />
            ) : (
              <View style={[styles.grid, !isMobile && styles.gridDesktop]}>
                {filteredUsuarios.map((item) => {
                  const isActive = item.ativo === 1;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => router.push(`/usuarios/${item.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={`Abrir detalhes e edição de ${item.nome}`}
                      style={({ pressed }) => [
                        styles.userCard,
                        !isMobile && styles.userCardDesktop,
                        pressed && styles.userCardPressed,
                      ]}
                    >
                      <View style={styles.userCardTop}>
                        <Text style={styles.userName}>{item.nome}</Text>
                        <Text style={styles.userId}>#{item.id}</Text>
                      </View>

                      <Text style={styles.userContact}>
                        {[item.email, item.telefone].filter(Boolean).join(' · ')}
                      </Text>

                      <View style={styles.userDivider} />

                      <View style={styles.userMetaRow}>
                        <Text style={styles.userMetaText}>
                          Perfil: {formatTipoLabel(item.tipo)}
                        </Text>
                        <Text
                          style={[
                            styles.userStatusText,
                            !isActive && styles.userStatusInactive,
                          ]}
                        >
                          {isActive ? 'Ativo' : 'Inativo'}
                        </Text>
                      </View>

                      <View style={styles.userBottomRow}>
                        <Text style={styles.userCreatedAt}>
                          Cadastrado em {formatDatePtBr(item.criado_em)}
                        </Text>
                        <View style={styles.userOpenHint}>
                          <Text style={styles.userOpenHintText}>Gerenciar</Text>
                          <ChevronRight size={15} color={colors.primary} strokeWidth={2} />
                        </View>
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
  container: {
    gap: spacing.xl,
  },
  headerActions: {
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
  formCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    gap: spacing.lg,
  },
  formHeader: {
    gap: spacing.xs,
  },
  formTitle: {
    fontFamily: typography.sans,
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  formSubtitle: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.inkSecondary,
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
  },
  userCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  userCardDesktop: {
    width: '48.8%',
    minWidth: 320,
  },
  userCardPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  userCardTop: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  userName: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 17,
    fontWeight: '700',
    color: colors.ink,
  },
  userId: {
    fontFamily: typography.mono,
    fontSize: 13,
    color: colors.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  userContact: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSecondary,
  },
  userDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  userMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  userMetaText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  userStatusText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  userStatusInactive: {
    color: colors.error,
  },
  userBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  userCreatedAt: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  userOpenHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  userOpenHintText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
});
