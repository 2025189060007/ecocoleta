import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  LogIn,
  LogOut,
  UserCheck,
} from 'lucide-react-native';
import {
  ActionButton,
  AppShell,
  SectionHeader,
  UsuarioCreateForm,
} from '../../components';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsive } from '../../hooks/useResponsive';
import { ApiError } from '../../services/api';
import { colors, radius, spacing, typography } from '../../constants/theme';

type AuthTabMode = 'login' | 'register';

export default function ContaScreen() {
  const { usuario, isAuthenticated, lastMessage, signIn, signOut } = useAuth();
  const { isMobile } = useResponsive();

  const [mode, setMode] = useState<AuthTabMode>('login');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [signupMessage, setSignupMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !senha) {
      setErrorMessage('Informe seu e-mail e sua senha para entrar.');
      return;
    }

    setErrorMessage(null);
    setSignupMessage(null);
    setIsSubmitting(true);

    try {
      await signIn({ email: trimmedEmail, senha });
      setSenha('');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 401 && error.message.startsWith('Erro na requisição')) {
          setErrorMessage('Email ou senha incorretos.');
        } else {
          setErrorMessage(error.message);
        }
      } else {
        setErrorMessage('Não foi possível realizar o login. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = () => {
    setErrorMessage(null);
    setSignupMessage(null);
    signOut();
  };

  return (
    <AppShell mobileTitle="Conta">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.wrapper}
      >
        <SectionHeader
          title="Minha conta"
          subtitle="Acesse sua conta ou crie um cadastro para utilizar os recursos do EcoColeta."
        />

        {isAuthenticated && usuario ? (
          <View style={[styles.grid, !isMobile && styles.gridDesktop]}>
            <View style={styles.card}>
              <View style={styles.statusBannerSuccess} accessibilityRole="summary">
                <CheckCircle2 size={18} color={colors.primary} strokeWidth={2} />
                <Text style={styles.statusBannerSuccessText}>
                  {lastMessage || 'Sessão ativa no EcoColeta.'}
                </Text>
              </View>

              <View style={styles.profileHeader}>
                <View style={styles.avatarBox}>
                  <UserCheck size={22} color={colors.primary} strokeWidth={2} />
                </View>
                <View style={styles.profileTitleGroup}>
                  <Text style={styles.profileName}>{usuario.nome}</Text>
                  <Text style={styles.profileMeta}>
                    {usuario.email} · {usuario.tipo}
                  </Text>
                </View>
              </View>

              <View style={styles.detailList}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Nome</Text>
                  <Text style={styles.detailValue}>{usuario.nome}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>E-mail</Text>
                  <Text style={styles.detailValue}>{usuario.email}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Perfil</Text>
                  <Text style={styles.detailValue}>{usuario.tipo}</Text>
                </View>
              </View>

              <View style={styles.actionsRow}>
                <ActionButton
                  label="Sair da conta"
                  onPress={handleSignOut}
                  variant="secondary"
                  fullWidth={isMobile}
                  icon={<LogOut size={16} color={colors.ink} strokeWidth={2} />}
                />
              </View>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Conta conectada</Text>
              <Text style={styles.infoText}>
                Você está autenticado no EcoColeta e pode navegar pelas áreas
                disponíveis para o seu perfil.
              </Text>
              <Text style={styles.infoFootnote}>
                Quando terminar de usar o aplicativo, utilize o botão ao lado
                para encerrar a sessão com segurança.
              </Text>
            </View>
          </View>
        ) : (
          <View style={[styles.grid, !isMobile && styles.gridDesktop]}>
            <View style={styles.card}>
              <View style={styles.segmentedControl} accessibilityRole="tablist">
                <Pressable
                  onPress={() => {
                    setMode('login');
                    setErrorMessage(null);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === 'login' }}
                  style={[
                    styles.segmentButton,
                    mode === 'login' && styles.segmentButtonActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      mode === 'login' && styles.segmentTextActive,
                    ]}
                  >
                    Entrar
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMode('register');
                    setErrorMessage(null);
                    setSignupMessage(null);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === 'register' }}
                  style={[
                    styles.segmentButton,
                    mode === 'register' && styles.segmentButtonActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      mode === 'register' && styles.segmentTextActive,
                    ]}
                  >
                    Criar conta
                  </Text>
                </Pressable>
              </View>

              {mode === 'login' ? (
                <>
                  <View style={styles.cardHeaderText}>
                    <Text style={styles.cardTitle}>Entrar no EcoColeta</Text>
                    <Text style={styles.cardSubtitle}>
                      Informe seu e-mail e sua senha para acessar sua conta.
                    </Text>
                  </View>

                  {signupMessage ? (
                    <View style={styles.statusBannerSuccess} accessibilityRole="summary">
                      <CheckCircle2 size={18} color={colors.primary} strokeWidth={2} />
                      <Text style={styles.statusBannerSuccessText}>
                        {signupMessage} Agora você já pode entrar com sua senha.
                      </Text>
                    </View>
                  ) : null}

                  {errorMessage ? (
                    <View style={styles.errorBanner} accessibilityRole="alert">
                      <AlertCircle size={18} color={colors.error} strokeWidth={2} />
                      <Text style={styles.errorBannerText}>{errorMessage}</Text>
                    </View>
                  ) : null}

                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>E-mail</Text>
                    <TextInput
                      value={email}
                      onChangeText={(text) => {
                        setEmail(text);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="seu.email@ecocoleta.com"
                      placeholderTextColor={colors.inkMuted}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="email"
                      textContentType="emailAddress"
                      returnKeyType="next"
                      editable={!isSubmitting}
                      accessibilityLabel="E-mail"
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
                          if (errorMessage) setErrorMessage(null);
                        }}
                        placeholder="Digite sua senha"
                        placeholderTextColor={colors.inkMuted}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="password"
                        textContentType="password"
                        returnKeyType="done"
                        onSubmitEditing={handleLogin}
                        editable={!isSubmitting}
                        accessibilityLabel="Senha"
                        style={[styles.input, styles.passwordInput]}
                      />
                      <Pressable
                        onPress={() => setShowPassword((prev) => !prev)}
                        accessibilityRole="button"
                        accessibilityLabel={
                          showPassword ? 'Ocultar senha' : 'Mostrar senha'
                        }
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
                      label="Entrar"
                      onPress={handleLogin}
                      loading={isSubmitting}
                      fullWidth={isMobile}
                      icon={<LogIn size={16} color={colors.onPrimary} strokeWidth={2} />}
                    />
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.cardHeaderText}>
                    <Text style={styles.cardTitle}>Criar nova conta</Text>
                    <Text style={styles.cardSubtitle}>
                      Preencha seus dados para se cadastrar no EcoColeta.
                    </Text>
                  </View>

                  <UsuarioCreateForm
                    submitLabel="Criar conta"
                    fullWidthSubmit={isMobile}
                    onSuccess={(response, submittedEmail) => {
                      setEmail(submittedEmail);
                      setSenha('');
                      setSignupMessage(response.mensagem);
                      setMode('login');
                    }}
                  />
                </>
              )}
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>
                {mode === 'login' ? 'Por que entrar?' : 'Cadastro rápido'}
              </Text>
              <Text style={styles.infoText}>
                {mode === 'login'
                  ? 'Com sua conta conectada, você acessa seus dados no EcoColeta e os recursos liberados para o seu perfil.'
                  : 'Crie seu cadastro informando nome, e-mail, telefone e senha para começar a usar sua conta no EcoColeta.'}
              </Text>
              <Text style={styles.infoFootnote}>
                A consulta aos pontos públicos continuará simples e acessível para
                toda a comunidade.
              </Text>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </AppShell>
  );
}

const styles = StyleSheet.create({
  wrapper: {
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
  card: {
    flex: 1.3,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    gap: spacing.lg,
  },
  infoCard: {
    flex: 1,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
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
  cardHeaderText: {
    gap: spacing.xs,
  },
  cardTitle: {
    fontFamily: typography.sans,
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  cardSubtitle: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSecondary,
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
  statusBannerSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  statusBannerSuccessText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.primary,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarBox: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  profileTitleGroup: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    fontFamily: typography.sans,
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  profileMeta: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSecondary,
  },
  detailList: {
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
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
    flexShrink: 1,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  actionsRow: {
    paddingTop: spacing.xs,
    flexDirection: 'row',
  },
  infoTitle: {
    fontFamily: typography.sans,
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  infoText: {
    fontFamily: typography.sans,
    fontSize: 14,
    lineHeight: 21,
    color: colors.inkSecondary,
  },
  infoFootnote: {
    fontFamily: typography.sans,
    fontSize: 13,
    lineHeight: 19,
    color: colors.inkMuted,
  },
});
