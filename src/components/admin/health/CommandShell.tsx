// The command center's frame. Three sizes:
//   wide     a sidebar: six lanes, the open one unfolded into its pages
//   medium   the same lanes as an icon rail; pages are a strip above the content
//   phone    lanes in a bottom bar
// The header names the page and carries its controls; `SubTabs` fills both in
// through ShellSlots.
import { View, Pressable, ActivityIndicator, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from '../../ui/Text';
import { Fragment, useCallback, useMemo, useState, type ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../constants/colors';
import { TOPBAR_HEIGHT } from '../../web/TopBar';
import { CC, DOMAINS, type DomainDef, type DomainKey } from './format';
import { Gauge } from './charts';
import { type Alert } from './AlertStack';
import { NotificationBell } from './NotificationBell';
import { LoadLine, LoadStatusText, useLoadStatus } from './LoadStatus';
import { PageTitle } from './PageTitle';
import { ShellSlotsContext, type ShellSlots } from './ShellSlots';
import { DISPLAY, LABEL } from '../../../design/type';

export const CHROME_TOP = '#10242e'; // matches the retired Masthead gradient start

/** From here up there is room for the sidebar beside a full page of panels. */
const SIDEBAR_FROM = 1100;

const badgeText = (n: number) => (n > 999 ? `${Math.round(n / 1000)}k` : `${n}`);

/** An element the open page draws into. The ref must be the same function every
 *  render, or React would clear and refill it each time. */
function useSlot() {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const ref = useCallback((v: View | null) => setEl(v as unknown as HTMLElement | null), []);
  return [el, ref] as const;
}

function RailItem({
  def,
  on,
  wide,
  badge,
  onPress,
}: {
  def: (typeof DOMAINS)[number];
  on: boolean;
  /** Sidebar row (icon, name, count on one line) instead of a rail button. */
  wide: boolean;
  badge?: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
        wide ? styles.sideItem : styles.railItem,
        hovered && !on && styles.railItemHover,
        on && styles.railItemOn,
      ]}
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      accessibilityLabel={def.label}
    >
      <Ionicons name={def.icon} size={20} color={on ? '#fff' : 'rgba(255,255,255,0.6)'} />
      {badge != null && badge > 0 && (
        <View style={wide ? styles.sideBadge : styles.railBadge}>
          <Text style={styles.railBadgeText}>{badgeText(badge)}</Text>
        </View>
      )}
      <Text style={[wide ? styles.sideLabel : styles.railLabel, on && styles.railLabelOn]}>
        {def.label}
      </Text>
    </Pressable>
  );
}

export function CommandShell({
  domain,
  onDomain,
  overall,
  badges,
  refreshing,
  onRefresh,
  narrow,
  ribbon,
  alerts = [],
  children,
}: {
  domain: DomainKey;
  onDomain: (k: DomainKey) => void;
  overall: number | null;
  badges: Partial<Record<DomainKey, number>>;
  refreshing: boolean;
  onRefresh: () => void;
  narrow: boolean;
  ribbon?: ReactNode;
  alerts?: Alert[];
  children: ReactNode;
}) {
  const def = DOMAINS.find((d) => d.key === domain);
  const fill = !!def?.fill;
  const badgeFor = (d: DomainDef) => (d.badge ? badges[d.key] : undefined);
  // Lock the shell to a real pixel viewport height (RN-web drops '100dvh'), so the
  // content area can divide that height instead of growing the page.
  const { height: winH, width: winW } = useWindowDimensions();
  const wide = !narrow && winW >= SIDEBAR_FROM;
  const [pages, pagesRef] = useSlot();
  const [title, titleRef] = useSlot();
  const [controls, controlsRef] = useSlot();
  const slots = useMemo<ShellSlots>(
    () => ({ sidebar: wide, pages, title, controls }),
    [wide, pages, title, controls],
  );
  const hasPages = domain !== 'command';
  const status = useLoadStatus();

  return (
    <ShellSlotsContext.Provider value={slots}>
      <View style={[styles.page, !narrow && { height: winH, overflow: 'hidden', minHeight: 0 }]}>
        {/* Top bar — full-bleed dark band fusing with the floating nav. DESKTOP ONLY:
          on mobile the band is gone (its gauge lives on Overview, the alerts bell
          moves to the global TopBar, and refresh is pull-to-refresh), so the screen
          gets that vertical space back. The body picks up the nav clearance below. */}
        {!narrow && (
          <LinearGradient
            colors={[CHROME_TOP, COLORS.deepNavy]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.top}
          >
            {/* The warm seam — a single hairline where the band meets the work,
              brightest at the title, fading right. */}
            <View style={styles.bandSeam} />
            <View style={styles.topInner}>
              {hasPages ? (
                <View key="page" style={styles.brandCol} ref={titleRef} />
              ) : (
                <View key="lane" style={styles.brandCol}>
                  <PageTitle title={def?.label ?? ''} blurb={def?.blurb} />
                </View>
              )}
              <View style={styles.topRight}>
                <View ref={controlsRef} />
                <LoadStatusText status={status} onRetry={onRefresh} />
                <Pressable
                  onPress={onRefresh}
                  disabled={refreshing}
                  hitSlop={8}
                  style={styles.refresh}
                  accessibilityRole="button"
                  accessibilityLabel="Refresh this page"
                >
                  {refreshing ? (
                    <ActivityIndicator size="small" color="rgba(255,255,255,0.85)" />
                  ) : (
                    <Ionicons name="refresh" size={15} color="rgba(255,255,255,0.85)" />
                  )}
                </Pressable>
                <NotificationBell alerts={alerts} />
                {overall != null && !wide && (
                  <View
                    style={styles.gauge}
                    accessible
                    accessibilityLabel={`Catalogue ${overall}% complete`}
                  >
                    <Gauge value={overall} size={46} />
                    <Text style={styles.gaugeLabel}>{'catalog\ncomplete'}</Text>
                  </View>
                )}
              </View>
            </View>
            <LoadLine active={status.state === 'loading'} />
          </LinearGradient>
        )}

        {/* Body: rail (desktop) + content, on the warm ink stage. */}
        <View style={[styles.bodyBg, !narrow && styles.minH0]}>
          <View style={[styles.body, narrow && styles.bodyNarrow, !narrow && styles.bodyFill]}>
            {!narrow && (
              <View style={[styles.rail, wide && styles.side]}>
                <View style={styles.lanes}>
                  {DOMAINS.map((d) => (
                    <Fragment key={d.key}>
                      <RailItem
                        def={d}
                        on={domain === d.key}
                        wide={wide}
                        badge={badgeFor(d)}
                        onPress={() => onDomain(d.key)}
                      />
                      {wide && hasPages && domain === d.key ? (
                        <View ref={pagesRef} style={styles.pages} accessibilityRole="tablist" />
                      ) : null}
                    </Fragment>
                  ))}
                </View>
                {wide && overall != null ? (
                  <Pressable
                    onPress={() => onDomain('catalog')}
                    accessibilityRole="button"
                    accessibilityLabel={`Catalogue ${overall}% complete. Open Catalog`}
                    style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
                      styles.sideFoot,
                      hovered && styles.railItemHover,
                    ]}
                  >
                    <Gauge value={overall} size={42} />
                    <Text style={styles.sideFootText}>{'of the catalog\nis complete'}</Text>
                  </Pressable>
                ) : null}
                {/* Seam on the rail's work-facing edge. */}
                <View style={styles.railSeam} />
              </View>
            )}

            <View
              style={[
                styles.content,
                narrow && styles.contentNarrow,
                !narrow && (fill ? styles.noScroll : styles.scrollY),
              ]}
            >
              {narrow ? (
                <View style={styles.narrowHead}>
                  <Text style={styles.brand}>{def?.label}</Text>
                  <LoadStatusText status={status} onRetry={onRefresh} />
                  <LoadLine active={status.state === 'loading'} />
                </View>
              ) : null}
              {ribbon}
              {children}
            </View>
          </View>
        </View>

        {/* Mobile bottom tab bar — all 6 lanes */}
        {narrow && (
          <View style={styles.btab}>
            {DOMAINS.map((d) => {
              const on = domain === d.key;
              const badge = badgeFor(d);
              return (
                <Pressable
                  key={d.key}
                  onPress={() => onDomain(d.key)}
                  style={styles.btabItem}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={d.label}
                >
                  <View style={[styles.btabIconWrap, on && styles.btabIconWrapOn]}>
                    <Ionicons name={d.icon} size={22} color={on ? COLORS.orange : '#fff'} />
                    {badge != null && badge > 0 && (
                      <View style={styles.btabBadge}>
                        <Text style={styles.btabBadgeText}>{badgeText(badge)}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.btabLabel, on && styles.btabLabelOn]} numberOfLines={1}>
                    {d.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </ShellSlotsContext.Provider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.deepNavy, minHeight: '100%' as unknown as number },
  // Desktop: lock the whole shell to the viewport so the header + rail stay fixed
  // and only the content area scrolls — the "app, not webpage" feel. (Mobile keeps
  // natural page scroll.)
  pageLock: { height: '100dvh' as unknown as number, minHeight: 0, overflow: 'hidden' },
  minH0: { minHeight: 0 },
  // Work tabs: the content region scrolls inside itself. Dashboard (fill) tabs:
  // no scroll — the bento divides the height and any list scrolls within a panel.
  scrollY: { minHeight: 0, overflow: 'auto', paddingBottom: 24 } as object,
  noScroll: { minHeight: 0, overflow: 'hidden' },
  top: {
    width: '100%',
    paddingTop: `calc(${TOPBAR_HEIGHT}px + env(safe-area-inset-top) + 4px)` as unknown as number,
    paddingBottom: 8,
    // Header (and its notification dropdown) must stack above the body below it.
    zIndex: 100,
  },
  topInner: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  brandCol: { flexShrink: 1, minWidth: 0 },
  brand: { ...DISPLAY.sm, color: '#fff' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 14, zIndex: 100, flexShrink: 1 },
  gauge: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gaugeLabel: { ...LABEL.xs, color: 'rgba(255,255,255,0.62)' },
  narrowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 6,
  },
  refresh: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  // The warm ink stage (deep ink + faint warm vignette) — web-only CSS string.
  bodyBg: {
    flex: 1,
    width: '100%',
    backgroundColor: COLORS.deepNavy,
    backgroundImage: CC.stage,
  } as object,
  bandSeam: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 1,
    backgroundImage: CC.seamH,
  } as object,
  railSeam: {
    position: 'absolute',
    top: '10%' as unknown as number,
    bottom: '10%' as unknown as number,
    right: -1,
    width: 1,
    backgroundImage: CC.seamV,
  } as object,
  body: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 18,
    padding: 18,
    alignItems: 'flex-start',
  },
  // Desktop: body fills the locked viewport height and stretches the rail +
  // content so the content's fill bento can divide that height (no page scroll).
  bodyFill: { flex: 1, minHeight: 0, alignItems: 'stretch' },
  // Mobile has no command band, so the body itself clears the floating TopBar.
  bodyNarrow: {
    flexDirection: 'column',
    paddingHorizontal: 12,
    paddingTop: `calc(${TOPBAR_HEIGHT}px + env(safe-area-inset-top) + 10px)` as unknown as number,
    gap: 12,
  },
  rail: {
    width: 92,
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: 16,
    paddingVertical: 10,
    gap: 4,
    alignItems: 'stretch',
    alignSelf: 'stretch',
  },
  // Wide: the rail becomes a sidebar.
  side: { width: 208, paddingHorizontal: 8 },
  lanes: { flex: 1, minHeight: 0, gap: 4, overflow: 'auto' } as object,
  sideItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minHeight: 42,
    paddingHorizontal: 11,
    borderRadius: 11,
  },
  sideLabel: { ...LABEL.lg, flex: 1, fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  // Drawn before the label in the row, sent to its end.
  sideBadge: {
    order: 1,
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.32)',
  } as object,
  pages: {
    gap: 2,
    marginLeft: 20,
    paddingLeft: 8,
    paddingBottom: 6,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.12)',
  },
  sideFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 8,
    padding: 10,
    borderRadius: 11,
  },
  sideFootText: { ...LABEL.sm, color: 'rgba(255,255,255,0.72)' },
  railItem: {
    alignItems: 'center',
    gap: 3,
    paddingVertical: 9,
    marginHorizontal: 8,
    borderRadius: 11,
  },
  railItemHover: { backgroundColor: 'rgba(255,255,255,0.08)' },
  // Jewel state for the active lane: warm gradient + bevel + bloom.
  railItemOn: {
    backgroundColor: COLORS.orange,
    backgroundImage: CC.railOn,
    boxShadow: CC.railOnShadow,
  } as object,
  railLabel: { ...LABEL.xs, color: 'rgba(255,255,255,0.72)' },
  railLabelOn: { color: '#fff' },
  railBadge: {
    position: 'absolute',
    // Beside the icon, not over it.
    top: 3,
    left: '56%',
    backgroundColor: COLORS.orange,
    borderRadius: 999,
    paddingHorizontal: 5,
    minWidth: 16,
    alignItems: 'center',
  },
  railBadgeText: { fontFamily: 'Nunito_700Bold', fontSize: 10, color: '#fff' },
  content: { flex: 1, gap: 14, minWidth: 0 },
  contentNarrow: {
    width: '100%',
    paddingBottom: `calc(env(safe-area-inset-bottom) + 84px)` as unknown as number,
  },

  // Mobile bottom tab bar (fixed)
  btab: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    flexDirection: 'row',
    backgroundColor: CHROME_TOP,
    // The seam carries to mobile: warm hairline where the bar meets the work.
    borderTopWidth: 1,
    borderTopColor: 'rgba(231,115,51,0.3)',
    paddingTop: 9,
    paddingBottom: `calc(env(safe-area-inset-bottom) + 9px)`,
    transform: 'translateZ(0)',
  } as object,
  btabItem: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 2 },
  btabIconWrap: { paddingHorizontal: 16, paddingVertical: 3, borderRadius: 999 },
  btabIconWrapOn: { backgroundColor: COLORS.orange + '22' },
  btabLabel: { fontFamily: 'Nunito_700Bold', fontSize: 11, color: 'rgba(255,255,255,0.7)' },
  btabLabelOn: { color: COLORS.orange },
  btabBadge: {
    position: 'absolute',
    top: -4,
    left: '58%',
    backgroundColor: COLORS.orange,
    borderRadius: 999,
    paddingHorizontal: 5,
    minWidth: 16,
    alignItems: 'center',
  },
  btabBadgeText: { fontFamily: 'Nunito_700Bold', fontSize: 10, color: '#fff' },
});
