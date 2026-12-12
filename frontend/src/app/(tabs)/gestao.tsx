import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { MapPin, Recycle, Users } from 'lucide-react-native';
import { ActionButton, AppShell, SectionHeader, StateView } from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsive } from '../../hooks/useResponsive';
import { colors, radius, spacing, typography } from '../../constants/theme';

type ManagementFilter = 'todos' | 'pontos' | 'materiais' | 'usuarios';

interface ManagementArea {
  id: Exclude<ManagementFilter, 'todos'>;
  title: string;
  description: string;
  capabilities: string[];
  actionLabel: string;
  targetRoute: Href;
  secondaryActionLabel?: string;
  secondaryRoute?: Href;
  adminOnly?: boolean;
}

const ADMIN_AND_PARTNER_AREAS: ManagementArea[] = [
  {
    id: 'pontos',
    title: 'Pontos de coleta',
    description:
      'Cadastre novos locais de entrega voluntária, ajuste a posição no mapa e mantenha dados de atendimento atualizados.',
    capabilities: [
      'Cadastro com busca automática de coordenadas e pino no mapa',
      'Edição de endereço, horários e contatos',
      'Acompanhamento e gestão de status pela administração',
    ],
    actionLabel: 'Gerenciar pontos',
    targetRoute: '/pontos/gerenciar',
    secondaryActionLabel: 'Cadastrar ponto',
    secondaryRoute: '/pontos/novo',
  },
  {
    id: 'materiais',
    title: 'Materiais recicláveis',
    description:
      'Organize os tipos de materiais aceitos pela rede EcoColeta para consulta e gestão.',
    capabilities: [
      'Listagem e busca de categorias cadastradas',
      'Cadastro e atualização de materiais',
      'Desativação controlada com confirmação',
    ],
    actionLabel: 'Gerenciar materiais',
    targetRoute: '/materiais',
    adminOnly: true,
  },
  {
    id: 'usuarios',
    title: 'Usuários',
    description:
      'Administre os cadastros de cidadãos, parceiros e administradores do EcoColeta.',
    capabilities: [
      'Busca, filtro por situação e cadastro de usuários',
      'Atualização de dados e perfil de acesso (usuário, parceiro, admin)',
      'Desativação de contas com confirmação',
    ],
    actionLabel: 'Gerenciar usuários',
    targetRoute: '/usuarios',
    adminOnly: true,
  },
];

const FILTER_OPTIONS: { id: ManagementFilter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'pontos', label: 'Pontos' },
  { id: 'materiais', label: 'Materiais' },
  { id: 'usuarios', label: 'Usuários' },
];

function renderAreaIcon(id: ManagementArea['id']) {
  switch (id) {
    case 'pontos':
      return <MapPin size={20} color={colors.primary} strokeWidth={2} />;
    case 'materiais':
      return <Recycle size={20} color={colors.primary} strokeWidth={2} />;
    case 'usuarios':
      return <Users size={20} color={colors.primary} strokeWidth={2} />;
  }
}

export default function GestaoScreen() {
  const [filter, setFilter] = useState<ManagementFilter>('todos');
  const { isMobile } = useResponsive();
  const { isAuthenticated, usuario } = useAuth();
  const router = useRouter();

  const isAdmin = isAuthenticated && usuario?.tipo === 'admin';
  const isParceiro = isAuthenticated && usuario?.tipo === 'parceiro';
  const canAccessGestao = isAdmin || isParceiro;

  const availableAreas = ADMIN_AND_PARTNER_AREAS.filter(
    (area) => !area.adminOnly || isAdmin
  );

  const visibleAreas =
    !isAdmin || filter === 'todos'
      ? availableAreas
      : availableAreas.filter((area) => area.id === filter);

  return (
    <AppShell mobileTitle="Gestão">
      {!canAccessGestao ? (
        <StateView
          kind="empty"
          title="Área restrita"
          description="Esta seção está disponível apenas para parceiros e administradores."
          actionLabel="Explorar pontos"
          onAction={() => router.push('/')}
        />
      ) : (
        <View style={styles.sectionBlock}>
          <SectionHeader
            title={isAdmin ? 'Gestão do EcoColeta' : 'Área do Parceiro'}
            subtitle={
              isAdmin
                ? 'Área dedicada à organização de pontos de coleta, materiais e contas cadastradas.'
                : 'Cadastre novos pontos de coleta e mantenha as informações dos seus locais atualizadas.'
            }
            rightSlot={
              isAdmin ? (
                <View style={styles.segmentedControl} accessibilityRole="tablist">
                  {FILTER_OPTIONS.map((opt) => {
                    const selected = filter === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        onPress={() => setFilter(opt.id)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                        style={[
                          styles.segmentButton,
                          selected && styles.segmentButtonActive,
                        ]}
                      >
                        <Text
                          numberOfLines={1}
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
              ) : undefined
            }
          />

          <View style={[styles.grid, !isMobile && styles.gridDesktop]}>
            {visibleAreas.map((area) => (
              <View
                key={area.id}
                style={[styles.card, !isMobile && styles.cardDesktop]}
              >
                <View style={styles.cardBody}>
                  <View style={styles.iconBox}>{renderAreaIcon(area.id)}</View>
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardTitle}>
                      {!isAdmin && area.id === 'pontos'
                        ? 'Meus pontos de coleta'
                        : area.title}
                    </Text>
                    <Text style={styles.cardDescription}>{area.description}</Text>
                  </View>

                  <View style={styles.capabilityList}>
                    {area.capabilities.map((item) => (
                      <Text key={item} style={styles.capabilityItem}>
                        · {item}
                      </Text>
                    ))}
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <ActionButton
                    label={
                      !isAdmin && area.id === 'pontos'
                        ? 'Ver meus pontos'
                        : area.actionLabel
                    }
                    onPress={() => router.push(area.targetRoute)}
                    variant="secondary"
                    fullWidth
                  />
                  {area.secondaryActionLabel && area.secondaryRoute ? (
                    <ActionButton
                      label={area.secondaryActionLabel}
                      onPress={() => router.push(area.secondaryRoute!)}
                      variant="primary"
                      fullWidth
                    />
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  sectionBlock: {
    gap: spacing.xl,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  segmentButton: {
    minHeight: 36,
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
  grid: {
    gap: spacing.lg,
  },
  gridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'stretch',
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.xl,
    justifyContent: 'space-between',
  },
  cardDesktop: {
    flex: 1,
    minWidth: 300,
  },
  cardBody: {
    gap: spacing.md,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeader: {
    gap: spacing.xs,
  },
  cardTitle: {
    fontFamily: typography.sans,
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  cardDescription: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 21,
    color: colors.inkSecondary,
  },
  capabilityList: {
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  capabilityItem: {
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    color: colors.inkSecondary,
  },
  cardFooter: {
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
});
