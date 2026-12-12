import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import {
  ActionButton,
  AppShell,
  PontoForm,
  SectionHeader,
  StateView,
} from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { pontoService } from '../../services/pontoService';
import { colors, radius, spacing, typography } from '../../constants/theme';
import type { SavePontoRequest } from '../../types/ponto';

export default function NovoPontoScreen() {
  const { isAuthenticated, usuario } = useAuth();
  const router = useRouter();

  const isAdmin = isAuthenticated && usuario?.tipo === 'admin';
  const isParceiro = isAuthenticated && usuario?.tipo === 'parceiro';
  const canCreate = isAdmin || isParceiro;

  const [createdResult, setCreatedResult] = useState<{
    id: number;
    mensagem: string;
  } | null>(null);

  const handleCreate = async (payload: SavePontoRequest) => {
    const response = await pontoService.criar(payload);
    setCreatedResult({ id: response.id, mensagem: response.mensagem });
  };

  return (
    <AppShell
      mobileTitle="Novo ponto"
      backHref={canCreate ? '/pontos/gerenciar' : '/'}
      backLabel={canCreate ? 'Voltar para Pontos' : 'Voltar para Explorar'}
    >
      <View style={styles.container}>
        <SectionHeader
          title="Cadastrar ponto de coleta"
          subtitle="Preencha os dados do local, confirme a posição no mapa e envie para cadastro."
        />

        {!canCreate ? (
          <StateView
            kind="empty"
            title="Área restrita"
            description="Apenas contas de parceiro ou administrador podem cadastrar pontos de coleta."
            actionLabel="Explorar pontos"
            onAction={() => router.push('/')}
          />
        ) : createdResult ? (
          <View style={styles.successCard}>
            <View style={styles.successHeader}>
              <CheckCircle2 size={22} color={colors.primary} strokeWidth={2} />
              <Text style={styles.successTitle}>{createdResult.mensagem}</Text>
            </View>
            <Text style={styles.successDescription}>
              {isAdmin
                ? 'O ponto foi salvo como pendente. Você pode acessá-lo agora para aprovar ou ajustar detalhes.'
                : 'O ponto foi enviado e ficará visível para a comunidade após aprovação da administração.'}
            </Text>
            <View style={styles.successActions}>
              <ActionButton
                label="Ver detalhes do ponto"
                onPress={() => router.replace(`/pontos/${createdResult.id}`)}
                variant="primary"
              />
              <ActionButton
                label="Cadastrar outro ponto"
                onPress={() => setCreatedResult(null)}
                variant="secondary"
              />
            </View>
          </View>
        ) : (
          <PontoForm
            submitLabel="Cadastrar ponto"
            onCancel={() => router.push('/pontos/gerenciar')}
            onSubmitPayload={handleCreate}
          />
        )}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
  },
  successCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    gap: spacing.lg,
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  successTitle: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  successDescription: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 21,
    color: colors.inkSecondary,
  },
  successActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});
