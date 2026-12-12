import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppShell, PontoForm, SectionHeader, StateView } from '../../../components';
import { useAuth } from '../../../contexts/AuthContext';
import { ApiError } from '../../../services/api';
import { pontoService } from '../../../services/pontoService';
import { spacing } from '../../../constants/theme';
import type { PontoColeta, SavePontoRequest } from '../../../types/ponto';

export default function EditarPontoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAuthenticated, usuario } = useAuth();
  const router = useRouter();

  const numericId = Number(id);
  const validId = Number.isInteger(numericId) && numericId > 0;

  const isAdmin = isAuthenticated && usuario?.tipo === 'admin';
  const isParceiro = isAuthenticated && usuario?.tipo === 'parceiro';
  const canAccess = isAdmin || isParceiro;

  const [ponto, setPonto] = useState<PontoColeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<{
    message: string;
    status: number | null;
  } | null>(null);

  const loadPonto = useCallback(async () => {
    if (!validId || !canAccess) {
      return;
    }

    setLoading(true);
    setLoadError(null);

    try {
      const data = await pontoService.buscarPorId(numericId);
      setPonto(data);
    } catch (error) {
      if (error instanceof ApiError) {
        setLoadError({ message: error.message, status: error.status });
      } else {
        setLoadError({
          message: 'Não foi possível carregar os dados do ponto.',
          status: null,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [canAccess, numericId, validId]);

  useEffect(() => {
    loadPonto();
  }, [loadPonto]);

  const hasEditPermission =
    ponto !== null &&
    (isAdmin || (isParceiro && usuario?.id === ponto.responsavel_id));

  const handleUpdate = async (payload: SavePontoRequest) => {
    await pontoService.atualizar(numericId, payload);
    router.replace(`/pontos/${numericId}`);
  };

  return (
    <AppShell
      mobileTitle="Editar ponto"
      backHref={validId ? `/pontos/${numericId}` : '/'}
      backLabel="Voltar para o ponto"
    >
      <View style={styles.container}>
        <SectionHeader
          title={ponto ? `Editar: ${ponto.nome}` : 'Editar ponto de coleta'}
          subtitle="Atualize endereço, horários, contatos e a posição no mapa."
        />

        {!canAccess ? (
          <StateView
            kind="empty"
            title="Área restrita"
            description="Apenas parceiros responsáveis ou administradores podem editar pontos de coleta."
            actionLabel="Explorar pontos"
            onAction={() => router.push('/')}
          />
        ) : !validId ? (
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
            title="Carregando ponto"
            description="Buscando as informações atuais do local."
          />
        ) : loadError && !ponto ? (
          <StateView
            kind="error"
            title="Não foi possível carregar o ponto"
            description={loadError.message}
            actionLabel="Tentar novamente"
            onAction={loadPonto}
          />
        ) : ponto && !hasEditPermission ? (
          <StateView
            kind="empty"
            title="Sem permissão para editar"
            description="Você só pode editar pontos de coleta cadastrados sob sua responsabilidade."
            actionLabel="Voltar para o ponto"
            onAction={() => router.replace(`/pontos/${numericId}`)}
          />
        ) : ponto ? (
          <PontoForm
            initialPonto={ponto}
            submitLabel="Salvar alterações"
            onCancel={() => router.replace(`/pontos/${numericId}`)}
            onSubmitPayload={handleUpdate}
          />
        ) : null}
      </View>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
  },
});
