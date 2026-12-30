window.__ModuleLoader__.load({
  id: 'dsh-hunt-live',
  factory: (require) => {
    const module = { exports: {} };
    const exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

    const React = require('react');
    const h = React.createElement;

    const TAB_ID = 'dsh-hunt-live';
    const TAB_KIND = 'hunt-live';
    const STATE_ENDPOINT = '/api/dsh-hunt-live/state';
    const STREAM_ENDPOINT = '/api/dsh-hunt-live/stream';
    const CASE_ENDPOINT = '/api/dsh-hunt-live/case';
    const ARTIFACT_ENDPOINT = '/api/dsh-hunt-live/artifact';

    const MONO = "'JetBrains Mono', 'Cascadia Code', Consolas, 'Courier New', monospace";

    const STATUS_BADGE = {
      ADVANCE: { label: 'ADVANCE', color: '#22c55e', bg: 'rgba(34,197,94,0.16)', border: 'rgba(34,197,94,0.5)' },
      HOLD: { label: 'HOLD', color: '#f59e0b', bg: 'rgba(245,158,11,0.16)', border: 'rgba(245,158,11,0.5)' },
      ARCHIVE: { label: 'ARCHIVE', color: '#94a3b8', bg: 'rgba(148,163,184,0.14)', border: 'rgba(148,163,184,0.4)' },
      MODEL_DECLINED: { label: 'DECLINED', color: '#ef4444', bg: 'rgba(239,68,68,0.16)', border: 'rgba(239,68,68,0.55)' },
      REVIEWING: { label: 'REVIEWING', color: '#38bdf8', bg: 'rgba(56,189,248,0.16)', border: 'rgba(56,189,248,0.55)' },
      SEALED: { label: 'SEALED', color: '#a78bfa', bg: 'rgba(167,139,250,0.14)', border: 'rgba(167,139,250,0.45)' },
      INBOX: { label: 'INBOX', color: '#cbd5e1', bg: 'rgba(203,213,225,0.10)', border: 'rgba(203,213,225,0.3)' },
    };

    const LIVENESS_META = {
      LIVE: { label: '● LIVE', color: '#22c55e', bg: 'rgba(34,197,94,0.16)', border: 'rgba(34,197,94,0.5)' },
      IDLE: { label: '◌ IDLE', color: '#94a3b8', bg: 'rgba(148,163,184,0.12)', border: 'rgba(148,163,184,0.32)' },
      STALE: { label: '✕ STALE', color: '#ef4444', bg: 'rgba(239,68,68,0.18)', border: 'rgba(239,68,68,0.55)' },
    };

    function fmtMmSs(ms) {
      if (!Number.isFinite(ms) || ms < 0) return '--:--';
      const sec = Math.floor(ms / 1000);
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function fmtTime(ts) {
      return String(ts || '').slice(11, 19) || '--:--:--';
    }

    async function copyToClipboard(text) {
      const val = String(text || '');
      if (!val) return false;
      try {
        if (navigator?.clipboard?.writeText) {
          await navigator.clipboard.writeText(val);
          return true;
        }
      } catch {
        // fallback below
      }
      try {
        const ta = document.createElement('textarea');
        ta.value = val;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return Boolean(ok);
      } catch {
        return false;
      }
    }

    function formatFollowupPrompt(c) {
      const followups = Array.isArray(c?.decision?.followups) ? c.decision.followups : [];
      return [
        `Follow-up cirúrgico para \`${c.caseId}\` (${c.assetId} · round ${c.round}, status: ${c.status}):`,
        ...(c.holdReason ? [`Motivo atual: ${c.holdReason}`] : []),
        '',
        `Colete APENAS a(s) evidência(s) faltante(s) abaixo na \`bugbounty-ops/deep-hunt/data/inbox/${c.caseId}/\` (sem scripts paralelos ao Astra, sem rubrica própria em context/ e sem dar severidade) e rode \`node bugbounty-ops/deep-hunt/cli.mjs run --case ${c.caseId}\`:`,
        ...followups.map((f, i) => `${i + 1}. ${f}`),
      ]
        .join('\n')
        .trim() + '\n';
    }

    function TerminalIcon({ size = 15 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        },
        h('polyline', { points: '4 17 10 11 4 5' }),
        h('line', { x1: 12, y1: 19, x2: 20, y2: 19 }),
      );
    }

    class LiveErrorBoundary extends React.Component {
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
            { style: { padding: 14, fontFamily: MONO, fontSize: 11.5, color: '#fca5a5', background: '#0a0e14' } },
            `[dsh-hunt-live] UI error: ${this.state.error.message || String(this.state.error)}`,
          );
        }
        return this.props.children;
      }
    }

    const inject = [
      '@deepseek-ai/dsh-api-workspace-controller',
      '@deepseek-ai/dsh-client-ui-workspace',
      '@deepseek-ai/dsh-client-ui-sidebar-right',
      '@deepseek-ai/dsh-client-ui-conversation',
    ];

    function apply(ctx) {
      const openLivePane = () => {
        try {
          ctx.sidebarRight?.open?.();
        } catch {
          // ignore
        }
        try {
          ctx.sidebarRightTabs?.activate?.(TAB_ID);
        } catch {
          // ignore
        }
      };

      function HeaderButton() {
        return h(
          'button',
          {
            type: 'button',
            onClick: openLivePane,
            title: 'Abrir Deep Hunt Live (fluxo dinâmico em estilo terminal)',
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '3px 9px',
              borderRadius: 6,
              border: '0.5px solid rgba(56,189,248,0.42)',
              background: 'rgba(15,23,42,0.72)',
              color: '#7dd3fc',
              fontFamily: MONO,
              fontSize: 11.5,
              fontWeight: 600,
              cursor: 'pointer',
            },
          },
          h(TerminalIcon, { size: 13 }),
          h('span', null, 'Hunt Live'),
        );
      }

      function TabTitle() {
        return h(
          'span',
          { style: { display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: MONO, fontSize: 11.5 } },
          h(TerminalIcon, { size: 13 }),
          h('span', null, 'Hunt Live'),
        );
      }

      function renderStageRail(stage, liveness, ingestStats) {
        const active = liveness === 'LIVE' ? String(stage || 'IDLE').toUpperCase() : 'IDLE';
        const steps = [
          { key: 'COLLECT', label: '① Z1 COLETA', sub: 'inbox' },
          { key: 'INGEST', alt: 'SEAL', label: '② SEAL', sub: ingestStats ? `${ingestStats.redactions || 0}red` : 'sha256' },
          { key: 'REVIEW', label: '③ Z2 BLIND', sub: 'A ∥ B' },
          { key: 'DECIDE', label: '④ DECIDE', sub: 'sqlite' },
        ];
        return h(
          'div',
          {
            style: {
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: 4,
              padding: '6px 8px',
              borderRadius: 7,
              background: 'rgba(15,23,42,0.75)',
              border: '0.5px solid rgba(148,163,184,0.2)',
            },
          },
          ...steps.map((st) => {
            const isActive = active === st.key || (st.alt && active === st.alt);
            return h(
              'div',
              {
                key: st.key,
                style: {
                  padding: '4px 5px',
                  borderRadius: 5,
                  border: isActive ? '1px solid #38bdf8' : '0.5px solid rgba(148,163,184,0.16)',
                  background: isActive ? 'rgba(56,189,248,0.16)' : 'rgba(255,255,255,0.02)',
                  textAlign: 'center',
                },
              },
              h(
                'div',
                {
                  style: {
                    fontSize: 10,
                    fontWeight: 700,
                    color: isActive ? '#7dd3fc' : '#cbd5e1',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  },
                },
                isActive ? `${st.label} ●` : st.label,
              ),
              h('div', { style: { fontSize: 9, color: isActive ? '#bae6fd' : '#64748b', marginTop: 1 } }, st.sub),
            );
          }),
        );
      }

      function renderFunnel(funnel) {
        const z1 = funnel?.z1 || { hypotheses: 0, primitives: 0, inboxLeads: 0 };
        const z2 = funnel?.z2 || { sealed: 0, reviewing: 0, advance: 0, hold: 0, archive: 0, declined: 0 };
        const cell = (lbl, val, color, highlight = false) =>
          h(
            'div',
            {
              style: {
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '3px 4px',
                borderRadius: 5,
                background: highlight ? 'rgba(34,197,94,0.14)' : 'transparent',
                border: highlight ? '0.5px solid rgba(34,197,94,0.45)' : '0.5px solid transparent',
                minWidth: 0,
              },
            },
            h('span', { style: { fontSize: 8.5, color: '#64748b', fontWeight: 700, letterSpacing: 0.3 } }, lbl),
            h('span', { style: { fontSize: 12.5, fontWeight: 700, color } }, String(val)),
          );

        return h(
          'div',
          {
            style: {
              display: 'grid',
              gridTemplateColumns: '3fr 1px 6fr',
              alignItems: 'center',
              gap: 5,
              padding: '5px 7px',
              borderRadius: 7,
              background: 'rgba(15,23,42,0.75)',
              border: '0.5px solid rgba(148,163,184,0.2)',
            },
          },
          h(
            'div',
            { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2 } },
            cell('HIP', z1.hypotheses, '#94a3b8'),
            cell('FUEL', z1.primitives, '#a78bfa'),
            cell('INBOX', z1.inboxLeads, '#cbd5e1'),
          ),
          h('div', { style: { width: 1, height: 28, background: 'rgba(56,189,248,0.4)' }, title: 'Firewall Zona 1 ┃ Zona 2' }),
          h(
            'div',
            { style: { display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 2 } },
            cell('SEL', z2.sealed, '#cbd5e1'),
            cell('REV', z2.reviewing, z2.reviewing > 0 ? '#38bdf8' : '#64748b'),
            cell('PROV', z2.advance, '#22c55e', z2.advance > 0),
            cell('HOLD', z2.hold, z2.hold > 0 ? '#f59e0b' : '#64748b'),
            cell('ARCH', z2.archive, '#94a3b8'),
            cell('DEC', z2.declined, z2.declined > 0 ? '#ef4444' : '#475569'),
          ),
        );
      }

      function renderReviewerDetailCard(title, review) {
        if (!review) {
          return h(
            'div',
            { style: { padding: 8, borderRadius: 7, border: '0.5px dashed rgba(148,163,184,0.25)', fontSize: 10.5, color: '#64748b' } },
            `${title}: sem parecer registrado nesta versão.`,
          );
        }
        const parsed = review.parsed || {};
        const vCol =
          review.verdict === 'sustentado'
            ? '#22c55e'
            : review.status === 'MODEL_DECLINED'
              ? '#ef4444'
              : review.verdict === 'abaixo_do_piso' || review.verdict === 'refutado'
                ? '#94a3b8'
                : '#f59e0b';
        return h(
          'div',
          {
            style: {
              padding: '8px 9px',
              borderRadius: 7,
              background: 'rgba(15,23,42,0.82)',
              border: '0.5px solid rgba(148,163,184,0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            },
          },
          h(
            'div',
            { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 } },
            h('span', { style: { fontWeight: 700, fontSize: 11, color: '#7dd3fc' } }, `${title} · ${review.actualModel || review.requestedModel}`),
            h(
              'span',
              { style: { fontWeight: 700, fontSize: 10.5, color: vCol } },
              `${review.status === 'VALID' ? `${review.verdict}/${review.impactTier}` : review.status} · ${fmtMmSs(review.durationMs)}`,
            ),
          ),
          parsed.policy_basis?.rule_summary
            ? h(
                'div',
                { style: { fontSize: 10, color: '#bae6fd', lineHeight: 1.35 } },
                `[policy ${parsed.policy_basis.rule_ref || '-'}] ${parsed.policy_basis.rule_summary}`,
              )
            : null,
          parsed.strongest_objection
            ? h(
                'div',
                { style: { fontSize: 10.5, color: '#fde68a', lineHeight: 1.35 } },
                `Objeção: ${parsed.strongest_objection}`,
              )
            : null,
          parsed.summary
            ? h('div', { style: { fontSize: 10, color: '#cbd5e1', lineHeight: 1.35 } }, parsed.summary)
            : null,
          Array.isArray(parsed.missing_evidence) && parsed.missing_evidence.length > 0
            ? h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: 3, marginTop: 2 } },
                ...parsed.missing_evidence.map((m, idx) =>
                  h(
                    'div',
                    { key: idx, style: { fontSize: 10, color: '#fca5a5', lineHeight: 1.3 } },
                    `• ${typeof m === 'string' ? m : `${m.fact}${m.decision_change ? ` ⇒ ${m.decision_change}` : ''}`}`,
                  ),
                ),
              )
            : null,
        );
      }

      function HuntLiveInner() {
        const [data, setData] = React.useState(null);
        const [selectedAssetId, setSelectedAssetId] = React.useState('');
        const [selectedCaseId, setSelectedCaseId] = React.useState('');
        const [selectedVersion, setSelectedVersion] = React.useState(null);
        const [caseDetail, setCaseDetail] = React.useState(null);
        const [artifactPreview, setArtifactPreview] = React.useState(null);
        const [expanded, setExpanded] = React.useState(false);
        const [streamFilter, setStreamFilter] = React.useState('ALL');
        const [paused, setPaused] = React.useState(false);
        const [copyMsg, setCopyMsg] = React.useState('');
        const [errMsg, setErrMsg] = React.useState('');
        const [nowTick, setNowTick] = React.useState(() => Date.now());

        const streamBoxRef = React.useRef(null);
        const pausedRef = React.useRef(false);
        pausedRef.current = paused;

        // 1s client-side ticker for live MM:SS slot elapsed clocks
        React.useEffect(() => {
          const t = setInterval(() => setNowTick(Date.now()), 1000);
          return () => clearInterval(t);
        }, []);

        // ESC closes expanded modal
        React.useEffect(() => {
          if (!expanded) return;
          const onKey = (e) => {
            if (e.key === 'Escape') setExpanded(false);
          };
          window.addEventListener('keydown', onKey);
          return () => window.removeEventListener('keydown', onKey);
        }, [expanded]);

        // SSE subscription + initial fetch
        React.useEffect(() => {
          let cancelled = false;
          const qs = selectedAssetId ? `?assetId=${encodeURIComponent(selectedAssetId)}` : '';

          fetch(`${STATE_ENDPOINT}${qs}`, { cache: 'no-store' })
            .then((r) => r.json())
            .then((json) => {
              if (!cancelled && json?.ok) {
                setData(json);
                setErrMsg('');
              }
            })
            .catch((e) => {
              if (!cancelled) setErrMsg(String(e?.message || e));
            });

          let es = null;
          let fallbackTimer = null;
          try {
            es = new EventSource(`${STREAM_ENDPOINT}${qs}`);
            es.addEventListener('state', (ev) => {
              if (cancelled || pausedRef.current) return;
              try {
                const parsed = JSON.parse(ev.data);
                if (parsed?.ok) {
                  setData(parsed);
                  setErrMsg('');
                }
              } catch {
                // ignore
              }
            });
            es.onerror = () => {
              // EventSource auto-reconnects; keep graceful
            };
          } catch {
            fallbackTimer = setInterval(() => {
              if (cancelled || pausedRef.current) return;
              fetch(`${STATE_ENDPOINT}${qs}`, { cache: 'no-store' })
                .then((r) => r.json())
                .then((json) => {
                  if (!cancelled && json?.ok) setData(json);
                })
                .catch(() => {});
            }, 2500);
          }

          return () => {
            cancelled = true;
            if (es) es.close();
            if (fallbackTimer) clearInterval(fallbackTimer);
          };
        }, [selectedAssetId]);

        const cases = Array.isArray(data?.cases) ? data.cases : [];
        const focusCase =
          cases.find((c) => c.caseId === selectedCaseId) ||
          (data?.liveness === 'LIVE' ? cases.find((c) => c.caseId === data?.liveStatus?.caseId) : null) ||
          cases[0] ||
          null;

        const effectiveAssetId = selectedAssetId || data?.selectedAssetId || focusCase?.assetId || '';
        const effectiveCaseId = focusCase?.caseId || '';

        // Load full case detail when expanded or when focus case/version changes
        React.useEffect(() => {
          if (!expanded || !effectiveAssetId || !effectiveCaseId) return;
          let cancelled = false;
          const vParam = selectedVersion ? `&version=${encodeURIComponent(selectedVersion)}` : '';
          fetch(
            `${CASE_ENDPOINT}?assetId=${encodeURIComponent(effectiveAssetId)}&caseId=${encodeURIComponent(effectiveCaseId)}${vParam}`,
            { cache: 'no-store' },
          )
            .then((r) => r.json())
            .then((json) => {
              if (!cancelled && json?.ok) setCaseDetail(json);
            })
            .catch(() => {});
          return () => {
            cancelled = true;
          };
        }, [expanded, effectiveAssetId, effectiveCaseId, selectedVersion, focusCase?.latestVersion, focusCase?.status]);

        // Auto-scroll live terminal when not paused
        const rawEvents = Array.isArray(data?.events) ? data.events : [];
        const filteredEvents = rawEvents.filter((ev) => {
          if (streamFilter === 'ALL') return true;
          const st = String(ev.stage || '').toUpperCase();
          if (streamFilter === 'Z2') return st === 'SLOT_A' || st === 'SLOT_B' || st === 'REVIEW' || st === 'DECIDE';
          if (streamFilter === 'DECISIONS') return st === 'DECIDE' || st === 'ASSET' || /ADVANCE|HOLD|ARCHIVE/.test(String(ev.message || ''));
          if (streamFilter === 'ERRORS') return ev.level === 'err' || ev.level === 'warn' || /FAIL|ERR|DECLINED|HOLD|TIMEOUT/.test(String(ev.message || ''));
          return true;
        });

        React.useEffect(() => {
          if (!paused && streamBoxRef.current) {
            streamBoxRef.current.scrollTop = streamBoxRef.current.scrollHeight;
          }
        }, [filteredEvents.length, paused]);

        const handleCopyFollowup = async (c) => {
          const ok = await copyToClipboard(formatFollowupPrompt(c));
          setCopyMsg(ok ? `Copiado follow-up de ${c.caseId}` : 'Falha ao copiar');
          setTimeout(() => setCopyMsg(''), 2500);
        };

        const openArtifact = async (packetFile) => {
          const ver = caseDetail?.activeVersion?.version || focusCase?.latestVersion;
          if (!effectiveAssetId || !effectiveCaseId || !ver) return;
          try {
            const res = await fetch(
              `${ARTIFACT_ENDPOINT}?assetId=${encodeURIComponent(effectiveAssetId)}&caseId=${encodeURIComponent(effectiveCaseId)}&version=${encodeURIComponent(ver)}&file=${encodeURIComponent(packetFile)}`,
              { cache: 'no-store' },
            );
            const json = await res.json();
            if (json?.ok) setArtifactPreview(json);
          } catch {
            // ignore
          }
        };

        const liveness = data?.liveness || 'IDLE';
        const liveMeta = LIVENESS_META[liveness] || LIVENESS_META.IDLE;
        const asset = data?.selectedAsset || null;
        const ex = asset?.exhaustion || {};
        const exhausted = asset?.status === 'EXHAUSTED' || ex.exhausted;
        const persistent = Boolean(ex.persistentMode) || (Number(ex.maxRounds) === 0 && asset);
        const floorTag = asset?.policy?.min_floor || 'P2';
        const maxR = Math.max(1, Number(ex.maxRounds) || 4);
        const usedR = Math.max(0, Math.min(maxR, Number(ex.cleanRoundsUsed) || 0));
        const roundBlocks = persistent
          ? `∞ R${ex.cleanRoundsUsed || 0} · meta ${floorTag}+`
          : `${'█'.repeat(usedR)}${'░'.repeat(maxR - usedR)} ${ex.cleanRoundsUsed || 0}/${maxR}`;

        const liveSlots = liveness === 'LIVE' ? data?.liveStatus?.slots || {} : {};
        const cfgSlots = data?.configuredSlots || {};
        const locks = data?.liveStatus?.locks || { parity: 'OK', noFallback: 'OK', rawLlmGuard: 'OK' };

        const renderSlotRow = (slotKey, tag) => {
          const ls = liveSlots[slotKey];
          const saved = (focusCase?.reviews || []).find((r) => r.slot === slotKey);
          const cfg = cfgSlots[slotKey] || {};
          const modelName = (ls?.model || saved?.actualModel || cfg.model || '?').replace(/-uncensored-3\.05bpw$/, ' (G4)');
          const isRunning = ls && ls.state === 'RUNNING';
          const isSkipped =
            (ls && ls.state === 'SKIPPED') ||
            (!saved && slotKey === 'reviewer_a' && String(focusCase?.decision?.reason || '').includes('Slot A quota saved'));
          const elapsed = isRunning ? fmtMmSs(nowTick - Date.parse(ls.startedAt || '')) : saved ? fmtMmSs(saved.durationMs) : '--:--';
          const rightText = isRunning
            ? `● RUN ${elapsed}`
            : isSkipped
              ? 'SKIP (cota salva)'
              : saved
                ? `${saved.status === 'VALID' ? `${saved.verdict}/${saved.impactTier}` : saved.status} ${elapsed}`
                : `idle · ${cfg.destination || ''}`;
          const rightColor = isRunning
            ? '#38bdf8'
            : isSkipped
              ? '#a78bfa'
              : saved?.verdict === 'sustentado'
                ? '#22c55e'
                : saved?.status === 'MODEL_DECLINED'
                  ? '#ef4444'
                  : saved?.verdict === 'insuficiente'
                    ? '#f59e0b'
                    : '#94a3b8';

          return h(
            'div',
            {
              key: slotKey,
              style: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                fontSize: 10.5,
                padding: '3px 6px',
                borderRadius: 5,
                background: isRunning ? 'rgba(56,189,248,0.10)' : 'rgba(255,255,255,0.025)',
              },
            },
            h(
              'span',
              { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#e2e8f0' } },
              h('strong', { style: { color: '#7dd3fc', marginRight: 6 } }, tag),
              modelName,
            ),
            h('span', { style: { flexShrink: 0, fontWeight: 700, color: rightColor } }, rightText),
          );
        };

        const renderLiveColumn = (tallStream = false) =>
          h(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0, flex: '1 1 auto' } },
            // Asset + Round strip
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  padding: '5px 8px',
                  borderRadius: 7,
                  background: exhausted ? 'rgba(239,68,68,0.14)' : 'rgba(15,23,42,0.75)',
                  border: exhausted ? '0.5px solid rgba(239,68,68,0.5)' : '0.5px solid rgba(148,163,184,0.2)',
                  fontSize: 11,
                },
              },
              h(
                'select',
                {
                  value: effectiveAssetId,
                  onChange: (e) => {
                    setSelectedAssetId(e.target.value);
                    setSelectedCaseId('');
                    setSelectedVersion(null);
                    setArtifactPreview(null);
                  },
                  style: {
                    flex: '1 1 auto',
                    minWidth: 0,
                    background: 'transparent',
                    color: '#f8fafc',
                    border: 'none',
                    fontFamily: MONO,
                    fontSize: 11,
                    fontWeight: 700,
                    outline: 'none',
                    cursor: 'pointer',
                  },
                },
                (data?.assets || []).length === 0
                  ? h('option', { value: '' }, '(nenhum ativo inicializado)')
                  : (data?.assets || []).map((a) =>
                      h('option', { key: a.assetId, value: a.assetId, style: { background: '#0f172a', color: '#f8fafc' } }, `${a.asset} (${a.program})`),
                    ),
              ),
              h(
                'span',
                { style: { flexShrink: 0, fontWeight: 700, fontSize: 10.5, color: exhausted ? '#fca5a5' : '#93c5fd' } },
                exhausted ? `SWITCH_PROGRAM ${roundBlocks}` : `R ${roundBlocks}`,
              ),
            ),

            // 1-line Stage Rail
            renderStageRail(data?.liveStatus?.stage, liveness, data?.liveStatus?.ingestStats),

            // Z1 | Z2 Funnel
            renderFunnel(data?.funnel),

            // Active Case + Slots + Locks card
            h(
              'div',
              {
                style: {
                  padding: '7px 8px',
                  borderRadius: 7,
                  background: 'rgba(15,23,42,0.75)',
                  border: '0.5px solid rgba(148,163,184,0.22)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                },
              },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
                cases.length > 0
                  ? h(
                      'select',
                      {
                        value: effectiveCaseId,
                        onChange: (e) => {
                          setSelectedCaseId(e.target.value);
                          setSelectedVersion(null);
                          setArtifactPreview(null);
                        },
                        style: {
                          background: 'rgba(255,255,255,0.04)',
                          color: '#f8fafc',
                          border: '0.5px solid rgba(148,163,184,0.25)',
                          borderRadius: 5,
                          padding: '2px 6px',
                          fontFamily: MONO,
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                        },
                      },
                      ...cases.map((c) =>
                        h(
                          'option',
                          { key: c.caseId, value: c.caseId, style: { background: '#0f172a', color: '#f8fafc' } },
                          `${c.caseId} · v${String(c.latestVersion || 0).padStart(4, '0')} · R${c.round} (${c.status})`,
                        ),
                      ),
                    )
                  : h('span', { style: { fontSize: 11, color: '#64748b' } }, 'Nenhum caso selado ainda neste ativo'),
                focusCase
                  ? (() => {
                      const b = STATUS_BADGE[String(focusCase.status || 'INBOX').toUpperCase()] || STATUS_BADGE.INBOX;
                      return h(
                        'span',
                        {
                          style: {
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '1px 7px',
                            borderRadius: 999,
                            color: b.color,
                            background: b.bg,
                            border: `0.5px solid ${b.border}`,
                          },
                        },
                        b.label,
                      );
                    })()
                  : null,
              ),
              renderSlotRow('reviewer_a', 'A'),
              renderSlotRow('reviewer_b', 'B'),
              h(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 9.5, color: '#94a3b8', paddingTop: 2 } },
                h('span', { style: { color: locks.parity === 'MISMATCH' ? '#ef4444' : '#86efac' } }, `parity:${locks.parity || 'OK'}`),
                h('span', { style: { color: locks.noFallback === 'TRIGGERED' ? '#ef4444' : '#86efac' } }, `no-fallback:${locks.noFallback || 'OK'}`),
                h('span', { style: { color: locks.rawLlmGuard === 'BLOCKED' ? '#f59e0b' : '#86efac' } }, `raw-llm-guard:${locks.rawLlmGuard || 'OK'}`),
                focusCase?.latestPacketSha256
                  ? h('span', { style: { marginLeft: 'auto', color: '#64748b' } }, `sha:${focusCase.latestPacketSha256.slice(0, 10)}`)
                  : null,
              ),
              focusCase?.holdReason
                ? h('div', { style: { fontSize: 10, color: '#fde68a', lineHeight: 1.35 } }, `HOLD: ${focusCase.holdReason}`)
                : null,
              focusCase
                ? h(
                    'div',
                    { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 } },
                    focusCase.status === 'HOLD' && Array.isArray(focusCase.decision?.followups) && focusCase.decision.followups.length > 0
                      ? h(
                          'button',
                          {
                            type: 'button',
                            onClick: () => handleCopyFollowup(focusCase),
                            style: {
                              padding: '3px 8px',
                              borderRadius: 5,
                              border: '0.5px solid rgba(245,158,11,0.55)',
                              background: 'rgba(245,158,11,0.14)',
                              color: '#fde68a',
                              fontFamily: MONO,
                              fontSize: 10,
                              fontWeight: 700,
                              cursor: 'pointer',
                            },
                          },
                          'Copiar Follow-up',
                        )
                      : null,
                    !expanded
                      ? h(
                          'button',
                          {
                            type: 'button',
                            onClick: () => setExpanded(true),
                            style: {
                              padding: '3px 8px',
                              borderRadius: 5,
                              border: '0.5px solid rgba(56,189,248,0.45)',
                              background: 'rgba(56,189,248,0.12)',
                              color: '#7dd3fc',
                              fontFamily: MONO,
                              fontSize: 10,
                              fontWeight: 700,
                              cursor: 'pointer',
                            },
                          },
                          'Ver A × B ⤢',
                        )
                      : null,
                    copyMsg ? h('span', { style: { fontSize: 10, color: '#86efac', alignSelf: 'center' } }, `✓ ${copyMsg}`) : null,
                  )
                : null,
            ),

            // LIVE TERMINAL STREAM
            h(
              'div',
              {
                style: {
                  flex: '1 1 auto',
                  minHeight: tallStream ? 220 : 140,
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: 7,
                  background: '#05080d',
                  border: '0.5px solid rgba(148,163,184,0.22)',
                  overflow: 'hidden',
                },
              },
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '4px 7px',
                    borderBottom: '0.5px solid rgba(148,163,184,0.16)',
                    background: 'rgba(15,23,42,0.85)',
                    fontSize: 9.5,
                  },
                },
                h('span', { style: { fontWeight: 700, color: '#7dd3fc', marginRight: 4 } }, 'LIVE TERMINAL'),
                ...['ALL', 'Z2', 'DECISIONS', 'ERRORS'].map((f) =>
                  h(
                    'button',
                    {
                      key: f,
                      type: 'button',
                      onClick: () => setStreamFilter(f),
                      style: {
                        padding: '1px 6px',
                        borderRadius: 4,
                        border: streamFilter === f ? '0.5px solid #38bdf8' : '0.5px solid rgba(148,163,184,0.22)',
                        background: streamFilter === f ? 'rgba(56,189,248,0.18)' : 'transparent',
                        color: streamFilter === f ? '#bae6fd' : '#94a3b8',
                        fontFamily: MONO,
                        fontSize: 9.5,
                        cursor: 'pointer',
                      },
                    },
                    f,
                  ),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: () => setPaused((p) => !p),
                    style: {
                      marginLeft: 'auto',
                      padding: '1px 6px',
                      borderRadius: 4,
                      border: paused ? '0.5px solid #f59e0b' : '0.5px solid rgba(148,163,184,0.22)',
                      background: paused ? 'rgba(245,158,11,0.18)' : 'transparent',
                      color: paused ? '#fde68a' : '#94a3b8',
                      fontFamily: MONO,
                      fontSize: 9.5,
                      cursor: 'pointer',
                    },
                  },
                  paused ? '▶ Retomar' : '⏸ Pausar',
                ),
              ),
              h(
                'div',
                {
                  ref: streamBoxRef,
                  style: {
                    flex: '1 1 auto',
                    overflowY: 'auto',
                    padding: '6px 8px',
                    fontSize: 10.5,
                    lineHeight: 1.48,
                  },
                },
                filteredEvents.length === 0
                  ? h('div', { style: { color: '#64748b' } }, 'Aguardando eventos da CLI (node bugbounty-ops/deep-hunt/cli.mjs run --case ...)')
                  : filteredEvents.map((ev, idx) => {
                      const col =
                        ev.level === 'ok' || /ADVANCE/.test(ev.message || '')
                          ? '#4ade80'
                          : ev.level === 'err' || /DECLINED|TIMEOUT|FAIL/.test(ev.message || '')
                            ? '#f87171'
                            : ev.level === 'warn' || /HOLD/.test(ev.message || '')
                              ? '#fbbf24'
                              : '#38bdf8';
                      return h(
                        'div',
                        { key: `${ev.ts}-${idx}`, style: { display: 'flex', gap: 6, wordBreak: 'break-word' } },
                        h('span', { style: { color: '#475569', flexShrink: 0 } }, fmtTime(ev.ts)),
                        h('span', { style: { color: col, fontWeight: 700, flexShrink: 0, minWidth: 52 } }, String(ev.stage || 'INFO').slice(0, 8)),
                        h('span', { style: { color: '#e2e8f0' } }, ev.message),
                      );
                    }),
              ),
            ),
          );

        const renderInspectorColumn = () => {
          const av = caseDetail?.activeVersion || null;
          const versions = Array.isArray(caseDetail?.versions) ? caseDetail.versions : [];
          const manifest = av?.manifest || null;
          return h(
            'div',
            {
              style: {
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                minHeight: 0,
                overflowY: 'auto',
                paddingLeft: 10,
                borderLeft: '0.5px solid rgba(148,163,184,0.2)',
              },
            },
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 } },
              h('span', { style: { fontSize: 11, fontWeight: 700, color: '#7dd3fc' } }, `INSPETOR A × B · ${effectiveCaseId || '-'}`),
              h(
                'div',
                { style: { display: 'flex', gap: 4, flexWrap: 'wrap' } },
                ...versions.map((v) => {
                  const active = av?.version === v.version;
                  const b = STATUS_BADGE[String(v.outcome || 'SEALED').toUpperCase()] || STATUS_BADGE.SEALED;
                  return h(
                    'button',
                    {
                      key: v.tag,
                      type: 'button',
                      onClick: () => {
                        setSelectedVersion(v.version);
                        setArtifactPreview(null);
                      },
                      style: {
                        padding: '2px 6px',
                        borderRadius: 5,
                        border: active ? `1px solid ${b.color}` : '0.5px solid rgba(148,163,184,0.25)',
                        background: active ? b.bg : 'transparent',
                        color: b.color,
                        fontFamily: MONO,
                        fontSize: 10,
                        fontWeight: 700,
                        cursor: 'pointer',
                      },
                    },
                    `${v.tag} ${v.outcome ? v.outcome.slice(0, 4) : ''}`,
                  );
                }),
              ),
            ),
            manifest?.claim?.summary
              ? h(
                  'div',
                  { style: { padding: '6px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', fontSize: 10.5, color: '#e2e8f0', lineHeight: 1.35 } },
                  h('div', { style: { fontSize: 9.5, color: '#64748b', fontWeight: 700, marginBottom: 2 } }, 'CLAIM (UNVERIFIED)'),
                  manifest.claim.summary,
                )
              : null,
            renderReviewerDetailCard('SLOT A', av?.reviewerA),
            renderReviewerDetailCard('SLOT B', av?.reviewerB),
            manifest
              ? h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 5 } },
                  h('div', { style: { fontSize: 10, fontWeight: 700, color: '#94a3b8' } }, 'ARTEFATOS SELADOS (clique para ver sanitizado)'),
                  h(
                    'div',
                    { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
                    ...(manifest.context_sources || []).map((c) =>
                      h(
                        'button',
                        {
                          key: c.id,
                          type: 'button',
                          onClick: () => openArtifact(c.packet_file),
                          style: {
                            padding: '2px 6px',
                            borderRadius: 4,
                            border: '0.5px solid rgba(56,189,248,0.4)',
                            background: 'rgba(56,189,248,0.1)',
                            color: '#7dd3fc',
                            fontFamily: MONO,
                            fontSize: 10,
                            cursor: 'pointer',
                          },
                        },
                        `${c.id} (${c.kind})`,
                      ),
                    ),
                    ...(manifest.observations || []).map((o) =>
                      h(
                        'button',
                        {
                          key: o.id,
                          type: 'button',
                          onClick: () => openArtifact(o.packet_file),
                          style: {
                            padding: '2px 6px',
                            borderRadius: 4,
                            border:
                              o.kind === 'negative_control' || o.kind === 'contradictory'
                                ? '0.5px solid rgba(167,139,250,0.5)'
                                : '0.5px solid rgba(148,163,184,0.3)',
                            background: 'rgba(255,255,255,0.03)',
                            color: o.kind === 'negative_control' || o.kind === 'contradictory' ? '#ddd6fe' : '#cbd5e1',
                            fontFamily: MONO,
                            fontSize: 10,
                            cursor: 'pointer',
                          },
                        },
                        `${o.id}${o.kind === 'negative_control' ? ' [NC]' : o.kind === 'contradictory' ? ' [C]' : ''}`,
                      ),
                    ),
                  ),
                )
              : null,
            artifactPreview
              ? h(
                  'div',
                  {
                    style: {
                      borderRadius: 6,
                      background: '#05080d',
                      border: '0.5px solid rgba(56,189,248,0.35)',
                      overflow: 'hidden',
                    },
                  },
                  h(
                    'div',
                    {
                      style: {
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '4px 7px',
                        background: 'rgba(15,23,42,0.9)',
                        fontSize: 10,
                        color: '#7dd3fc',
                      },
                    },
                    h('span', null, `${artifactPreview.packetFile} (${artifactPreview.bytes} B${artifactPreview.truncated ? ' · trunc' : ''})`),
                    h(
                      'button',
                      {
                        type: 'button',
                        onClick: () => setArtifactPreview(null),
                        style: { background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', fontFamily: MONO },
                      },
                      '✕',
                    ),
                  ),
                  h(
                    'pre',
                    {
                      style: {
                        margin: 0,
                        padding: 8,
                        maxHeight: 220,
                        overflow: 'auto',
                        fontSize: 10,
                        color: '#cbd5e1',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                      },
                    },
                    artifactPreview.content,
                  ),
                )
              : null,
          );
        };

        const headerBar = h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              paddingBottom: 6,
              borderBottom: '0.5px solid rgba(148,163,184,0.2)',
            },
          },
          h(
            'span',
            { style: { fontWeight: 700, fontSize: 11.5, color: '#f8fafc', display: 'inline-flex', alignItems: 'center', gap: 5 } },
            h(TerminalIcon, { size: 13 }),
            `DEEP-HUNT LIVE · ${data?.protocolVersion || 'v1.1.3'}`,
          ),
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 5 } },
            h(
              'span',
              {
                style: {
                  fontSize: 9.5,
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: 999,
                  color: liveMeta.color,
                  background: liveMeta.bg,
                  border: `0.5px solid ${liveMeta.border}`,
                },
              },
              liveness === 'LIVE' ? `${liveMeta.label} PID:${data?.liveStatus?.pid}` : liveMeta.label,
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: () => setExpanded((v) => !v),
                title: expanded ? 'Recolher para lateral (ESC)' : 'Expandir para janela 2 colunas com Inspetor A×B',
                style: {
                  padding: '2px 7px',
                  borderRadius: 5,
                  border: '0.5px solid rgba(56,189,248,0.45)',
                  background: 'rgba(56,189,248,0.12)',
                  color: '#7dd3fc',
                  fontFamily: MONO,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                },
              },
              expanded ? '✕' : '⤢',
            ),
          ),
        );

        const sidebarPanel = h(
          'div',
          {
            style: {
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              padding: 10,
              background: '#0a0e14',
              color: '#e2e8f0',
              fontFamily: MONO,
              boxSizing: 'border-box',
              overflow: 'hidden',
            },
          },
          headerBar,
          errMsg ? h('div', { style: { fontSize: 10.5, color: '#f87171' } }, errMsg) : null,
          renderLiveColumn(false),
        );

        if (!expanded) return sidebarPanel;

        return h(
          React.Fragment,
          null,
          sidebarPanel,
          h(
            'div',
            {
              onClick: (e) => {
                if (e.target === e.currentTarget) setExpanded(false);
              },
              style: {
                position: 'fixed',
                inset: 0,
                zIndex: 9999,
                background: 'rgba(2,6,23,0.78)',
                backdropFilter: 'blur(4px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 20,
              },
            },
            h(
              'div',
              {
                style: {
                  width: 'min(1220px, 94vw)',
                  height: 'min(820px, 90vh)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  padding: 14,
                  borderRadius: 12,
                  background: '#0a0e14',
                  border: '1px solid rgba(56,189,248,0.38)',
                  boxShadow: '0 24px 60px rgba(0,0,0,0.65)',
                  color: '#e2e8f0',
                  fontFamily: MONO,
                  boxSizing: 'border-box',
                },
              },
              headerBar,
              h(
                'div',
                {
                  style: {
                    flex: '1 1 auto',
                    minHeight: 0,
                    display: 'grid',
                    gridTemplateColumns: '1.25fr 1fr',
                    gap: 12,
                  },
                },
                renderLiveColumn(true),
                renderInspectorColumn(),
              ),
            ),
          ),
        );
      }

      function HuntLiveBody(props) {
        return h(LiveErrorBoundary, null, h(HuntLiveInner, props));
      }

      ctx.effect(() =>
        ctx.sidebarRightTabs.register({
          id: TAB_ID,
          kind: TAB_KIND,
          multiple: false,
          priority: 'builtin',
          title: () => 'Hunt Live',
          guide: [
            {
              id: 'hunt-live',
              order: 16,
              title: () => 'Hunt Live',
              description: () => 'Fluxo dinâmico em estilo terminal (Zona 1 ┃ Zona 2, modelos ao vivo e inspetor A×B)',
              icon: TerminalIcon,
            },
          ],
        }),
      );

      ctx.effect(() =>
        ctx.slots.inject('sidebar.right.pane.tab', () =>
          ctx.slots.register(
            { name: 'sidebar.right.pane.tab', key: TAB_ID, inject: (sessionId) => ({ sessionId }) },
            HuntLiveBody,
          ),
        ),
      );

      ctx.effect(() =>
        ctx.slots.inject('sidebar.right.pane.tab.title', () =>
          ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: TAB_ID }, TabTitle),
        ),
      );

      ctx.effect(() =>
        ctx.slots.inject('conversation.session.header.utilities', () =>
          ctx.slots.register(
            {
              name: 'conversation.session.header.utilities',
              id: 'dsh-hunt-live-trigger',
              order: -9,
              inject: (sessionId) => ({ sessionId }),
            },
            HeaderButton,
          ),
        ),
      );
    }

    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  },
});
