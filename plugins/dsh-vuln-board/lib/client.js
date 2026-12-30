window.__ModuleLoader__.load({
  id: 'dsh-vuln-board',
  factory: (require) => {
    const module = { exports: {} };
    const exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

    const React = require('react');
    const h = React.createElement;

    const TAB_ID = 'dsh-vuln-board';
    const TAB_KIND = 'vuln-board';
    const STATE_ENDPOINT = '/api/dsh-vuln-board/state';
    const CHAIN_ENDPOINT = '/api/dsh-vuln-board/chain-status';

    const TIER_ORDER_ASC = ['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    const TIER_ORDER_DESC = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'];
    const EMPTY_ARR = [];
    const EMPTY_COUNTS = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, INFO: 0 };

    const TIER_STYLE = {
      CRITICAL: { label: 'CRITICAL · P1', short: 'CRIT', color: '#ef4444', bg: 'rgba(239,68,68,0.14)' },
      HIGH: { label: 'HIGH · P2', short: 'HIGH', color: '#f97316', bg: 'rgba(249,115,22,0.14)' },
      MEDIUM: { label: 'MEDIUM · P3', short: 'MED', color: '#eab308', bg: 'rgba(234,179,8,0.14)' },
      LOW: { label: 'LOW · P4', short: 'LOW', color: '#38bdf8', bg: 'rgba(56,189,248,0.14)' },
      INFO: { label: 'INFO / FUEL · P5', short: 'INFO', color: '#a78bfa', bg: 'rgba(167,139,250,0.14)' },
    };

    const STATUS_BADGE = {
      confirmed: { text: 'CONFIRMED', color: '#22c55e' },
      proven: { text: 'PROVEN', color: '#22c55e' },
      chain_fuel: { text: 'CHAIN FUEL', color: '#a78bfa' },
      partial: { text: 'PARTIAL', color: '#f59e0b' },
      testing: { text: 'TESTING', color: '#38bdf8' },
      open: { text: 'OPEN', color: '#94a3b8' },
    };

    const TIER_RANK = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1, INFO: 0 };

    const DEEP_HUNT_BADGE = {
      ADVANCE: { text: 'ADVANCE', color: '#22c55e', bg: 'rgba(34,197,94,0.16)' },
      HOLD: { text: 'HOLD', color: '#f59e0b', bg: 'rgba(245,158,11,0.16)' },
      ARCHIVE: { text: 'ARCHIVE', color: '#94a3b8', bg: 'rgba(148,163,184,0.14)' },
      MODEL_DECLINED: { text: 'DECLINED', color: '#ef4444', bg: 'rgba(239,68,68,0.16)' },
      REVIEWING: { text: 'REVIEWING', color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' },
      SEALED: { text: 'SEALED', color: '#a78bfa', bg: 'rgba(167,139,250,0.14)' },
      INBOX: { text: 'INBOX', color: '#cbd5e1', bg: 'rgba(203,213,225,0.10)' },
    };

    function formatDeepHuntFollowup(c) {
      const followups = Array.isArray(c?.decision?.followups) ? c.decision.followups : [];
      const lines = [
        `Follow-up cirúrgico para \`${c.caseId}\` (${c.assetId} · round ${c.round}, status: ${c.status}):`,
        ...(c.holdReason ? [`Motivo atual: ${c.holdReason}`] : []),
        '',
        'Colete APENAS a(s) evidência(s) faltante(s) abaixo na `inbox/' + c.caseId + '/` (sem dar veredito nem severidade) e rode `node bugbounty-ops/deep-hunt/cli.mjs run --case ' + c.caseId + '`:',
        ...followups.map((f, i) => `${i + 1}. ${f}`),
      ];
      return lines.join('\n').trim() + '\n';
    }

    function cleanDisplayText(str) {
      return String(str || '')
        .replace(/:undefined@undefined/gi, '')
        .replace(/@undefined/gi, '')
        .replace(/\s*·\s*undefined\b/gi, '')
        .replace(/\bundefined\s*\(/gi, '(')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }

    async function copyTextToClipboard(text) {
      const value = String(text || '');
      if (!value) return false;
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(value);
          return true;
        }
      } catch {
        // fallback to textarea selection below
      }
      try {
        if (typeof document === 'undefined' || !document.body) return false;
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        const ok = typeof document.execCommand === 'function' && document.execCommand('copy');
        document.body.removeChild(ta);
        return Boolean(ok);
      } catch {
        return false;
      }
    }

    function formatVulnsMarkdown(slug, label, items, chains) {
      const list = Array.isArray(items) ? items : EMPTY_ARR;
      const chainList = Array.isArray(chains) ? chains : EMPTY_ARR;
      const lines = [`# Vulnerabilidades — ${slug || 'alvo'} (${label} · ${list.length})`, ''];
      for (const t of TIER_ORDER_DESC) {
        const tierItems = list.filter((v) => v.tier === t);
        if (!tierItems.length) continue;
        const meta = TIER_STYLE[t] || { label: t };
        lines.push(`## ${meta.label} (${tierItems.length})`, '');
        for (const v of tierItems) {
          const title = cleanDisplayText(v.title) || v.id;
          const surface = cleanDisplayText(v.surface || v.id);
          lines.push(`- **[${v.id}]** ${title} | classe: \`${v.cls || 'unknown'}\` | status: \`${v.status || 'open'}\` | surface: \`${surface}\``);
          const summary = cleanDisplayText(v.summary);
          if (summary) lines.push(`  - Resumo: ${summary}`);
          if (Array.isArray(v.evidenceFiles) && v.evidenceFiles.length) {
            lines.push(`  - Evidência: ${v.evidenceFiles.join(', ')}`);
          }
          const linked = chainList.filter((c) => c.status !== 'refuted' && (c.fromId === v.id || c.toId === v.id));
          if (linked.length) {
            lines.push(`  - Encadeamentos: ${linked.map((c) => `${c.fromId} + ${c.toId} → ${c.escalatedTier}`).join('; ')}`);
          }
        }
        lines.push('');
      }
      return lines.join('\n').trim() + '\n';
    }

    function formatChainsMarkdown(slug, label, chainList, vulnById) {
      const list = [...(Array.isArray(chainList) ? chainList : EMPTY_ARR)].sort(
        (a, b) => (TIER_RANK[b.escalatedTier] || 0) - (TIER_RANK[a.escalatedTier] || 0)
      );
      const lines = [`# Encadeamentos — ${slug || 'alvo'} (${label} · ${list.length})`, ''];
      list.forEach((ch, idx) => {
        const vA = vulnById?.get?.(ch.fromId);
        const vB = vulnById?.get?.(ch.toId);
        const title = cleanDisplayText(ch.title) || `${ch.fromId} + ${ch.toId}`;
        lines.push(`${idx + 1}. **⚡ ${ch.fromId} + ${ch.toId} → ${ch.escalatedTier}** [\`${ch.status || 'proposed'}\`] — ${title}`);
        lines.push(`   - Nó A: ${vA ? `${vA.id} (${vA.tier}) — ${cleanDisplayText(vA.title)} [${cleanDisplayText(vA.surface || vA.id)}]` : ch.fromId}`);
        lines.push(`   - Nó B: ${vB ? `${vB.id} (${vB.tier}) — ${cleanDisplayText(vB.title)} [${cleanDisplayText(vB.surface || vB.id)}]` : ch.toId}`);
        const rationale = cleanDisplayText(ch.rationale);
        if (rationale) lines.push(`   - Hipótese: ${rationale}`);
      });
      if (list.length) {
        lines.push(
          '',
          'Valide os encadeamentos acima em ordem de prioridade com testes discriminadores e controle negativo, salve evidências em `artifacts/evidence/` e atualize `state/hypothesis-graph.json`.'
        );
      }
      return lines.join('\n').trim() + '\n';
    }

    function ChainIcon({ size = 16, className = '' }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className,
          'aria-hidden': 'true',
        },
        h('path', { d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71' }),
        h('path', { d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' })
      );
    }

    class BoardErrorBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { error: null };
      }
      static getDerivedStateFromError(error) {
        return { error };
      }
      render() {
        if (this.state.error) {
          return h(
            'div',
            { style: { padding: 14, color: '#f87171', fontSize: 12, lineHeight: 1.5 } },
            h('div', { style: { fontWeight: 700, marginBottom: 4 } }, 'Erro ao renderizar Vulns & Chains:'),
            h('div', { style: { fontFamily: 'monospace', whiteSpace: 'pre-wrap' } }, String(this.state.error?.message || this.state.error))
          );
        }
        return this.props.children;
      }
    }

    function resolveWorkspacePathForSession(ctx, sessionId) {
      try {
        const wsSnap = ctx.workspaces?.list?.getSnapshot?.();
        const wsList = Array.isArray(wsSnap?.workspaces)
          ? wsSnap.workspaces
          : Array.isArray(wsSnap?.items)
          ? wsSnap.items
          : Object.values(wsSnap?.byId || {});
        if (sessionId && wsList.length) {
          const match = wsList.find((w) => Array.isArray(w?.sessionIds) && w.sessionIds.includes(sessionId));
          if (match?.path || match?.cwd) return match.path || match.cwd;
        }
        const sessSnap = ctx.sessions?.list?.getSnapshot?.();
        const byId = sessSnap?.byId || {};
        if (sessionId && byId[sessionId]?.cwd) return byId[sessionId].cwd;
        const main = Object.values(byId).find((s) => (s?.retainedBy?.mainView ?? 0) > 0);
        if (main?.cwd) return main.cwd;
      } catch {
        // ignore store lookup race
      }
      return null;
    }

    function useWorkspaceBoard(ctx, sessionId, overrideDir = null) {
      const [wsPath, setWsPath] = React.useState(() => resolveWorkspacePathForSession(ctx, sessionId));
      const [board, setBoard] = React.useState(null);
      const [loading, setLoading] = React.useState(false);
      const [errMsg, setErrMsg] = React.useState(null);

      React.useEffect(() => {
        const syncWs = () => {
          const next = resolveWorkspacePathForSession(ctx, sessionId);
          setWsPath((prev) => (prev === next ? prev : next));
        };
        syncWs();
        const unsubWs = ctx.workspaces?.list?.subscribe?.(syncWs);
        const unsubSess = ctx.sessions?.list?.subscribe?.(syncWs);
        return () => {
          try { unsubWs?.(); } catch {}
          try { unsubSess?.(); } catch {}
        };
      }, [ctx, sessionId]);

      const refresh = React.useCallback(async (targetPath = wsPath, activeOverride = overrideDir) => {
        if (!targetPath && !activeOverride) {
          setBoard(null);
          return;
        }
        setLoading(true);
        try {
          const params = new URLSearchParams();
          if (targetPath) params.set('workspace', targetPath);
          if (sessionId) params.set('sessionId', sessionId);
          if (activeOverride) params.set('overrideDir', activeOverride);
          const res = await fetch(`${STATE_ENDPOINT}?${params.toString()}`, {
            credentials: 'same-origin',
          });
          const data = await res.json();
          if (!res.ok || !data?.ok) throw new Error(data?.error || `HTTP ${res.status}`);
          setBoard(data);
          setErrMsg(null);
        } catch (err) {
          setErrMsg(err?.message || String(err));
        } finally {
          setLoading(false);
        }
      }, [wsPath, sessionId, overrideDir]);

      React.useEffect(() => {
        refresh(wsPath, overrideDir);
        if (!wsPath && !overrideDir) return undefined;
        const timer = setInterval(() => refresh(wsPath, overrideDir), 5000);
        return () => clearInterval(timer);
      }, [wsPath, overrideDir, refresh]);

      const setChainStatus = React.useCallback(async (chain, nextStatus) => {
        if ((!wsPath && !overrideDir) || !chain) return;
        try {
          const res = await fetch(CHAIN_ENDPOINT, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({
              workspace: wsPath,
              sessionId: sessionId || null,
              overrideDir: overrideDir || null,
              chainId: chain.id,
              fromId: chain.fromId,
              toId: chain.toId,
              title: chain.title,
              escalatedTier: chain.escalatedTier,
              rationale: chain.rationale,
              status: nextStatus,
            }),
          });
          const data = await res.json();
          if (res.ok && data?.ok) setBoard(data);
        } catch (err) {
          setErrMsg(err?.message || String(err));
        }
      }, [wsPath, sessionId, overrideDir]);

      return { wsPath, board, loading, errMsg, refresh, setChainStatus };
    }

    const inject = ['slots', 'sidebarRight', 'sidebarRightTabs', 'workspaces', 'sessions'];

    function apply(ctx) {
      function VulnBoardTitle({ useTabInfo }) {
        const { tab } = useTabInfo();
        return h(
          React.Fragment,
          null,
          h(ChainIcon, { size: 15, className: 'dsh-vuln-board-title-icon' }),
          h('span', { style: { marginLeft: 6 } }, tab?.title || 'Vulns & Chains')
        );
      }

      function HeaderUtilityButton({ sessionId }) {
        const { board } = useWorkspaceBoard(ctx, sessionId);
        const counts = board?.counts || EMPTY_COUNTS;
        const chainsCount = (board?.chains || EMPTY_ARR).filter((c) => c.status !== 'refuted').length;
        const critHigh = (counts.CRITICAL || 0) + (counts.HIGH || 0);
        const lowMed = (counts.MEDIUM || 0) + (counts.LOW || 0) + (counts.INFO || 0);

        const dotColor = (counts.CRITICAL || 0) > 0
          ? '#ef4444'
          : (counts.HIGH || 0) > 0
          ? '#f97316'
          : (counts.MEDIUM || 0) > 0
          ? '#eab308'
          : chainsCount > 0
          ? '#38bdf8'
          : '#94a3b8';

        const handleOpen = React.useCallback(() => {
          try {
            const tabs = sessionId ? (ctx.sidebarRight?.tabsIn?.(sessionId) || []) : [];
            const existing = tabs.find((t) => t.kind === TAB_KIND);
            if (existing) {
              if (!ctx.sidebarRight?.isExpanded?.()) ctx.sidebarRight?.toggleExpanded?.();
              ctx.sidebarRight?.focus?.(existing.id);
              return;
            }
            if (sessionId && typeof ctx.sidebarRight?.openTabIn === 'function') {
              ctx.sidebarRight.openTabIn(sessionId, TAB_KIND, { params: { sessionId } });
            } else if (typeof ctx.sidebarRight?.openTab === 'function') {
              ctx.sidebarRight.openTab(TAB_KIND, { params: { sessionId } });
            }
          } catch (err) {
            console.error('[dsh-vuln-board] open tab error:', err);
          }
        }, [sessionId]);

        return h(
          'button',
          {
            type: 'button',
            onClick: handleOpen,
            title: 'Abrir painel lateral de Vulnerabilidades & Encadeamentos (Low → Critical)',
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: 28,
              padding: '0 10px',
              borderRadius: 999,
              border: '0.5px solid var(--dsw-alias-border-l3, rgba(148,163,184,0.3))',
              background: 'var(--dsw-alias-button-elevated-fill, rgba(255,255,255,0.05))',
              color: 'var(--dsw-alias-label-primary, inherit)',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            },
          },
          h('span', { style: { width: 7, height: 7, borderRadius: '50%', background: dotColor, display: 'inline-block' } }),
          h(
            'span',
            null,
            board?.totalVulns
              ? `Vulns ${critHigh ? `${critHigh}H+` : ''}${lowMed ? ` ${lowMed}L` : ''}${chainsCount ? ` · ${chainsCount}↗` : ''}`.trim()
              : 'Vulns & Chains'
          )
        );
      }

      function VulnBoardInner(props) {
        const tabInfo = typeof props?.useTabInfo === 'function' ? props.useTabInfo() : null;
        const effectiveSessionId = props?.sessionId || tabInfo?.tab?.params?.sessionId || null;
        const [overrideDir, setOverrideDir] = React.useState(null);
        const { wsPath, board, loading, errMsg, refresh, setChainStatus } = useWorkspaceBoard(ctx, effectiveSessionId, overrideDir);
        const [tierFilter, setTierFilter] = React.useState('ALL');
        const [ascending, setAscending] = React.useState(true);
        const [selectedChainId, setSelectedChainId] = React.useState(null);
        const [hoveredChainId, setHoveredChainId] = React.useState(null);
        const [hoveredVulnId, setHoveredVulnId] = React.useState(null);
        const [copyMenuOpen, setCopyMenuOpen] = React.useState(false);
        const [copyFeedback, setCopyFeedback] = React.useState(null);
        const [arcGeometry, setArcGeometry] = React.useState([]);

        const stackRef = React.useRef(null);
        const cardRefs = React.useRef({});
        const arcSigRef = React.useRef('');
        const copyTimerRef = React.useRef(null);

        React.useEffect(() => {
          setOverrideDir(null);
        }, [wsPath, effectiveSessionId]);

        React.useEffect(() => () => {
          if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        }, []);

        const availableEngagements = board?.availableEngagements || EMPTY_ARR;

        const vulns = board?.vulns || EMPTY_ARR;
        const chains = board?.chains || EMPTY_ARR;
        const counts = board?.counts || EMPTY_COUNTS;

        const vulnById = React.useMemo(() => new Map(vulns.map((v) => [v.id, v])), [vulns]);
        const activeChains = React.useMemo(() => chains.filter((c) => c.status !== 'refuted'), [chains]);

        const visibleVulns = React.useMemo(() => {
          if (tierFilter === 'ALL') return vulns;
          return vulns.filter((v) => v.tier === tierFilter);
        }, [vulns, tierFilter]);

        const visibleChains = React.useMemo(() => {
          if (tierFilter === 'ALL') return activeChains;
          return activeChains.filter(
            (c) =>
              c.escalatedTier === tierFilter ||
              vulnById.get(c.fromId)?.tier === tierFilter ||
              vulnById.get(c.toId)?.tier === tierFilter
          );
        }, [activeChains, tierFilter, vulnById]);

        const classBuckets = React.useMemo(() => {
          const map = new Map();
          for (const v of vulns) {
            const cls = v.cls || 'other';
            if (!map.has(cls)) map.set(cls, []);
            map.get(cls).push(v);
          }
          return [...map.entries()]
            .map(([cls, items]) => ({ cls, items }))
            .sort((a, b) => (b.items.length - a.items.length) || a.cls.localeCompare(b.cls));
        }, [vulns]);

        const chainTierBuckets = React.useMemo(() => {
          return TIER_ORDER_DESC
            .map((tier) => ({ tier, items: activeChains.filter((c) => c.escalatedTier === tier) }))
            .filter((g) => g.items.length > 0);
        }, [activeChains]);

        const chainStatusBuckets = React.useMemo(() => {
          const defs = [
            { status: 'proposed', label: 'Propostos' },
            { status: 'testing', label: 'Testando' },
            { status: 'confirmed', label: 'Validados' },
            { status: 'refuted', label: 'Refutados' },
          ];
          return defs
            .map((d) => ({ ...d, items: chains.filter((c) => c.status === d.status) }))
            .filter((g) => g.items.length > 0);
        }, [chains]);

        const tierOrder = ascending ? TIER_ORDER_ASC : TIER_ORDER_DESC;
        const grouped = React.useMemo(() => {
          return tierOrder
            .map((t) => ({ tier: t, items: visibleVulns.filter((v) => v.tier === t) }))
            .filter((g) => g.items.length > 0);
        }, [visibleVulns, tierOrder]);

        const selectedChain = React.useMemo(() => {
          if (!chains.length) return null;
          return chains.find((c) => c.id === selectedChainId) || chains[0];
        }, [chains, selectedChainId]);

        const activeChain = React.useMemo(() => {
          if (hoveredChainId) return chains.find((c) => c.id === hoveredChainId) || null;
          return selectedChain;
        }, [chains, hoveredChainId, selectedChain]);

        const activeEndpoints = React.useMemo(() => {
          const ids = new Set();
          if (hoveredVulnId) ids.add(hoveredVulnId);
          if (activeChain) {
            ids.add(activeChain.fromId);
            ids.add(activeChain.toId);
          }
          if (hoveredVulnId) {
            for (const ch of chains) {
              if (ch.fromId === hoveredVulnId || ch.toId === hoveredVulnId) {
                ids.add(ch.fromId);
                ids.add(ch.toId);
              }
            }
          }
          return ids;
        }, [hoveredVulnId, activeChain, chains]);

        const measureArcs = React.useCallback(() => {
          const container = stackRef.current;
          if (!container || !chains.length) {
            if (arcSigRef.current !== '') {
              arcSigRef.current = '';
              setArcGeometry(EMPTY_ARR);
            }
            return;
          }
          const box = container.getBoundingClientRect();
          const gutterRight = box.width - 8;
          const computed = [];
          chains.forEach((ch, idx) => {
            const elA = cardRefs.current[ch.fromId];
            const elB = cardRefs.current[ch.toId];
            if (!elA || !elB) return;
            const rA = elA.getBoundingClientRect();
            const rB = elB.getBoundingClientRect();
            const x1 = Math.max(40, rA.right - box.left);
            const y1 = rA.top - box.top + rA.height / 2;
            const x2 = Math.max(40, rB.right - box.left);
            const y2 = rB.top - box.top + rB.height / 2;
            const lane = (idx % 4) * 14 + 18;
            const cx = Math.min(gutterRight - 4, Math.max(x1, x2) + lane);
            const d = `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;
            const midX = cx - 4;
            const midY = (y1 + y2) / 2;
            computed.push({ chain: ch, x1, y1, x2, y2, midX, midY, d });
          });
          const sig = computed
            .map((a) => `${a.chain.id}:${Math.round(a.x1)},${Math.round(a.y1)},${Math.round(a.x2)},${Math.round(a.y2)}`)
            .join('|');
          if (sig !== arcSigRef.current) {
            arcSigRef.current = sig;
            setArcGeometry(computed);
          }
        }, [chains]);

        React.useLayoutEffect(() => {
          measureArcs();
          const el = stackRef.current;
          if (!el || typeof ResizeObserver === 'undefined') return undefined;
          let rafId = null;
          const ro = new ResizeObserver(() => {
            if (rafId !== null) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => measureArcs());
          });
          ro.observe(el);
          return () => {
            if (rafId !== null) cancelAnimationFrame(rafId);
            ro.disconnect();
          };
        }, [measureArcs, grouped]);

        const triggerCopy = React.useCallback((key, text, feedbackLabel) => {
          copyTextToClipboard(text).then((ok) => {
            if (!ok) return;
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
            setCopyFeedback({ key, label: feedbackLabel || key });
            copyTimerRef.current = setTimeout(() => {
              setCopyFeedback((prev) => (prev?.key === key ? null : prev));
            }, 1800);
          });
        }, []);

        const handleCopyPrompt = React.useCallback((chain) => {
          if (!chain?.validatePrompt) return;
          triggerCopy(chain.id, chain.validatePrompt, `Prompt ${chain.fromId} + ${chain.toId}`);
        }, [triggerCopy]);

        return h(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              flex: '1 1 auto',
              width: '100%',
              height: '100%',
              minHeight: 0,
              overflow: 'hidden',
              fontSize: 12.5,
              color: 'var(--dsw-alias-label-primary, #e2e8f0)',
            },
          },
          // Header controls
          h(
            'div',
            {
              style: {
                padding: '10px 12px',
                borderBottom: '1px solid var(--dsw-alias-border-l3, rgba(148,163,184,0.18))',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                flexShrink: 0,
              },
            },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: '1 1 auto' } },
                h(
                  'div',
                  { style: { fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                  board?.slug ? `Alvo: ${board.slug}` : 'Vuln & Chaining Board'
                ),
                availableEngagements.length > 0
                  ? h(
                      'select',
                      {
                        value: overrideDir || '',
                        onChange: (e) => setOverrideDir(e.target.value || null),
                        title: 'Trocar manualmente o alvo exibido neste painel',
                        style: {
                          maxWidth: 145,
                          padding: '2px 5px',
                          borderRadius: 6,
                          border: '0.5px solid rgba(148,163,184,0.32)',
                          background: 'rgba(15,23,42,0.85)',
                          color: 'inherit',
                          fontSize: 11,
                          cursor: 'pointer',
                        },
                      },
                      h('option', { value: '' }, `Auto (${board?.slug || 'sessão'})`),
                      ...availableEngagements.map((eng) =>
                        h('option', { key: eng.path, value: eng.path }, eng.slug)
                      )
                    )
                  : null
              ),
              h(
                'div',
                { style: { display: 'flex', gap: 4, flexShrink: 0 } },
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: () => setAscending((v) => !v),
                    title: 'Alternar ordem Low → Critical / Critical → Low',
                    style: {
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: '0.5px solid rgba(148,163,184,0.3)',
                      background: 'rgba(255,255,255,0.04)',
                      color: 'inherit',
                      fontSize: 11,
                      cursor: 'pointer',
                    },
                  },
                  ascending ? '↑ Low→Crit' : '↓ Crit→Low'
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: () => refresh(wsPath, overrideDir),
                    disabled: loading,
                    style: {
                      padding: '3px 8px',
                      borderRadius: 6,
                      border: '0.5px solid rgba(148,163,184,0.3)',
                      background: 'rgba(255,255,255,0.04)',
                      color: 'inherit',
                      fontSize: 11,
                      cursor: 'pointer',
                    },
                  },
                  loading ? '…' : '↻'
                )
              )
            ),
            // Filter chips
            h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
              h(
                'button',
                {
                  type: 'button',
                  onClick: () => setTierFilter('ALL'),
                  style: {
                    padding: '2px 7px',
                    borderRadius: 999,
                    fontSize: 11,
                    cursor: 'pointer',
                    border: tierFilter === 'ALL' ? '1px solid #38bdf8' : '0.5px solid rgba(148,163,184,0.25)',
                    background: tierFilter === 'ALL' ? 'rgba(56,189,248,0.16)' : 'transparent',
                    color: 'inherit',
                  },
                },
                `Todas (${board?.totalVulns || 0})`
              ),
              ...tierOrder.map((t) => {
                const meta = TIER_STYLE[t];
                const active = tierFilter === t;
                return h(
                  'button',
                  {
                    key: t,
                    type: 'button',
                    onClick: () => setTierFilter(active ? 'ALL' : t),
                    style: {
                      padding: '2px 7px',
                      borderRadius: 999,
                      fontSize: 11,
                      cursor: 'pointer',
                      border: active ? `1px solid ${meta.color}` : '0.5px solid rgba(148,163,184,0.25)',
                      background: active ? meta.bg : 'transparent',
                      color: counts[t] > 0 ? meta.color : 'rgba(148,163,184,0.55)',
                      fontWeight: counts[t] > 0 ? 600 : 400,
                    },
                  },
                  `${meta.short} ${counts[t] || 0}`
                );
              })
            ),
            // Quick-copy action bar + expandable "Por tipo" drawer
            h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' } },
              h(
                'button',
                {
                  type: 'button',
                  disabled: visibleVulns.length === 0,
                  onClick: () => {
                    const lbl = tierFilter === 'ALL' ? 'Todas' : (TIER_STYLE[tierFilter]?.label || tierFilter);
                    triggerCopy(
                      'quick-vulns',
                      formatVulnsMarkdown(board?.slug, lbl, visibleVulns, activeChains),
                      `Vulns (${lbl} · ${visibleVulns.length})`
                    );
                  },
                  title: 'Copiar todas as vulnerabilidades do filtro atual em Markdown',
                  style: {
                    padding: '3px 8px',
                    borderRadius: 6,
                    border: '0.5px solid rgba(56,189,248,0.45)',
                    background: copyFeedback?.key === 'quick-vulns' ? 'rgba(34,197,94,0.2)' : 'rgba(56,189,248,0.12)',
                    color: copyFeedback?.key === 'quick-vulns' ? '#86efac' : '#7dd3fc',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: visibleVulns.length === 0 ? 'not-allowed' : 'pointer',
                    opacity: visibleVulns.length === 0 ? 0.45 : 1,
                  },
                },
                copyFeedback?.key === 'quick-vulns'
                  ? '✓ Copiado!'
                  : `Copiar Vulns (${tierFilter === 'ALL' ? `Todas · ${visibleVulns.length}` : `${TIER_STYLE[tierFilter].short} · ${visibleVulns.length}`})`
              ),
              h(
                'button',
                {
                  type: 'button',
                  disabled: visibleChains.length === 0,
                  onClick: () => {
                    const lbl = tierFilter === 'ALL' ? 'Ativos' : (TIER_STYLE[tierFilter]?.short || tierFilter);
                    triggerCopy(
                      'quick-chains',
                      formatChainsMarkdown(board?.slug, lbl, visibleChains, vulnById),
                      `Chains (${lbl} · ${visibleChains.length})`
                    );
                  },
                  title: 'Copiar todos os encadeamentos do filtro atual em Markdown',
                  style: {
                    padding: '3px 8px',
                    borderRadius: 6,
                    border: '0.5px solid rgba(249,115,22,0.45)',
                    background: copyFeedback?.key === 'quick-chains' ? 'rgba(34,197,94,0.2)' : 'rgba(249,115,22,0.12)',
                    color: copyFeedback?.key === 'quick-chains' ? '#86efac' : '#fdba74',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: visibleChains.length === 0 ? 'not-allowed' : 'pointer',
                    opacity: visibleChains.length === 0 ? 0.45 : 1,
                  },
                },
                copyFeedback?.key === 'quick-chains'
                  ? '✓ Copiado!'
                  : `⚡ Copiar Chains (${tierFilter === 'ALL' ? activeChains.length : `${TIER_STYLE[tierFilter].short} · ${visibleChains.length}`})`
              ),
              h(
                'button',
                {
                  type: 'button',
                  disabled: vulns.length === 0 && chains.length === 0,
                  onClick: () => setCopyMenuOpen((v) => !v),
                  title: 'Abrir opções de cópia por severidade, classe ou status do encadeamento',
                  style: {
                    marginLeft: 'auto',
                    padding: '3px 8px',
                    borderRadius: 6,
                    border: copyMenuOpen ? '1px solid rgba(167,139,250,0.65)' : '0.5px solid rgba(148,163,184,0.3)',
                    background: copyMenuOpen ? 'rgba(167,139,250,0.16)' : 'rgba(255,255,255,0.04)',
                    color: copyMenuOpen ? '#ddd6fe' : 'inherit',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: vulns.length === 0 && chains.length === 0 ? 'not-allowed' : 'pointer',
                    opacity: vulns.length === 0 && chains.length === 0 ? 0.45 : 1,
                  },
                },
                copyMenuOpen ? 'Por tipo ▴' : 'Por tipo ▾'
              )
            ),
            copyMenuOpen
              ? h(
                  'div',
                  {
                    style: {
                      background: 'rgba(15,23,42,0.72)',
                      border: '0.5px solid rgba(148,163,184,0.28)',
                      borderRadius: 8,
                      padding: '8px 9px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                    },
                  },
                  copyFeedback
                    ? h(
                        'div',
                        { style: { fontSize: 11, color: '#86efac', fontWeight: 600 } },
                        `✓ Copiado: ${copyFeedback.label}`
                      )
                    : null,
                  vulns.length > 0
                    ? h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
                        h('div', { style: { fontSize: 10, fontWeight: 700, opacity: 0.72, textTransform: 'uppercase' } }, 'Vulns por Severidade'),
                        h(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
                          h(
                            'button',
                            {
                              type: 'button',
                              onClick: () => triggerCopy('menu-v-all', formatVulnsMarkdown(board?.slug, 'Todas', vulns, activeChains), `Vulns · Todas (${vulns.length})`),
                              style: {
                                padding: '2px 7px',
                                borderRadius: 6,
                                fontSize: 10.5,
                                cursor: 'pointer',
                                border: '0.5px solid rgba(56,189,248,0.45)',
                                background: copyFeedback?.key === 'menu-v-all' ? 'rgba(34,197,94,0.2)' : 'rgba(56,189,248,0.12)',
                                color: copyFeedback?.key === 'menu-v-all' ? '#86efac' : '#e2e8f0',
                              },
                            },
                            copyFeedback?.key === 'menu-v-all' ? '✓ Todas' : `Todas (${vulns.length})`
                          ),
                          ...TIER_ORDER_DESC.filter((t) => (counts[t] || 0) > 0).map((t) => {
                            const meta = TIER_STYLE[t];
                            const tierItems = vulns.filter((v) => v.tier === t);
                            const keyId = `menu-v-${t}`;
                            const isCopied = copyFeedback?.key === keyId;
                            return h(
                              'button',
                              {
                                key: t,
                                type: 'button',
                                onClick: () => triggerCopy(keyId, formatVulnsMarkdown(board?.slug, meta.label, tierItems, activeChains), `Vulns · ${meta.short} (${tierItems.length})`),
                                style: {
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  fontSize: 10.5,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  border: `0.5px solid ${meta.color}`,
                                  background: isCopied ? 'rgba(34,197,94,0.2)' : meta.bg,
                                  color: isCopied ? '#86efac' : meta.color,
                                },
                              },
                              isCopied ? `✓ ${meta.short}` : `${meta.short} (${tierItems.length})`
                            );
                          })
                        )
                      )
                    : null,
                  classBuckets.length > 0
                    ? h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
                        h('div', { style: { fontSize: 10, fontWeight: 700, opacity: 0.72, textTransform: 'uppercase' } }, 'Vulns por Classe'),
                        h(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
                          ...classBuckets.map(({ cls, items }) => {
                            const keyId = `menu-cls-${cls}`;
                            const isCopied = copyFeedback?.key === keyId;
                            return h(
                              'button',
                              {
                                key: cls,
                                type: 'button',
                                onClick: () => triggerCopy(keyId, formatVulnsMarkdown(board?.slug, `Classe: ${cls}`, items, activeChains), `Classe ${cls} (${items.length})`),
                                style: {
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  fontSize: 10.5,
                                  cursor: 'pointer',
                                  border: '0.5px solid rgba(167,139,250,0.4)',
                                  background: isCopied ? 'rgba(34,197,94,0.2)' : 'rgba(167,139,250,0.12)',
                                  color: isCopied ? '#86efac' : '#ddd6fe',
                                },
                              },
                              isCopied ? `✓ ${cls}` : `${cls} (${items.length})`
                            );
                          })
                        )
                      )
                    : null,
                  chains.length > 0
                    ? h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
                        h('div', { style: { fontSize: 10, fontWeight: 700, opacity: 0.72, textTransform: 'uppercase' } }, 'Encadeamentos por Alvo / Status'),
                        h(
                          'div',
                          { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
                          activeChains.length > 0
                            ? h(
                                'button',
                                {
                                  type: 'button',
                                  onClick: () => triggerCopy('menu-c-all', formatChainsMarkdown(board?.slug, 'Todos ativos', activeChains, vulnById), `Chains ativos (${activeChains.length})`),
                                  style: {
                                    padding: '2px 7px',
                                    borderRadius: 6,
                                    fontSize: 10.5,
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    border: '0.5px solid rgba(249,115,22,0.45)',
                                    background: copyFeedback?.key === 'menu-c-all' ? 'rgba(34,197,94,0.2)' : 'rgba(249,115,22,0.12)',
                                    color: copyFeedback?.key === 'menu-c-all' ? '#86efac' : '#fdba74',
                                  },
                                },
                                copyFeedback?.key === 'menu-c-all' ? '✓ Ativos' : `Todos ativos (${activeChains.length})`
                              )
                            : null,
                          ...chainTierBuckets.map(({ tier, items }) => {
                            const meta = TIER_STYLE[tier] || TIER_STYLE.HIGH;
                            const keyId = `menu-ctier-${tier}`;
                            const isCopied = copyFeedback?.key === keyId;
                            return h(
                              'button',
                              {
                                key: tier,
                                type: 'button',
                                onClick: () => triggerCopy(keyId, formatChainsMarkdown(board?.slug, `Alvo ${meta.short}`, items, vulnById), `Chains → ${meta.short} (${items.length})`),
                                style: {
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  fontSize: 10.5,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  border: `0.5px solid ${meta.color}`,
                                  background: isCopied ? 'rgba(34,197,94,0.2)' : meta.bg,
                                  color: isCopied ? '#86efac' : meta.color,
                                },
                              },
                              isCopied ? `✓ → ${meta.short}` : `→ ${meta.short} (${items.length})`
                            );
                          }),
                          ...chainStatusBuckets.map(({ status, label, items }) => {
                            const keyId = `menu-cst-${status}`;
                            const isCopied = copyFeedback?.key === keyId;
                            return h(
                              'button',
                              {
                                key: status,
                                type: 'button',
                                onClick: () => triggerCopy(keyId, formatChainsMarkdown(board?.slug, `Status: ${label}`, items, vulnById), `Chains ${label} (${items.length})`),
                                style: {
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  fontSize: 10.5,
                                  cursor: 'pointer',
                                  border: '0.5px solid rgba(148,163,184,0.35)',
                                  background: isCopied ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.05)',
                                  color: isCopied ? '#86efac' : '#cbd5e1',
                                },
                              },
                              isCopied ? `✓ ${label}` : `${label} (${items.length})`
                            );
                          })
                        )
                      )
                    : null
                )
              : null,
            errMsg ? h('div', { style: { color: '#f87171', fontSize: 11 } }, errMsg) : null
          ),

          // Main scrollable body
          h(
            'div',
            { style: { flex: '1 1 auto', overflowY: 'auto', overflowX: 'hidden', padding: '10px 10px 12px 12px', minHeight: 0 } },
            // Deep Hunt Zone 2 read-only mirror section (rendered whenever board-snapshot.json has assets/cases)
            board?.deepHunt && ((board.deepHunt.assets || EMPTY_ARR).length > 0 || (board.deepHunt.cases || EMPTY_ARR).length > 0)
              ? h(
                  'div',
                  {
                    style: {
                      marginBottom: 12,
                      padding: '8px 9px',
                      borderRadius: 9,
                      border: '0.5px solid rgba(56,189,248,0.32)',
                      background: 'rgba(15,23,42,0.48)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                    },
                  },
                  h(
                    'div',
                    { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
                    h('span', { style: { fontSize: 11, fontWeight: 700, color: '#7dd3fc', letterSpacing: 0.3 } }, 'DEEP HUNT · ZONA 2 (READ-ONLY)'),
                    h(
                      'span',
                      { style: { fontSize: 10, color: 'rgba(226,232,240,0.72)' } },
                      `ADV ${board.deepHunt.counts?.ADVANCE || 0} · HOLD ${board.deepHunt.counts?.HOLD || 0} · ARCH ${board.deepHunt.counts?.ARCHIVE || 0}`
                    )
                  ),
                  ...(board.deepHunt.assets || EMPTY_ARR).map((a) => {
                    const ex = a.exhaustion || {};
                    const exhausted = a.status === 'EXHAUSTED' || ex.exhausted;
                    return h(
                      'div',
                      {
                        key: a.assetId,
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                          fontSize: 10.5,
                          padding: '3px 6px',
                          borderRadius: 6,
                          background: exhausted ? 'rgba(239,68,68,0.14)' : 'rgba(255,255,255,0.035)',
                        },
                      },
                      h('span', { style: { fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, a.asset || a.assetId),
                      h(
                        'span',
                        { style: { flexShrink: 0, fontWeight: 700, color: exhausted ? '#fca5a5' : '#93c5fd' } },
                        exhausted
                          ? `SWITCH_PROGRAM (${ex.cleanRoundsUsed || 0}/${ex.maxRounds || 4})`
                          : `Round ${ex.cleanRoundsUsed || 0}/${ex.maxRounds || 4}`
                      )
                    );
                  }),
                  ...(board.deepHunt.cases || EMPTY_ARR).map((c) => {
                    const badge = DEEP_HUNT_BADGE[String(c.status || 'INBOX').toUpperCase()] || DEEP_HUNT_BADGE.INBOX;
                    const revs = Array.isArray(c.reviews) ? c.reviews : EMPTY_ARR;
                    const followups = Array.isArray(c.decision?.followups) ? c.decision.followups : EMPTY_ARR;
                    const copyKey = `dh-fu-${c.caseId}`;
                    return h(
                      'div',
                      {
                        key: c.caseId,
                        style: {
                          padding: '6px 8px',
                          borderRadius: 7,
                          borderLeft: `3px solid ${badge.color}`,
                          borderTop: '0.5px solid rgba(148,163,184,0.18)',
                          borderRight: '0.5px solid rgba(148,163,184,0.18)',
                          borderBottom: '0.5px solid rgba(148,163,184,0.18)',
                          background: 'rgba(255,255,255,0.03)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        },
                      },
                      h(
                        'div',
                        { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
                        h('span', { style: { fontSize: 11.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, `${c.caseId} · v${String(c.latestVersion || 0).padStart(4, '0')}`),
                        h('span', { style: { fontSize: 9.5, fontWeight: 700, padding: '1px 6px', borderRadius: 999, color: badge.color, background: badge.bg, flexShrink: 0 } }, badge.text)
                      ),
                      revs.length > 0
                        ? h(
                            'div',
                            { style: { fontSize: 10, color: 'rgba(226,232,240,0.75)' } },
                            revs
                              .map((r) => {
                                const tag = r.slot === 'reviewer_a' ? 'A' : 'B';
                                const val = r.status === 'VALID' ? `${r.verdict}/${r.impactTier}` : r.status;
                                const sec = Number.isFinite(r.durationMs) ? ` ${(r.durationMs / 1000).toFixed(0)}s` : '';
                                return `${tag}(${r.actualModel || r.requestedModel}): ${val}${sec}`;
                              })
                              .join(' · ')
                          )
                        : null,
                      c.holdReason
                        ? h('div', { style: { fontSize: 10.5, color: '#fde68a', lineHeight: 1.3 } }, c.holdReason)
                        : null,
                      c.status === 'HOLD' && followups.length > 0
                        ? h(
                            'div',
                            { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 1 } },
                            h('span', { style: { fontSize: 10, opacity: 0.78 } }, `${followups.length} lacuna(s) objetiva(s)`),
                            h(
                              'button',
                              {
                                type: 'button',
                                onClick: () => triggerCopy(copyKey, formatDeepHuntFollowup(c), `Follow-up ${c.caseId}`),
                                style: {
                                  padding: '2px 7px',
                                  borderRadius: 5,
                                  border: '0.5px solid rgba(245,158,11,0.55)',
                                  background: copyFeedback?.key === copyKey ? 'rgba(34,197,94,0.2)' : 'rgba(245,158,11,0.14)',
                                  color: copyFeedback?.key === copyKey ? '#86efac' : '#fde68a',
                                  fontSize: 10,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                },
                              },
                              copyFeedback?.key === copyKey ? '✓ Copiado' : 'Copiar Follow-up'
                            )
                          )
                        : null
                    );
                  })
                )
              : null,
            vulns.length === 0 && !(board?.deepHunt && ((board.deepHunt.assets || EMPTY_ARR).length > 0 || (board.deepHunt.cases || EMPTY_ARR).length > 0))
              ? h(
                  'div',
                  {
                    style: {
                      padding: 16,
                      borderRadius: 10,
                      border: '1px dashed rgba(148,163,184,0.25)',
                      color: 'rgba(148,163,184,0.85)',
                      lineHeight: 1.5,
                    },
                  },
                  h('div', { style: { fontWeight: 600, marginBottom: 4, color: 'inherit' } }, 'Nenhuma vulnerabilidade ou primitiva registrada ainda'),
                  h(
                    'div',
                    { style: { fontSize: 11.5 } },
                    'Conforme o DSH confirmar achados ou primitivas chain_fuel em state/hypothesis-graph.json, findings.jsonl ou hypotheses.md, eles aparecem aqui agrupados de Low → Critical com linhas automáticas ligando caminhos de encadeamento.'
                  )
                )
              : h(
                  'div',
                  {
                    ref: stackRef,
                    style: { position: 'relative', paddingRight: chains.length ? 82 : 2, minHeight: 120 },
                  },
                  chains.length > 0
                    ? h(
                        'svg',
                        {
                          style: {
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            pointerEvents: 'none',
                            overflow: 'visible',
                            zIndex: 2,
                          },
                        },
                        ...arcGeometry.map(({ chain, x1, y1, x2, y2, midX, midY, d }) => {
                          const meta = TIER_STYLE[chain.escalatedTier] || TIER_STYLE.HIGH;
                          const isActive = activeChain?.id === chain.id;
                          const isConfirmed = chain.status === 'confirmed';
                          const isRefuted = chain.status === 'refuted';
                          const strokeColor = isRefuted ? 'rgba(148,163,184,0.35)' : meta.color;
                          return h(
                            'g',
                            {
                              key: chain.id,
                              style: { pointerEvents: 'auto', cursor: 'pointer' },
                              onMouseEnter: () => setHoveredChainId(chain.id),
                              onMouseLeave: () => setHoveredChainId(null),
                              onClick: () => setSelectedChainId(chain.id),
                            },
                            h('path', { d, fill: 'none', stroke: 'transparent', strokeWidth: 14 }),
                            h('path', {
                              d,
                              fill: 'none',
                              stroke: strokeColor,
                              strokeWidth: isActive ? 2.6 : 1.75,
                              strokeDasharray: isConfirmed ? undefined : '5 3',
                              opacity: isRefuted ? 0.35 : isActive ? 1 : 0.78,
                            }),
                            h('circle', { cx: x1, cy: y1, r: isActive ? 4 : 3, fill: strokeColor }),
                            h('circle', { cx: x2, cy: y2, r: isActive ? 4 : 3, fill: strokeColor }),
                            h('rect', {
                              x: midX - 24,
                              y: midY - 9,
                              width: 48,
                              height: 18,
                              rx: 9,
                              fill: '#0f172a',
                              stroke: strokeColor,
                              strokeWidth: isActive ? 1.5 : 1,
                            }),
                            h(
                              'text',
                              {
                                x: midX,
                                y: midY + 3.5,
                                textAnchor: 'middle',
                                fontSize: 9.5,
                                fontWeight: 700,
                                fill: strokeColor,
                              },
                              `⚡${meta.short}`
                            )
                          );
                        })
                      )
                    : null,
                  ...grouped.map(({ tier, items }) => {
                    const meta = TIER_STYLE[tier];
                    return h(
                      'div',
                      { key: tier, style: { marginBottom: 14, position: 'relative', zIndex: 3 } },
                      h(
                        'div',
                        {
                          style: {
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            marginBottom: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            letterSpacing: 0.4,
                            color: meta.color,
                          },
                        },
                        h('span', { style: { width: 8, height: 8, borderRadius: 2, background: meta.color } }),
                        h('span', null, `${meta.label} (${items.length})`),
                        h(
                          'button',
                          {
                            type: 'button',
                            onClick: (e) => {
                              e.stopPropagation();
                              triggerCopy(
                                `tier-${tier}`,
                                formatVulnsMarkdown(board?.slug, meta.label, items, activeChains),
                                `Vulns · ${meta.short} (${items.length})`
                              );
                            },
                            title: `Copiar todas as vulnerabilidades ${meta.label}`,
                            style: {
                              marginLeft: 'auto',
                              padding: '1px 7px',
                              borderRadius: 5,
                              border: `0.5px solid ${meta.color}`,
                              background: copyFeedback?.key === `tier-${tier}` ? 'rgba(34,197,94,0.2)' : 'rgba(255,255,255,0.04)',
                              color: copyFeedback?.key === `tier-${tier}` ? '#86efac' : meta.color,
                              fontSize: 10,
                              fontWeight: 600,
                              cursor: 'pointer',
                            },
                          },
                          copyFeedback?.key === `tier-${tier}` ? '✓ Copiado' : 'Copiar'
                        )
                      ),
                      h(
                        'div',
                        { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                        ...items.map((v) => {
                          const linkedCount = chains.filter((c) => c.fromId === v.id || c.toId === v.id).length;
                          const highlighted = activeEndpoints.size === 0 || activeEndpoints.has(v.id);
                          const st = STATUS_BADGE[v.status] || { text: String(v.status || '').toUpperCase(), color: '#94a3b8' };
                          return h(
                            'div',
                            {
                              key: v.id,
                              ref: (el) => {
                                if (el) cardRefs.current[v.id] = el;
                                else delete cardRefs.current[v.id];
                              },
                              onMouseEnter: () => setHoveredVulnId(v.id),
                              onMouseLeave: () => setHoveredVulnId(null),
                              onClick: () => {
                                const match = chains.find((c) => c.fromId === v.id || c.toId === v.id);
                                if (match) setSelectedChainId(match.id);
                              },
                              style: {
                                padding: '7px 9px',
                                borderRadius: 8,
                                borderLeft: `3px solid ${meta.color}`,
                                borderTop: '0.5px solid rgba(148,163,184,0.18)',
                                borderRight: '0.5px solid rgba(148,163,184,0.18)',
                                borderBottom: '0.5px solid rgba(148,163,184,0.18)',
                                background: highlighted ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.015)',
                                opacity: highlighted ? 1 : 0.45,
                                transition: 'opacity 120ms ease, background 120ms ease',
                                cursor: linkedCount > 0 ? 'pointer' : 'default',
                              },
                            },
                            h(
                              'div',
                              { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
                              h(
                                'span',
                                { style: { fontWeight: 600, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                                `${v.id} · ${cleanDisplayText(v.title)}`
                              ),
                              h('span', { style: { fontSize: 9.5, fontWeight: 700, color: st.color, flexShrink: 0 } }, st.text)
                            ),
                            v.summary
                              ? h(
                                  'div',
                                  {
                                    style: {
                                      marginTop: 3,
                                      fontSize: 11,
                                      color: 'rgba(226,232,240,0.72)',
                                      lineHeight: 1.35,
                                      display: '-webkit-box',
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: 'vertical',
                                      overflow: 'hidden',
                                    },
                                  },
                                  v.summary
                                )
                              : null,
                            linkedCount > 0
                              ? h('div', { style: { marginTop: 4, fontSize: 10, color: '#38bdf8', fontWeight: 600 } }, `${linkedCount} caminho(s) de encadeamento →`)
                              : null
                          );
                        })
                      )
                    );
                  })
                )
          ),

          // Chain Validation Drawer
          selectedChain
            ? h(
                'div',
                {
                  style: {
                    borderTop: '1px solid rgba(148,163,184,0.22)',
                    padding: '9px 12px',
                    background: 'rgba(15,23,42,0.55)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    flexShrink: 0,
                  },
                },
                h(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
                  h(
                    'span',
                    { style: { fontWeight: 700, fontSize: 11.5, color: (TIER_STYLE[selectedChain.escalatedTier] || TIER_STYLE.HIGH).color } },
                    `⚡ ${selectedChain.fromId} + ${selectedChain.toId} → ${selectedChain.escalatedTier}`
                  ),
                  h('span', { style: { fontSize: 10, opacity: 0.75, textTransform: 'uppercase' } }, selectedChain.status)
                ),
                h('div', { style: { fontSize: 11.5, fontWeight: 600 } }, cleanDisplayText(selectedChain.title)),
                h('div', { style: { fontSize: 11, color: 'rgba(226,232,240,0.78)', lineHeight: 1.35 } }, cleanDisplayText(selectedChain.rationale)),
                h(
                  'div',
                  { style: { display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 2 } },
                  h(
                    'button',
                    {
                      type: 'button',
                      onClick: () => handleCopyPrompt(selectedChain),
                      style: {
                        padding: '4px 8px',
                        borderRadius: 6,
                        border: '0.5px solid rgba(56,189,248,0.5)',
                        background: 'rgba(56,189,248,0.16)',
                        color: '#7dd3fc',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                      },
                    },
                    copyFeedback?.key === selectedChain.id ? '✓ Copiado!' : 'Copiar Prompt p/ Validar'
                  ),
                  ...['testing', 'confirmed', 'refuted'].map((st) => {
                    const label = st === 'testing' ? 'Testando' : st === 'confirmed' ? 'Validado' : 'Refutado';
                    const active = selectedChain.status === st;
                    return h(
                      'button',
                      {
                        key: st,
                        type: 'button',
                        onClick: () => setChainStatus(selectedChain, st),
                        style: {
                          padding: '4px 7px',
                          borderRadius: 6,
                          border: active ? '1px solid #22c55e' : '0.5px solid rgba(148,163,184,0.3)',
                          background: active ? 'rgba(34,197,94,0.16)' : 'rgba(255,255,255,0.04)',
                          color: 'inherit',
                          fontSize: 10.5,
                          cursor: 'pointer',
                        },
                      },
                      label
                    );
                  })
                )
              )
            : null
        );
      }

      function VulnBoardBody(props) {
        return h(BoardErrorBoundary, null, h(VulnBoardInner, props));
      }

      ctx.effect(() =>
        ctx.sidebarRightTabs.register({
          id: TAB_ID,
          kind: TAB_KIND,
          multiple: false,
          priority: 'builtin',
          title: () => 'Vulns & Chains',
          guide: [
            {
              id: 'vuln-board',
              order: 15,
              title: () => 'Vulns & Chains',
              description: () => 'Vulnerabilidades (Low → Critical) e linhas de encadeamento',
              icon: ChainIcon,
            },
          ],
        })
      );

      ctx.effect(() =>
        ctx.slots.inject('sidebar.right.pane.tab', () =>
          ctx.slots.register(
            { name: 'sidebar.right.pane.tab', key: TAB_ID, inject: (sessionId) => ({ sessionId }) },
            VulnBoardBody
          )
        )
      );

      ctx.effect(() =>
        ctx.slots.inject('sidebar.right.pane.tab.title', () =>
          ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, VulnBoardTitle)
        )
      );

      ctx.effect(() =>
        ctx.slots.inject('conversation.session.header.utilities', () =>
          ctx.slots.register(
            {
              name: 'conversation.session.header.utilities',
              id: 'dsh-vuln-board-trigger',
              order: -10,
              inject: (sessionId) => ({ sessionId }),
            },
            HeaderUtilityButton
          )
        )
      );
    }

    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  },
});
