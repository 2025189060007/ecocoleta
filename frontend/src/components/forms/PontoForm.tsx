import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import {
  AlertCircle,
  Check,
  MapPin,
  Navigation,
  Save,
  Search,
} from 'lucide-react-native';
import { useResponsive } from '../../hooks/useResponsive';
import { ApiError } from '../../services/api';
import { materialService } from '../../services/materialService';
import { colors, radius, spacing, typography } from '../../constants/theme';
import type { Material } from '../../types/material';
import type {
  PontoColeta,
  PontoMaterialInput,
  SavePontoRequest,
} from '../../types/ponto';
import { geocodeAddress, getPointCoordinates } from '../../utils/geo';
import { ActionButton } from '../ui/ActionButton';
import { EcoMap, type MapPoint, type UserCoordinates } from '../map/EcoMap';

const EMPTY_MAP_POINTS: MapPoint[] = [];

export interface PontoFormProps {
  initialPonto?: PontoColeta | null;
  submitLabel: string;
  onCancel?: () => void;
  onSubmitPayload: (payload: SavePontoRequest) => Promise<void>;
}

function buildInitialSelectedMateriais(
  initialPonto?: PontoColeta | null
): Record<number, string> {
  const result: Record<number, string> = {};
  if (Array.isArray(initialPonto?.materiais)) {
    for (const material of initialPonto.materiais) {
      result[material.id] = material.observacao ?? '';
    }
  }
  return result;
}

function toShortTime(value: string | null | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    return trimmed.slice(0, 5);
  }
  return trimmed;
}

function normalizeTimeForApi(value: string): string | null | 'INVALID' {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d{2}:\d{2}$/.test(trimmed)) {
    const [hh, mm] = trimmed.split(':').map(Number);
    if (hh > 23 || mm > 59) return 'INVALID';
    return `${trimmed}:00`;
  }
  if (/^\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
    const [hh, mm, ss] = trimmed.split(':').map(Number);
    if (hh > 23 || mm > 59 || ss > 59) return 'INVALID';
    return trimmed;
  }
  return 'INVALID';
}

function formatTimeInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) {
    return digits;
  }
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

function getTimeFieldError(value: string, showIncomplete: boolean): string | null {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 0) {
    return null;
  }
  if (digits.length < 4) {
    return showIncomplete ? 'Digite 4 números no formato HH:MM (ex.: 08:00).' : null;
  }
  const hh = Number(digits.slice(0, 2));
  const mm = Number(digits.slice(2, 4));
  if (hh > 23 || mm > 59) {
    return 'Horário inválido. Use valores entre 00:00 e 23:59.';
  }
  return null;
}

function formatCepInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) {
    return digits;
  }
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function formatPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) {
    return digits;
  }
  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function PontoForm({
  initialPonto,
  submitLabel,
  onCancel,
  onSubmitPayload,
}: PontoFormProps) {
  const { isMobile } = useResponsive();

  const initialCoords = initialPonto
    ? getPointCoordinates(initialPonto.latitude, initialPonto.longitude)
    : null;

  const [nome, setNome] = useState(initialPonto?.nome ?? '');
  const [descricao, setDescricao] = useState(initialPonto?.descricao ?? '');
  const [cep, setCep] = useState(initialPonto?.cep ?? '');
  const [logradouro, setLogradouro] = useState(initialPonto?.logradouro ?? '');
  const [numero, setNumero] = useState(initialPonto?.numero ?? '');
  const [complemento, setComplemento] = useState(initialPonto?.complemento ?? '');
  const [bairro, setBairro] = useState(initialPonto?.bairro ?? '');
  const [cidade, setCidade] = useState(initialPonto?.cidade ?? '');
  const [estado, setEstado] = useState(initialPonto?.estado ?? '');
  const [telefone, setTelefone] = useState(initialPonto?.telefone ?? '');
  const [email, setEmail] = useState(initialPonto?.email ?? '');
  const [horarioAbertura, setHorarioAbertura] = useState(
    toShortTime(initialPonto?.horario_abertura)
  );
  const [horarioFechamento, setHorarioFechamento] = useState(
    toShortTime(initialPonto?.horario_fechamento)
  );
  const [diasFuncionamento, setDiasFuncionamento] = useState(
    initialPonto?.dias_funcionamento ?? ''
  );

  const [latitudeText, setLatitudeText] = useState(
    initialCoords ? String(initialCoords.latitude) : ''
  );
  const [longitudeText, setLongitudeText] = useState(
    initialCoords ? String(initialCoords.longitude) : ''
  );

  const [materiaisDisponiveis, setMateriaisDisponiveis] = useState<Material[]>([]);
  const [loadingMateriais, setLoadingMateriais] = useState(true);
  const [materiaisError, setMateriaisError] = useState<string | null>(null);
  const [selectedMateriais, setSelectedMateriais] = useState<
    Record<number, string>
  >(() => buildInitialSelectedMateriais(initialPonto));

  const [geocoding, setGeocoding] = useState(false);
  const [locating, setLocating] = useState(false);
  const [mapNotice, setMapNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [aberturaTouched, setAberturaTouched] = useState(false);
  const [fechamentoTouched, setFechamentoTouched] = useState(false);

  const aberturaError = getTimeFieldError(horarioAbertura, aberturaTouched);
  const fechamentoError = getTimeFieldError(horarioFechamento, fechamentoTouched);

  const loadMateriais = useCallback(async () => {
    setLoadingMateriais(true);
    setMateriaisError(null);

    try {
      const lista = await materialService.listar();
      const ativos = Array.isArray(lista)
        ? lista.filter((item) => Boolean(item.ativo))
        : [];
      setMateriaisDisponiveis(ativos);
    } catch {
      setMateriaisError('Não foi possível carregar os materiais cadastrados.');
    } finally {
      setLoadingMateriais(false);
    }
  }, []);

  useEffect(() => {
    loadMateriais();
  }, [loadMateriais]);

  const pickerCoordinate = useMemo<UserCoordinates | null>(() => {
    return getPointCoordinates(latitudeText.replace(',', '.'), longitudeText.replace(',', '.'));
  }, [latitudeText, longitudeText]);

  const clearError = () => {
    if (errorMessage) setErrorMessage(null);
  };

  const toggleMaterial = (materialId: number) => {
    setSelectedMateriais((prev) => {
      const next = { ...prev };
      if (materialId in next) {
        delete next[materialId];
      } else {
        next[materialId] = '';
      }
      return next;
    });
    clearError();
  };

  const updateMaterialObservacao = (materialId: number, observacao: string) => {
    setSelectedMateriais((prev) => ({
      ...prev,
      [materialId]: observacao,
    }));
    clearError();
  };

  const applyCoordinates = (coords: UserCoordinates) => {
    setLatitudeText(String(coords.latitude));
    setLongitudeText(String(coords.longitude));
  };

  const handleGeocodeAddress = async () => {
    if (!cidade.trim() || !estado.trim()) {
      setMapNotice(
        'Informe pelo menos a cidade e a sigla do estado (UF) para buscar no mapa.'
      );
      return;
    }

    setGeocoding(true);
    setMapNotice(null);

    try {
      const result = await geocodeAddress({
        logradouro,
        numero,
        bairro,
        cidade,
        estado,
        cep,
      });

      if (!result) {
        setMapNotice(
          'Não foi possível localizar o endereço automaticamente. Toque diretamente no mapa para posicionar o pino.'
        );
        return;
      }

      applyCoordinates(result.coords);
      setMapNotice(
        result.approximate
          ? 'Localização aproximada encontrada. Confira e arraste o pino no mapa se precisar ajustar.'
          : 'Localização preenchida a partir do endereço. Confira o pino no mapa antes de salvar.'
      );
    } catch {
      setMapNotice(
        'Não foi possível consultar o endereço no momento. Você pode marcar o ponto tocando no mapa.'
      );
    } finally {
      setGeocoding(false);
    }
  };

  const handleUseGps = async () => {
    setLocating(true);
    setMapNotice(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setMapNotice(
          'Permissão de localização recusada. Você pode buscar pelo endereço ou tocar no mapa.'
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      applyCoordinates({
        latitude: Number(position.coords.latitude.toFixed(7)),
        longitude: Number(position.coords.longitude.toFixed(7)),
      });
      setMapNotice(
        'Posição atual aplicada. Ajuste o pino no mapa caso o ponto esteja em outro local.'
      );
    } catch {
      setMapNotice(
        'Não foi possível obter sua localização atual. Tente buscar pelo endereço ou marcar no mapa.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleSubmit = async () => {
    const trimmedNome = nome.trim();
    const trimmedLogradouro = logradouro.trim();
    const trimmedBairro = bairro.trim();
    const trimmedCidade = cidade.trim();
    const trimmedEstado = estado.trim().toUpperCase();

    if (
      !trimmedNome ||
      !trimmedLogradouro ||
      !trimmedBairro ||
      !trimmedCidade ||
      !trimmedEstado
    ) {
      setErrorMessage(
        'Preencha os campos obrigatórios: nome, logradouro, bairro, cidade e estado.'
      );
      return;
    }

    if (!/^[A-Z]{2}$/.test(trimmedEstado)) {
      setErrorMessage('Informe uma sigla de estado válida com 2 letras (ex.: BA).');
      return;
    }

    const selectedIds = Object.keys(selectedMateriais).map(Number);
    if (selectedIds.length === 0) {
      setErrorMessage(
        'Selecione ao menos um material aceito pelo ponto de coleta.'
      );
      return;
    }

    const materiaisPayload: PontoMaterialInput[] = [];
    for (const materialId of selectedIds) {
      const observacao = (selectedMateriais[materialId] ?? '').trim();
      if (observacao.length > 255) {
        setErrorMessage(
          'A observação de cada material deve ter no máximo 255 caracteres.'
        );
        return;
      }
      materiaisPayload.push({
        material_id: materialId,
        observacao: observacao || null,
      });
    }

    const parsedAbertura = normalizeTimeForApi(horarioAbertura);
    if (parsedAbertura === 'INVALID') {
      setErrorMessage('Informe o horário de abertura no formato HH:MM (ex.: 08:00).');
      return;
    }

    const parsedFechamento = normalizeTimeForApi(horarioFechamento);
    if (parsedFechamento === 'INVALID') {
      setErrorMessage('Informe o horário de fechamento no formato HH:MM (ex.: 17:00).');
      return;
    }

    const hasLatInput = latitudeText.trim().length > 0;
    const hasLngInput = longitudeText.trim().length > 0;
    if ((hasLatInput || hasLngInput) && !pickerCoordinate) {
      setErrorMessage(
        'As coordenadas informadas não são válidas. Ajuste o pino no mapa ou limpe os campos.'
      );
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await onSubmitPayload({
        nome: trimmedNome,
        descricao: descricao.trim() || null,
        cep: cep.trim() || null,
        logradouro: trimmedLogradouro,
        numero: numero.trim() || null,
        complemento: complemento.trim() || null,
        bairro: trimmedBairro,
        cidade: trimmedCidade,
        estado: trimmedEstado,
        latitude: pickerCoordinate ? pickerCoordinate.latitude : null,
        longitude: pickerCoordinate ? pickerCoordinate.longitude : null,
        telefone: telefone.trim() || null,
        email: email.trim() || null,
        horario_abertura: parsedAbertura,
        horario_fechamento: parsedFechamento,
        dias_funcionamento: diasFuncionamento.trim() || null,
        materiais: materiaisPayload,
      });
    } catch (error) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage('Não foi possível salvar o ponto de coleta. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      {errorMessage ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <AlertCircle size={18} color={colors.error} strokeWidth={2} />
          <Text style={styles.errorBannerText}>{errorMessage}</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Identificação</Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Nome do ponto *</Text>
          <TextInput
            value={nome}
            onChangeText={(text) => {
              setNome(text);
              clearError();
            }}
            placeholder="Ex.: Ecoponto Barra"
            placeholderTextColor={colors.inkMuted}
            editable={!isSubmitting}
            accessibilityLabel="Nome do ponto"
            style={styles.input}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Descrição</Text>
          <TextInput
            value={descricao}
            onChangeText={(text) => {
              setDescricao(text);
              clearError();
            }}
            placeholder="Orientações sobre entrega, acesso ou tipo de atendimento"
            placeholderTextColor={colors.inkMuted}
            multiline
            numberOfLines={3}
            editable={!isSubmitting}
            accessibilityLabel="Descrição"
            style={[styles.input, styles.textArea]}
          />
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.materialsHeader}>
          <Text style={styles.sectionTitle}>Materiais aceitos *</Text>
          <Text style={styles.sectionSubtitle}>
            Selecione ao menos um material aceito neste ponto de coleta e, se
            necessário, informe observações específicas.
          </Text>
        </View>

        {loadingMateriais ? (
          <View style={styles.materialsStateRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.sectionSubtitle}>Carregando materiais...</Text>
          </View>
        ) : materiaisError ? (
          <View style={styles.materialsErrorBox}>
            <Text style={styles.errorBannerText}>{materiaisError}</Text>
            <ActionButton
              label="Tentar novamente"
              onPress={loadMateriais}
              variant="secondary"
            />
          </View>
        ) : materiaisDisponiveis.length === 0 ? (
          <Text style={styles.sectionSubtitle}>
            Nenhum material ativo encontrado. Cadastre materiais antes de
            vincular um ponto.
          </Text>
        ) : (
          <>
            <View style={styles.materialsGrid}>
              {materiaisDisponiveis.map((material) => {
                const isSelected = material.id in selectedMateriais;
                return (
                  <Pressable
                    key={material.id}
                    onPress={() => toggleMaterial(material.id)}
                    disabled={isSubmitting}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                    accessibilityLabel={material.nome}
                    style={({ pressed }) => [
                      styles.materialOption,
                      isSelected && styles.materialOptionSelected,
                      pressed && !isSelected && styles.materialOptionPressed,
                    ]}
                  >
                    {isSelected ? (
                      <Check
                        size={15}
                        color={colors.onPrimary}
                        strokeWidth={2.5}
                      />
                    ) : null}
                    <Text
                      style={[
                        styles.materialOptionText,
                        isSelected && styles.materialOptionTextSelected,
                      ]}
                    >
                      {material.nome}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {Object.keys(selectedMateriais).length > 0 ? (
              <View style={styles.observacoesList}>
                <Text style={styles.observacoesTitle}>
                  Observações por material (opcional)
                </Text>
                {materiaisDisponiveis
                  .filter((material) => material.id in selectedMateriais)
                  .map((material) => (
                    <View key={material.id} style={styles.observacaoRow}>
                      <Text style={styles.observacaoLabel}>
                        {material.nome}
                      </Text>
                      <TextInput
                        value={selectedMateriais[material.id] ?? ''}
                        onChangeText={(text) =>
                          updateMaterialObservacao(material.id, text)
                        }
                        placeholder="Ex.: Somente limpos e secos"
                        placeholderTextColor={colors.inkMuted}
                        maxLength={255}
                        editable={!isSubmitting}
                        accessibilityLabel={`Observação para ${material.nome}`}
                        style={styles.input}
                      />
                    </View>
                  ))}
              </View>
            ) : null}
          </>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Endereço</Text>

        <View style={[styles.row, !isMobile && styles.rowDesktop]}>
          <View style={[styles.fieldGroup, !isMobile && styles.flex2]}>
            <Text style={styles.fieldLabel}>Logradouro *</Text>
            <TextInput
              value={logradouro}
              onChangeText={(text) => {
                setLogradouro(text);
                clearError();
              }}
              placeholder="Rua, avenida, praça..."
              placeholderTextColor={colors.inkMuted}
              editable={!isSubmitting}
              accessibilityLabel="Logradouro"
              style={styles.input}
            />
          </View>

          <View style={[styles.fieldGroup, !isMobile && styles.flex1]}>
            <Text style={styles.fieldLabel}>Número</Text>
            <TextInput
              value={numero}
              onChangeText={(text) => {
                setNumero(text);
                clearError();
              }}
              placeholder="Ex.: 120"
              placeholderTextColor={colors.inkMuted}
              editable={!isSubmitting}
              accessibilityLabel="Número"
              style={styles.input}
            />
          </View>
        </View>

        <View style={[styles.row, !isMobile && styles.rowDesktop]}>
          <View style={[styles.fieldGroup, !isMobile && styles.flex1]}>
            <Text style={styles.fieldLabel}>Complemento</Text>
            <TextInput
              value={complemento}
              onChangeText={(text) => {
                setComplemento(text);
                clearError();
              }}
              placeholder="Sala, galpão, referência..."
              placeholderTextColor={colors.inkMuted}
              editable={!isSubmitting}
              accessibilityLabel="Complemento"
              style={styles.input}
            />
          </View>

          <View style={[styles.fieldGroup, !isMobile && styles.flex1]}>
            <Text style={styles.fieldLabel}>CEP</Text>
            <TextInput
              value={cep}
              onChangeText={(text) => {
                setCep(formatCepInput(text));
                clearError();
              }}
              placeholder="40000-000"
              placeholderTextColor={colors.inkMuted}
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={9}
              editable={!isSubmitting}
              accessibilityLabel="CEP"
              style={[styles.input, styles.monoInput]}
            />
          </View>
        </View>

        <View style={[styles.row, !isMobile && styles.rowDesktop]}>
          <View style={[styles.fieldGroup, !isMobile && styles.flex1]}>
            <Text style={styles.fieldLabel}>Bairro *</Text>
            <TextInput
              value={bairro}
              onChangeText={(text) => {
                setBairro(text);
                clearError();
              }}
              placeholder="Ex.: Pituba"
              placeholderTextColor={colors.inkMuted}
              editable={!isSubmitting}
              accessibilityLabel="Bairro"
              style={styles.input}
            />
          </View>

          <View style={[styles.fieldGroup, !isMobile && styles.flex1]}>
            <Text style={styles.fieldLabel}>Cidade *</Text>
            <TextInput
              value={cidade}
              onChangeText={(text) => {
                setCidade(text);
                clearError();
              }}
              placeholder="Ex.: Salvador"
              placeholderTextColor={colors.inkMuted}
              editable={!isSubmitting}
              accessibilityLabel="Cidade"
              style={styles.input}
            />
          </View>

          <View style={[styles.fieldGroup, !isMobile && styles.ufField]}>
            <Text style={styles.fieldLabel}>UF *</Text>
            <TextInput
              value={estado}
              onChangeText={(text) => {
                setEstado(text.toUpperCase().slice(0, 2));
                clearError();
              }}
              placeholder="BA"
              placeholderTextColor={colors.inkMuted}
              autoCapitalize="characters"
              maxLength={2}
              editable={!isSubmitting}
              accessibilityLabel="Estado (UF)"
              style={styles.input}
            />
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.mapHeader}>
          <View style={styles.mapTitleGroup}>
            <Text style={styles.sectionTitle}>Localização no mapa</Text>
            <Text style={styles.sectionSubtitle}>
              Busque pelo endereço acima ou toque no mapa e arraste o pino para definir a
              posição exata.
            </Text>
          </View>
          <View style={styles.mapActionRow}>
            <ActionButton
              label="Buscar pelo endereço"
              onPress={handleGeocodeAddress}
              variant="secondary"
              loading={geocoding}
              disabled={isSubmitting || locating}
              icon={<Search size={16} color={colors.ink} strokeWidth={2} />}
            />
            <Pressable
              onPress={handleUseGps}
              disabled={isSubmitting || geocoding || locating}
              accessibilityRole="button"
              accessibilityLabel="Usar minha localização GPS"
              accessibilityState={{
                disabled: isSubmitting || geocoding || locating,
                busy: locating,
              }}
              style={({ pressed }) => [
                styles.gpsIconButton,
                pressed && !locating && styles.gpsIconButtonPressed,
                (isSubmitting || geocoding || locating) &&
                  styles.gpsIconButtonDisabled,
              ]}
            >
              {locating ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Navigation size={18} color={colors.primary} strokeWidth={2} />
              )}
            </Pressable>
          </View>
        </View>

        {mapNotice ? (
          <View style={styles.noticeBanner} accessibilityRole="summary">
            <MapPin size={17} color={colors.info} strokeWidth={2} />
            <Text style={styles.noticeBannerText}>{mapNotice}</Text>
          </View>
        ) : null}

        <EcoMap
          points={EMPTY_MAP_POINTS}
          pickerCoordinate={pickerCoordinate}
          onPickCoordinate={(coords) => {
            applyCoordinates(coords);
            setMapNotice('Posição ajustada no mapa.');
            clearError();
          }}
          height={isMobile ? 280 : 320}
        />

        <View style={[styles.row, !isMobile && styles.rowDesktop]}>
          <View style={[styles.fieldGroup, !isMobile && styles.flex1]}>
            <Text style={styles.fieldLabel}>Latitude</Text>
            <TextInput
              value={latitudeText}
              onChangeText={(text) => {
                setLatitudeText(text);
                clearError();
              }}
              placeholder="-12.9714"
              placeholderTextColor={colors.inkMuted}
              keyboardType="numbers-and-punctuation"
              editable={!isSubmitting}
              accessibilityLabel="Latitude"
              style={[styles.input, styles.monoInput]}
            />
          </View>

          <View style={[styles.fieldGroup, !isMobile && styles.flex1]}>
            <Text style={styles.fieldLabel}>Longitude</Text>
            <TextInput
              value={longitudeText}
              onChangeText={(text) => {
                setLongitudeText(text);
                clearError();
              }}
              placeholder="-38.5014"
              placeholderTextColor={colors.inkMuted}
              keyboardType="numbers-and-punctuation"
              editable={!isSubmitting}
              accessibilityLabel="Longitude"
              style={[styles.input, styles.monoInput]}
            />
          </View>

          {pickerCoordinate ? (
            <View style={styles.clearCoordSlot}>
              <ActionButton
                label="Limpar pino"
                onPress={() => {
                  setLatitudeText('');
                  setLongitudeText('');
                  setMapNotice(null);
                }}
                variant="ghost"
                disabled={isSubmitting}
              />
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Atendimento e contato</Text>

        <View style={[styles.row, !isMobile && styles.rowDesktop]}>
          <View style={[styles.fieldGroup, !isMobile && styles.flex1]}>
            <Text style={styles.fieldLabel}>Horário de abertura</Text>
            <TextInput
              value={horarioAbertura}
              onChangeText={(text) => {
                setHorarioAbertura(formatTimeInput(text));
                clearError();
              }}
              onFocus={() => setAberturaTouched(false)}
              onBlur={() => setAberturaTouched(true)}
              placeholder="08:00"
              placeholderTextColor={colors.inkMuted}
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={5}
              editable={!isSubmitting}
              accessibilityLabel="Horário de abertura"
              style={[
                styles.input,
                styles.monoInput,
                aberturaError ? styles.inputError : null,
              ]}
            />
            {aberturaError ? (
              <Text style={styles.fieldHintError}>{aberturaError}</Text>
            ) : null}
          </View>

          <View style={[styles.fieldGroup, !isMobile && styles.flex1]}>
            <Text style={styles.fieldLabel}>Horário de fechamento</Text>
            <TextInput
              value={horarioFechamento}
              onChangeText={(text) => {
                setHorarioFechamento(formatTimeInput(text));
                clearError();
              }}
              onFocus={() => setFechamentoTouched(false)}
              onBlur={() => setFechamentoTouched(true)}
              placeholder="17:00"
              placeholderTextColor={colors.inkMuted}
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={5}
              editable={!isSubmitting}
              accessibilityLabel="Horário de fechamento"
              style={[
                styles.input,
                styles.monoInput,
                fechamentoError ? styles.inputError : null,
              ]}
            />
            {fechamentoError ? (
              <Text style={styles.fieldHintError}>{fechamentoError}</Text>
            ) : null}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Dias de funcionamento</Text>
          <TextInput
            value={diasFuncionamento}
            onChangeText={(text) => {
              setDiasFuncionamento(text);
              clearError();
            }}
            placeholder="Ex.: Segunda a sexta, sábado pela manhã"
            placeholderTextColor={colors.inkMuted}
            editable={!isSubmitting}
            accessibilityLabel="Dias de funcionamento"
            style={styles.input}
          />
        </View>

        <View style={[styles.row, !isMobile && styles.rowDesktop]}>
          <View style={[styles.fieldGroup, !isMobile && styles.flex1]}>
            <Text style={styles.fieldLabel}>Telefone</Text>
            <TextInput
              value={telefone}
              onChangeText={(text) => {
                setTelefone(formatPhoneInput(text));
                clearError();
              }}
              placeholder="(71) 99999-9999"
              placeholderTextColor={colors.inkMuted}
              keyboardType="phone-pad"
              inputMode="tel"
              maxLength={15}
              editable={!isSubmitting}
              accessibilityLabel="Telefone"
              style={styles.input}
            />
          </View>

          <View style={[styles.fieldGroup, !isMobile && styles.flex1]}>
            <Text style={styles.fieldLabel}>E-mail</Text>
            <TextInput
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                clearError();
              }}
              placeholder="contato@ponto.com"
              placeholderTextColor={colors.inkMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isSubmitting}
              accessibilityLabel="E-mail"
              style={styles.input}
            />
          </View>
        </View>
      </View>

      {errorMessage ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <AlertCircle size={18} color={colors.error} strokeWidth={2} />
          <Text style={styles.errorBannerText}>{errorMessage}</Text>
        </View>
      ) : null}

      <View style={styles.submitBar}>
        <ActionButton
          label={submitLabel}
          onPress={handleSubmit}
          loading={isSubmitting}
          fullWidth={isMobile && !onCancel}
          icon={<Save size={16} color={colors.onPrimary} strokeWidth={2} />}
        />
        {onCancel ? (
          <ActionButton
            label="Cancelar"
            onPress={onCancel}
            variant="secondary"
            disabled={isSubmitting}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    gap: spacing.lg,
  },
  sectionTitle: {
    fontFamily: typography.sans,
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  sectionSubtitle: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSecondary,
  },
  mapHeader: {
    gap: spacing.md,
  },
  mapTitleGroup: {
    gap: spacing.xs,
  },
  mapActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  gpsIconButton: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsIconButtonPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  gpsIconButtonDisabled: {
    opacity: 0.55,
  },
  materialsHeader: {
    gap: spacing.xs,
  },
  materialsStateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  materialsErrorBox: {
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  materialsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  materialOption: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  materialOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  materialOptionPressed: {
    backgroundColor: colors.surfaceSubtle,
  },
  materialOptionText: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  materialOptionTextSelected: {
    color: colors.onPrimary,
  },
  observacoesList: {
    gap: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  observacoesTitle: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  observacaoRow: {
    gap: spacing.xs,
  },
  observacaoLabel: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  row: {
    gap: spacing.lg,
  },
  rowDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 2,
  },
  ufField: {
    width: 110,
  },
  clearCoordSlot: {
    justifyContent: 'flex-end',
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
  monoInput: {
    fontFamily: typography.mono,
    fontVariant: ['tabular-nums'],
  },
  inputError: {
    borderColor: colors.error,
  },
  fieldHintError: {
    fontFamily: typography.sans,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    color: colors.error,
  },
  textArea: {
    minHeight: 92,
    textAlignVertical: 'top',
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.infoSoft,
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
    color: colors.info,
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
  submitBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});
