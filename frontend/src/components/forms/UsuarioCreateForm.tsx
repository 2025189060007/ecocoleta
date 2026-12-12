import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AlertCircle, Eye, EyeOff, UserPlus } from 'lucide-react-native';
import { ApiError } from '../../services/api';
import { usuarioService } from '../../services/usuarioService';
import { colors, radius, spacing, typography } from '../../constants/theme';
import type { CreateUsuarioResponse } from '../../types/usuario';
import { ActionButton } from '../ui/ActionButton';

export interface UsuarioCreateFormProps {
  submitLabel?: string;
  fullWidthSubmit?: boolean;
  onCancel?: () => void;
  onSuccess: (response: CreateUsuarioResponse, submittedEmail: string) => void;
}

export function UsuarioCreateForm({
  submitLabel = 'Cadastrar usuário',
  fullWidthSubmit = false,
  onCancel,
  onSuccess,
}: UsuarioCreateFormProps) {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    const trimmedNome = nome.trim();
    const trimmedEmail = email.trim();
    const trimmedTelefone = telefone.trim();

    if (!trimmedNome || !trimmedEmail || !senha) {
      setErrorMessage('Preencha nome, e-mail e senha para continuar.');
      return;
    }

    if (senha.length < 8) {
      setErrorMessage('A senha deve ter pelo menos 8 caracteres.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await usuarioService.criar({
        nome: trimmedNome,
        email: trimmedEmail,
        senha,
        telefone: trimmedTelefone || undefined,
      });

      setNome('');
      setEmail('');
      setTelefone('');
      setSenha('');
      onSuccess(response, trimmedEmail);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.message.startsWith('Erro na requisição')) {
          if (error.status === 400) {
            setErrorMessage('Dados inválidos. Verifique os campos informados.');
          } else if (error.status === 409) {
            setErrorMessage('Email já cadastrado.');
          } else {
            setErrorMessage(error.message);
          }
        } else {
          setErrorMessage(error.message);
        }
      } else {
        setErrorMessage('Não foi possível cadastrar o usuário. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const clearError = () => {
    if (errorMessage) setErrorMessage(null);
  };

  return (
    <View style={styles.form}>
      {errorMessage ? (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <AlertCircle size={18} color={colors.error} strokeWidth={2} />
          <Text style={styles.errorBannerText}>{errorMessage}</Text>
        </View>
      ) : null}

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Nome completo</Text>
        <TextInput
          value={nome}
          onChangeText={(text) => {
            setNome(text);
            clearError();
          }}
          placeholder="Ex.: João Silva"
          placeholderTextColor={colors.inkMuted}
          autoCapitalize="words"
          autoComplete="name"
          editable={!isSubmitting}
          accessibilityLabel="Nome completo"
          style={styles.input}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>E-mail</Text>
        <TextInput
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            clearError();
          }}
          placeholder="seu.email@ecocoleta.com"
          placeholderTextColor={colors.inkMuted}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          editable={!isSubmitting}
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
            clearError();
          }}
          placeholder="Ex.: 71999999999"
          placeholderTextColor={colors.inkMuted}
          keyboardType="phone-pad"
          autoComplete="tel"
          editable={!isSubmitting}
          accessibilityLabel="Telefone"
          style={styles.input}
        />
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Senha</Text>
        <View style={styles.passwordWrapper}>
          <TextInput
            value={senha}
            onChangeText={(text) => {
              setSenha(text);
              clearError();
            }}
            placeholder="Mínimo de 8 caracteres"
            placeholderTextColor={colors.inkMuted}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            editable={!isSubmitting}
            accessibilityLabel="Senha"
            style={[styles.input, styles.passwordInput]}
          />
          <Pressable
            onPress={() => setShowPassword((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            style={styles.passwordToggle}
          >
            {showPassword ? (
              <EyeOff size={18} color={colors.inkSecondary} strokeWidth={2} />
            ) : (
              <Eye size={18} color={colors.inkSecondary} strokeWidth={2} />
            )}
          </Pressable>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <ActionButton
          label={submitLabel}
          onPress={handleSubmit}
          loading={isSubmitting}
          fullWidth={fullWidthSubmit && !onCancel}
          icon={<UserPlus size={16} color={colors.onPrimary} strokeWidth={2} />}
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
  form: {
    gap: spacing.lg,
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
  passwordWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 52,
  },
  passwordToggle: {
    position: 'absolute',
    right: 4,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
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
  actionsRow: {
    paddingTop: spacing.xs,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});
