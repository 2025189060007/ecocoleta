import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react-native';
import { ActionButton, AppShell, SectionHeader, StateView } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsive } from '../../hooks/useResponsive';
import { ApiError } from '../../services/api';
import { materialService } from '../../services/materialService';
import { colors, radius, spacing, typography } from '../../constants/theme';
import type { Material } from '../../types/material';

export default function MateriaisGestaoScreen() {
  const { isAuthenticated, usuario } = useAuth();
  const { isMobile } = useResponsive();
  const router = useRouter();

  const isAdmin = isAuthenticated && usuario?.tipo === 'admin';

  const [materiais, setMateriais] = useState<Material[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadMateriais = useCallback(async () => {
    if (!isAdmin) {
      setMateriais([]);
      setErrorMessage(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const list = await materialService.listar();
      setMateriais(Array.isArray(list) ? list : []);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Não foi possível carregar os materiais recicláveis.');
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useFocusEffect(
    useCallback(() => {
      loadMateriais();
    }, [loadMateriais])
  );

  const handleCreate = async () => {
    const trimmedNome = nome.trim();
    const trimmedDescricao = descricao.trim();

    if (!trimmedNome) {
      setFormError('Informe o nome do material.');
      return;
    }

    setFormError(null);
    setSuccessMessage(null);
    setIsCreating(true);

    try {
      const response = await materialService.criar({
        nome: trimmedNome,
        descricao: trimmedDescricao || null,
      });
      setNome('');
      setDescricao('');
      setShowCreateForm(false);
      setSuccessMessage(response.mensagem);
      await loadMateriais();
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
      } else {
        setFormError('Não foi possível cadastrar o material.');
      }
    } finally {
      setIsCreating(false);
    }
  };

  const filteredMateriais = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) {
      return materiais;
    }

    return materiais.filter((item) => {
      const fields = [item.nome, item.descricao];
      return fields.some(
        (field) => typeof field === 'string' && field.toLowerCase().includes(query)
      );
    });
  }, [materiais, searchTerm]);

  return (
    <AppShell
      mobileTitle="Materiais"
      backHref={isAdmin ? '/gestao' : '/'}
      backLabel={isAdmin ? 'Voltar para Gestão' : 'Voltar para Explorar'}
    >
      <View style={styles.container}>
        <SectionHeader
          title="Materiais recicláveis"
          subtitle="Cadastre, consulte, atualize ou desative as categorias de materiais aceitas no EcoColeta."
          rightSlot={
            isAdmin ? (
              <View style={styles.headerActions}>
                <ActionButton
                  label="Atualizar"
                  onPress={loadMateriais}
                  variant="secondary"
                  loading={loading}
                  icon={<RefreshCw size={16} color={colors.ink} strokeWidth={2} />}
                />
                <ActionButton
                  label={showCreateForm ? 'Fechar formulário' : 'Novo material'}
                  onPress={() => {
                    setShowCreateForm((prev) => !prev);
                    setFormError(null);
                    setSuccessMessage(null);
                  }}
                  variant={showCreateForm ? 'secondary' : 'primary'}
                  icon={
                    showCreateForm ? undefined : (
                      <Plus size={16} color={colors.onPrimary} strokeWidth={2} />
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
            <Text style={styles.formTitle}>Cadastrar novo material</Text>

            {formError ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <AlertCircle size={18} color={colors.error} strokeWidth={2} />
                <Text style={styles.errorBannerText}>{formError}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nome do material</Text>
              <TextInput
                value={nome}
                onChangeText={(text) => {
                  setNome(text);
                  if (formError) setFormError(null);
                }}
                placeholder="Ex.: Papelão"
                placeholderTextColor={colors.inkMuted}
                editable={!isCreating}
                accessibilityLabel="Nome do material"
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Descrição (opcional)</Text>
              <TextInput
                value={descricao}
                onChangeText={(text) => {
                  setDescricao(text);
                  if (formError) setFormError(null);
                }}
                placeholder="Ex.: Caixas limpas, desmontadas e secas."
                placeholderTextColor={colors.inkMuted}
                multiline
                numberOfLines={3}
                editable={!isCreating}
                accessibilityLabel="Descrição"
                style={[styles.input, styles.textArea]}
              />
            </View>

            <View style={styles.formActions}>
              <ActionButton
                label="Cadastrar material"
                onPress={handleCreate}
                loading={isCreating}
                icon={<Plus size={16} color={colors.onPrimary} strokeWidth={2} />}
              />
              <ActionButton
                label="Cancelar"
                onPress={() => {
                  setShowCreateForm(false);
                  setFormError(null);
                }}
                variant="secondary"
                disabled={isCreating}
              />
            </View>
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
        ) : loading && materiais.length === 0 ? (
          <StateView
            kind="loading"
            title="Carregando materiais"
            description="Buscando os materiais cadastrados no EcoColeta."
          />
        ) : errorMessage && materiais.length === 0 ? (
          <StateView
            kind="error"
            title="Não foi possível carregar os materiais"
            description={errorMessage}
            actionLabel="Tentar novamente"
            onAction={loadMateriais}
          />
        ) : materiais.length === 0 ? (
          <StateView
            kind="empty"
            title="Nenhum material cadastrado"
            description="Cadastre o primeiro tipo de material reciclável usando o botão acima."
            actionLabel="Novo material"
            onAction={() => setShowCreateForm(true)}
          />
        ) : (
          <View style={styles.listSection}>
            <View style={styles.searchWrapper}>
              <View style={styles.searchIconSlot}>
                <Search size={18} color={colors.inkMuted} strokeWidth={2} />
              </View>
              <TextInput
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder="Buscar material por nome ou descrição..."
                placeholderTextColor={colors.inkMuted}
                accessibilityLabel="Buscar materiais"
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

            <Text style={styles.countText}>
              {filteredMateriais.length}{' '}
              {filteredMateriais.length === 1
                ? 'material encontrado'
                : 'materiais encontrados'}
            </Text>

            {filteredMateriais.length === 0 ? (
              <StateView
                kind="empty"
                title="Nenhum material encontrado"
                description="Tente outro termo ou limpe a busca para ver todos os materiais."
                actionLabel="Limpar busca"
                onAction={() => setSearchTerm('')}
              />
            ) : (
              <View style={[styles.grid, !isMobile && styles.gridDesktop]}>
                {filteredMateriais.map((item) => {
                  const isActive = item.ativo === 1;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => router.push(`/materiais/${item.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={`Gerenciar material ${item.nome}`}
                      style={({ pressed }) => [
                        styles.card,
                        !isMobile && styles.cardDesktop,
                        pressed && styles.cardPressed,
                      ]}
                    >
                      <View style={styles.cardTop}>
                        <Text style={styles.cardTitle}>{item.nome}</Text>
                        <Text
                          style={[
                            styles.statusText,
                            !isActive && styles.statusInactive,
                          ]}
                        >
                          {isActive ? 'Ativo' : 'Inativo'}
                        </Text>
                      </View>

                      <Text numberOfLines={2} style={styles.cardDescription}>
                        {item.descricao || 'Sem descrição cadastrada.'}
                      </Text>

                      <View style={styles.cardFooter}>
                        <Text style={styles.cardId}>#{item.id}</Text>
                        <View style={styles.openHint}>
                          <Text style={styles.openHintText}>Editar</Text>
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
  formCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    gap: spacing.lg,
  },
  formTitle: {
    fontFamily: typography.sans,
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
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
    minHeight: 92,
    textAlignVertical: 'top',
  },
  formActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  listSection: {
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
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  cardDesktop: {
    width: '48.6%',
    minWidth: 300,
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
  statusInactive: {
    color: colors.error,
  },
  cardDescription: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSecondary,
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
