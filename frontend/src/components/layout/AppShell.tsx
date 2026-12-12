import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePathname, useRouter, type Href } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useResponsive } from '../../hooks/useResponsive';
import { breakpoints, colors, radius, spacing, typography } from '../../constants/theme';

interface NavDestination {
  label: string;
  href: '/' | '/gestao' | '/conta';
  matchPrefix: string;
  managerOnly?: boolean;
}

const NAV_DESTINATIONS: NavDestination[] = [
  { label: 'Explorar', href: '/', matchPrefix: '/' },
  { label: 'Gestão', href: '/gestao', matchPrefix: '/gestao', managerOnly: true },
  { label: 'Conta', href: '/conta', matchPrefix: '/conta' },
];

const ScrollLockContext = createContext<(locked: boolean) => void>(() => {});

export function useScrollLock() {
  return useContext(ScrollLockContext);
}

export interface AppShellProps {
  children: React.ReactNode;
  mobileTitle: string;
  backHref?: Href;
  backLabel?: string;
}

export function AppShell({
  children,
  mobileTitle,
  backHref,
  backLabel = 'Voltar',
}: AppShellProps) {
  const { isMobile, isTablet } = useResponsive();
  const { isAuthenticated, usuario } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [scrollLocked, setScrollLocked] = useState(false);

  useEffect(() => {
    setScrollLocked(false);
  }, [pathname]);

  const canAccessGestao =
    isAuthenticated && (usuario?.tipo === 'admin' || usuario?.tipo === 'parceiro');
  const visibleDestinations = NAV_DESTINATIONS.filter(
    (dest) => !dest.managerOnly || canAccessGestao
  );

  const isGestaoChildRoute =
    pathname.startsWith('/usuarios') ||
    pathname.startsWith('/materiais') ||
    pathname.startsWith('/pontos/gerenciar') ||
    pathname.startsWith('/pontos/novo') ||
    pathname.endsWith('/editar');

  const isRouteActive = (dest: NavDestination) => {
    if (dest.href === '/') {
      return (
        pathname === '/' ||
        pathname === '/index' ||
        (pathname.startsWith('/pontos') && !isGestaoChildRoute)
      );
    }
    if (dest.href === '/gestao' && isGestaoChildRoute) {
      return true;
    }
    return pathname.startsWith(dest.matchPrefix);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {!isMobile ? (
        <View style={styles.desktopHeaderOuter}>
          <View style={styles.desktopHeaderInner}>
            <Pressable
              onPress={() => router.push('/')}
              accessibilityRole="link"
              accessibilityLabel="EcoColeta — Página inicial"
              style={styles.brandHitbox}
            >
              <Text numberOfLines={1} style={styles.brandWordmark}>
                EcoColeta
              </Text>
            </Pressable>

            <View style={styles.desktopNav} accessibilityRole="tablist">
              {visibleDestinations.map((dest) => {
                const active = isRouteActive(dest);
                return (
                  <Pressable
                    key={dest.href}
                    onPress={() => router.push(dest.href)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      styles.desktopNavLink,
                      active && styles.desktopNavLinkActive,
                      pressed && styles.navPressed,
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.desktopNavText,
                        active && styles.desktopNavTextActive,
                      ]}
                    >
                      {dest.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => router.push('/conta')}
              accessibilityRole="button"
              accessibilityLabel={isAuthenticated ? 'Minha conta' : 'Entrar'}
              style={({ pressed }) => [
                styles.headerCta,
                isAuthenticated && styles.headerCtaAuthenticated,
                pressed && styles.headerCtaPressed,
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.headerCtaText,
                  isAuthenticated && styles.headerCtaTextAuthenticated,
                ]}
              >
                {isAuthenticated ? 'Minha conta' : 'Entrar'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <ScrollLockContext.Provider value={setScrollLocked}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            isMobile && styles.scrollContentMobile,
            isTablet && styles.scrollContentTablet,
          ]}
          scrollEnabled={!scrollLocked}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={Platform.OS !== 'web'}
        >
        {isMobile ? (
          <View style={styles.mobileHeader}>
            {backHref ? (
              <Pressable
                onPress={() => router.push(backHref)}
                accessibilityRole="button"
                accessibilityLabel={backLabel}
                style={styles.mobileBackButton}
              >
                <ArrowLeft size={18} color={colors.ink} strokeWidth={2} />
                <Text numberOfLines={1} style={styles.mobileBackLabel}>
                  {backLabel}
                </Text>
              </Pressable>
            ) : (
              <Text numberOfLines={1} style={styles.mobileBrand}>
                EcoColeta
              </Text>
            )}
            <Text numberOfLines={1} style={styles.mobilePageTitle}>
              {mobileTitle}
            </Text>
          </View>
        ) : backHref ? (
          <View style={styles.desktopBackRow}>
            <Pressable
              onPress={() => router.push(backHref)}
              accessibilityRole="button"
              accessibilityLabel={backLabel}
              style={({ pressed }) => [
                styles.desktopBackButton,
                pressed && styles.navPressed,
              ]}
            >
              <ArrowLeft size={16} color={colors.inkSecondary} strokeWidth={2} />
              <Text style={styles.desktopBackText}>{backLabel}</Text>
            </Pressable>
          </View>
        ) : null}

          <View style={styles.centeredContainer}>{children}</View>
        </ScrollView>
      </ScrollLockContext.Provider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  desktopHeaderOuter: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  desktopHeaderInner: {
    width: '100%',
    maxWidth: breakpoints.maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xxl,
  },
  brandHitbox: {
    minHeight: 44,
    justifyContent: 'center',
    flexShrink: 0,
  },
  brandWordmark: {
    fontFamily: typography.sans,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: colors.ink,
  },
  desktopNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  desktopNavLink: {
    minHeight: 44,
    paddingHorizontal: spacing.xs,
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  desktopNavLinkActive: {
    borderBottomColor: colors.primary,
  },
  navPressed: {
    opacity: 0.75,
  },
  desktopNavText: {
    fontFamily: typography.sans,
    fontSize: 15,
    fontWeight: '500',
    color: colors.inkSecondary,
  },
  desktopNavTextActive: {
    color: colors.ink,
    fontWeight: '600',
  },
  headerCta: {
    minHeight: 40,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerCtaAuthenticated: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  headerCtaPressed: {
    opacity: 0.85,
  },
  headerCtaText: {
    fontFamily: typography.sans,
    fontSize: 14,
    fontWeight: '600',
    color: colors.onPrimary,
  },
  headerCtaTextAuthenticated: {
    color: colors.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  scrollContentTablet: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  scrollContentMobile: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  mobileHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingBottom: spacing.md,
    marginBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  mobileBrand: {
    fontFamily: typography.sans,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: colors.ink,
  },
  mobileBackButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingRight: spacing.md,
  },
  mobileBackLabel: {
    fontFamily: typography.sans,
    fontSize: 15,
    fontWeight: '600',
    color: colors.ink,
  },
  desktopBackRow: {
    width: '100%',
    maxWidth: breakpoints.maxContentWidth,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  desktopBackButton: {
    alignSelf: 'flex-start',
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingRight: spacing.md,
  },
  desktopBackText: {
    fontFamily: typography.sans,
    fontSize: 14,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  mobilePageTitle: {
    fontFamily: typography.sans,
    fontSize: 13,
    fontWeight: '500',
    color: colors.inkMuted,
  },
  centeredContainer: {
    width: '100%',
    maxWidth: breakpoints.maxContentWidth,
    alignSelf: 'center',
    gap: spacing.xxl,
  },
});
