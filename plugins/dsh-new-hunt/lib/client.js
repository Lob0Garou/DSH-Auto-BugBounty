window.__ModuleLoader__.load({
  id: 'dsh-new-hunt',
  factory: (require) => {
    const module = { exports: {} };
    const exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

    const React = require('react');
    const jsx = require('react/jsx-runtime');

    const CREATE_ENDPOINT = '/api/dsh-new-hunt/create';

    function makeDefaultId() {
      const d = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
      const rand = Math.random().toString(16).slice(2, 6);
      return `hunt-${stamp}-${rand}`;
    }

    function sanitizeFolderName(raw) {
      const cleaned = String(raw || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64);
      if (!cleaned || cleaned === '.' || cleaned === '..') return makeDefaultId();
      if (/^\d{8}-/.test(cleaned) || /^hunt-\d{8}-/.test(cleaned)) return cleaned;
      const d = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const day = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
      return `${day}-${cleaned}`;
    }

    const inject = ['slots', 'uiWorkspace', 'workspaces'];

    function apply(ctx) {
      const uiWorkspace = ctx.get('uiWorkspace');
      const workspaces = ctx.get('workspaces');

      function NewHuntActionLayer({ children, wide }) {
        const [busy, setBusy] = React.useState(false);

        const handleNewHunt = React.useCallback(async () => {
          if (busy) return;
          const suggestion = makeDefaultId();
          const input = window.prompt(
            'Nova pasta de caça isolada (digite o slug do alvo ou pressione Enter para ID automático):',
            suggestion
          );
          if (input === null) return;

          const folderName = sanitizeFolderName(input);
          setBusy(true);
          try {
            const res = await fetch(CREATE_ENDPOINT, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              credentials: 'same-origin',
              body: JSON.stringify({ name: folderName }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data?.ok || !data?.path) {
              throw new Error(data?.error || `HTTP ${res.status} ao criar pasta de caça`);
            }
            const fullPath = data.path;

            const wsRes = await workspaces.create({ path: fullPath });
            const workspaceId =
              wsRes?.workspaceId ||
              wsRes?.workspace?.workspaceId ||
              wsRes?.value?.workspace?.workspaceId;
            if (!workspaceId) {
              throw new Error(wsRes?.error?.message || 'Falha ao registrar workspace no DSH');
            }
            await uiWorkspace.openWorkspace(workspaceId);
          } catch (err) {
            console.error('[dsh-new-hunt] failed:', err);
            window.alert(`Erro ao criar nova pasta de caça: ${err?.message || err}`);
          } finally {
            setBusy(false);
          }
        }, [busy]);

        if (!wide) {
          return jsx.jsxs(React.Fragment, {
            children: [
              jsx.jsx('button', {
                type: 'button',
                title: 'New Hunt (nova pasta isolada)',
                'aria-label': 'New Hunt',
                disabled: busy,
                onClick: handleNewHunt,
                style: {
                  width: 36,
                  height: 36,
                  borderRadius: 'var(--dsw-radius-md, 8px)',
                  border: '0.5px solid var(--dsw-alias-border-l3, rgba(128,128,128,0.3))',
                  background: 'var(--dsw-alias-button-elevated-fill, transparent)',
                  color: 'var(--dsw-alias-label-primary, inherit)',
                  cursor: busy ? 'wait' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 15,
                  fontWeight: 600,
                },
                children: busy ? '…' : '+H',
              }),
              children,
            ],
          });
        }

        return jsx.jsxs('div', {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            width: '100%',
          },
          children: [
            jsx.jsx('button', {
              type: 'button',
              title: 'Cria pasta nova isolada em engagements/<data-id>, registra workspace e abre chat limpo',
              'aria-label': 'New Hunt',
              disabled: busy,
              onClick: handleNewHunt,
              style: {
                flex: '1 1 auto',
                minWidth: 0,
                height: 38,
                padding: '8px 12px',
                borderRadius: 'var(--dsw-radius-md, 8px)',
                border: '0.5px solid var(--dsw-alias-border-l3, rgba(128,128,128,0.3))',
                background: 'var(--dsw-alias-button-elevated-fill, rgba(255,255,255,0.06))',
                color: 'var(--dsw-alias-label-primary, inherit)',
                fontSize: 14,
                fontWeight: 500,
                cursor: busy ? 'wait' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                whiteSpace: 'nowrap',
              },
              children: busy ? 'Criando pasta…' : '+ New Hunt',
            }),
            jsx.jsx('div', {
              style: { flex: '0 0 auto', maxWidth: 42, overflow: 'hidden' },
              title: 'Nova sessão na pasta atual',
              children,
            }),
          ],
        });
      }

      ctx.slots.inject('sidebar.session.action', () =>
        ctx.slots.register(
          { name: 'sidebar.session.action', id: 'dsh-new-hunt-action', order: 100 },
          NewHuntActionLayer
        )
      );
    }

    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  },
});
