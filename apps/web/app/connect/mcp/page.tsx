'use client';
import { Suspense, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { assignableRoles, can, MCP_ACTING_ROLES, MCP_GROUPS, mcpToolsFor, type MeResponse, type Role } from '@resuto/contracts';
import { Badge, Field, Notice, Skeleton, Wordmark } from '@resuto/ui';
import { MfaStep } from '@/app/(auth)/_ui/MfaStep';
import { authErrorText } from '@/lib/auth-errors';
import { LanguageToggle, useT } from '@/lib/i18n/client';
import { clearOAuthDraft, readOAuthDraft } from '@/lib/mcp-wizard';
import type { OrgInfo } from '@/lib/org-context';
import { useSession } from '@/lib/session';
import { useApi } from '@/lib/use-api';
import styles from './consent.module.css';
import { consentTools, type ConsentTool } from './permissions';

type Membership = MeResponse['memberships'][number];
type Request = {
  status: 'pending' | 'approved' | 'denied' | 'expired';
  clientName: string; clientKind: 'dynamic' | 'metadata_document'; redirectHost: string;
  loopbackRedirect: boolean; tools: string[];
};
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const kinds = ['read', 'draft', 'sensitive'] as const;
const kindOf = (tool: ConsentTool) => tool.sensitive ? 'sensitive' : tool.readOnly ? 'read' : 'draft';

function SignIn() {
  const { t } = useT();
  const session = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try { await session.signIn(String(data.get('email')), String(data.get('password'))); }
    catch (err) { setError(authErrorText(err, t)); }
    finally { setPending(false); }
  }
  if (session.mfaRequired) return <MfaStep embedded />;
  return <form className={styles.stack} onSubmit={submit}>
    <p className={styles.muted}>{t('mcp.consent.signInHint')}</p>
    <Field label={t('auth.email')} name="email" type="email" autoComplete="email" required dir="ltr" />
    <Field label={t('auth.password')} name="password" type="password" autoComplete="current-password" required dir="ltr" />
    {error && <Notice tone="danger">{error}</Notice>}
    <button className="btn btn-primary" disabled={pending}>{t(pending ? 'state.loading' : 'auth.signIn')}</button>
  </form>;
}

function Permissions({ requestId, request, org, catalog, onDeny, pendingDeny }: {
  requestId: string; request: Request; org: Membership; catalog: ConsentTool[];
  onDeny: () => void; pendingDeny: boolean;
}) {
  const { t, locale } = useT();
  const session = useSession();
  const roles = assignableRoles(org.role as Role).filter((role) => (MCP_ACTING_ROLES as readonly string[]).includes(role));
  const wizard = useMemo(() => readOAuthDraft(org.orgId)?.state ?? null, [org.orgId]);
  const [role, setRole] = useState<Role>(wizard && roles.includes(wizard.actingRole) ? wizard.actingRole : roles.includes('manager') ? 'manager' : roles[0] ?? 'manager');
  const [name, setName] = useState((wizard?.name || request.clientName).slice(0, 80));
  const [scope, setScope] = useState<string[] | null>(wizard?.branchIds ?? org.branchIds);
  const [rate, setRate] = useState(wizard?.rateLimitPerMin ?? 60);
  const [expires, setExpires] = useState(wizard?.expiresOn ?? '');
  const [advanced, setAdvanced] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const info = useApi<OrgInfo>(advanced ? `/o/${org.orgId}` : null);
  const branches = (info.data?.branches ?? []).filter((b) => b.isActive !== false && (!org.branchIds || org.branchIds.includes(b.id)));
  const tools = consentTools(catalog, request.tools, role);
  const [enabled, setEnabled] = useState(() => wizard
    ? mcpToolsFor(wizard.groups, role, wizard.advancedTools).filter((name) => tools.some((tool) => tool.name === name))
    : tools.filter((tool) => tool.readOnly).map((tool) => tool.name));
  const selected = tools.filter((tool) => enabled.includes(tool.name));
  const all = tools.length > 0 && selected.length === tools.length;
  const toggle = (names: string[], checked: boolean) =>
    setEnabled((previous) => checked ? [...new Set([...previous, ...names])] : previous.filter((name) => !names.includes(name)));

  async function approve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected.length || (scope && !scope.length) || pending || pendingDeny) return;
    setPending(true);
    setError(null);
    try {
      const result = await session.call<{ redirectTo: string }>(`/o/${org.orgId}/mcp/oauth/requests/${requestId}/approve`, {
        body: {
          name: name.trim(), actingRole: role, branchIds: scope, allowedTools: selected.map((tool) => tool.name),
          rateLimitPerMin: rate, expiresAt: expires ? new Date(`${expires}T23:59:59`).toISOString() : null,
          ...(wizard ? { groups: wizard.groups, policyOverrides: wizard.overrides } : {}),
        },
      });
      if (wizard) clearOAuthDraft(org.orgId);
      window.location.assign(result.redirectTo);
    } catch (err) { setError((err as Error).message); setPending(false); }
  }

  return <form className={styles.stack} onSubmit={approve}>
    <div className={styles.context}>
      <p>{t('mcp.oauth.asks', { client: request.clientName, org: org.orgName })}</p>
      <small>{t('mcp.oauth.returnTo')} <bdi dir="ltr">{request.redirectHost}</bdi></small>
    </div>
    {request.clientKind === 'dynamic' && <p className={styles.muted}>{t('mcp.oauth.kind.dynamic')}</p>}
    {request.loopbackRedirect && <Notice tone="warn">{t('mcp.oauth.loopback')}</Notice>}
    <fieldset className={styles.fieldset} disabled={pending || pendingDeny}>
      <label className={styles.all}>
        <input type="checkbox" checked={all} disabled={!tools.length} onChange={(event) => toggle(tools.map((tool) => tool.name), event.target.checked)} />
        <span><strong>{t('mcp.consent.all')}</strong><small>{t('mcp.consent.allHint')}</small></span>
      </label>
      <div className={styles.groups}>
        {kinds.map((kind) => {
          const items = tools.filter((tool) => kindOf(tool) === kind);
          if (!items.length) return null;
          const count = items.filter((tool) => enabled.includes(tool.name)).length;
          return <details key={kind} className={styles.group}>
            <summary><strong>{t(`mcp.kind.${kind}`)}</strong><Badge>{count}/{items.length}</Badge></summary>
            <div className={styles.groupBody}>
              <label className="check"><input type="checkbox" checked={count === items.length}
                onChange={(event) => toggle(items.map((tool) => tool.name), event.target.checked)} />{t('mcp.consent.groupAll')}</label>
              {items.map((tool) => <label className="check" key={tool.name}>
                <input type="checkbox" checked={enabled.includes(tool.name)} onChange={(event) => toggle([tool.name], event.target.checked)} />
                {locale === 'ar' ? tool.titleAr : tool.title}
              </label>)}
            </div>
          </details>;
        })}
      </div>
      {!tools.length && <Notice tone="warn">{t('mcp.consent.noTools')}</Notice>}
      <details className={styles.group} onToggle={(event) => { if (event.currentTarget.open) setAdvanced(true); }}>
        <summary>{t('mcp.consent.advanced')}</summary>
        <div className={styles.groupBody}>
          <Field label={t('mcp.form.name')} required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
          <label className="field"><span>{t('mcp.form.role')}</span><select className="select" value={role}
            onChange={(event) => setRole(event.target.value as Role)}>
            {roles.map((option) => <option value={option} key={option}>{t(`mcp.role.${option}`)}</option>)}
          </select></label>
          <div className={styles.options}>
            <Field label={t('mcp.form.rate')} type="number" min={1} max={600} required value={rate} onChange={(event) => setRate(Number(event.target.value))} />
            <Field label={t('mcp.form.expiry')} type="date" value={expires} onChange={(event) => setExpires(event.target.value)} />
          </div>
          <label className="check"><input type="checkbox" checked={scope === null} disabled={Boolean(org.branchIds)}
            onChange={(event) => setScope(event.target.checked ? null : branches.map((branch) => branch.id))} />{t('mcp.form.branchesAll')}</label>
          {scope !== null && branches.map((branch) => <label className="check" key={branch.id}>
            <input type="checkbox" checked={scope.includes(branch.id)} onChange={(event) => setScope(event.target.checked ? [...scope, branch.id] : scope.filter((id) => id !== branch.id))} />
            {locale === 'ar' ? branch.nameAr || branch.name : branch.name}
          </label>)}
          {info.error && <Notice tone="warn">{info.error.message}</Notice>}
          {wizard?.groups.length ? <small>{t('mcp.wizard.oauthDraft', { groups: wizard.groups.map((g) => locale === 'ar' ? MCP_GROUPS[g].titleAr : MCP_GROUPS[g].title).join('، ') })}</small> : null}
        </div>
      </details>
    </fieldset>
    {error && <Notice tone="danger">{error}</Notice>}
    <p className={styles.muted}>{t('mcp.consent.approvals')}</p>
    <div className={styles.actions}>
      <button className="btn btn-primary" disabled={!selected.length || !roles.length || (scope !== null && !scope.length) || pending || pendingDeny}>
        {t(pending ? 'state.loading' : all ? 'mcp.consent.allowAll' : 'mcp.consent.allowSelected')}
      </button>
      <button type="button" className="btn btn-ghost" onClick={onDeny} disabled={pending || pendingDeny}>{t('mcp.oauth.deny')}</button>
    </div>
  </form>;
}

function Connect() {
  const { t } = useT();
  const session = useSession();
  const search = useSearchParams();
  const requestId = search.get('request') ?? '';
  const valid = UUID.test(requestId);
  const [picked, setPicked] = useState(search.get('org') ?? '');
  const [denying, setDenying] = useState(false);
  const [denyError, setDenyError] = useState<string | null>(null);
  const eligible = (session.me?.memberships ?? []).filter((org) => can(org.role as Role, 'mcp:manage'));
  const org = eligible.find((item) => item.orgId === picked) ?? (eligible.length === 1 ? eligible[0] : undefined);
  const request = useApi<Request>(valid && session.token && eligible.length ? `/mcp/oauth/requests/${requestId}` : null, { staleMs: 0 });
  const catalog = useApi<{ items: ConsentTool[] }>(org && request.data?.status === 'pending' ? `/o/${org.orgId}/mcp/catalog` : null);
  async function deny() {
    setDenying(true);
    setDenyError(null);
    try {
      const result = await session.call<{ redirectTo: string }>(`/mcp/oauth/requests/${requestId}/deny`, { body: {} });
      window.location.assign(result.redirectTo);
    } catch (err) { setDenyError((err as Error).message); setDenying(false); }
  }
  return <main className={styles.screen}>
    <div className={styles.card}>
      <div className={styles.brand}><Wordmark label={t('app.name')} /><LanguageToggle /></div>
      <h1>{t('mcp.oauth.title')}</h1>
      {!valid ? <Notice tone="danger">{t('mcp.oauth.badRequest')}</Notice>
        : !session.ready ? <Skeleton lines={3} />
        : !session.token ? <SignIn />
        : session.meError ? <Notice tone="danger">{session.meError.message}</Notice>
        : !session.me ? <Skeleton lines={3} />
        : !eligible.length ? <Notice tone="warn">{t('mcp.oauth.noRestaurantBody')}</Notice>
        : request.error || catalog.error ? <Notice tone="danger">{(request.error ?? catalog.error)?.message}</Notice>
        : !request.data ? <Skeleton lines={3} />
        : request.data.status !== 'pending' ? <Notice tone="warn">{t(`mcp.oauth.closed.${request.data.status}`)}</Notice>
        : <>
          {eligible.length > 1 && <label className="field"><span>{t('mcp.oauth.pickTitle')}</span>
            <select className="select" value={org?.orgId ?? ''} onChange={(event) => setPicked(event.target.value)}>
              <option value="" disabled>{t('mcp.oauth.pickBody')}</option>
              {eligible.map((item) => <option key={item.orgId} value={item.orgId}>{item.orgName}</option>)}
            </select>
          </label>}
          {org ? catalog.data && !catalog.pending ? <Permissions key={org.orgId} requestId={requestId} request={request.data}
            org={org} catalog={catalog.data.items} pendingDeny={denying} onDeny={() => void deny()} /> : <Skeleton lines={3} />
            : <button type="button" className="btn btn-ghost" onClick={() => void deny()} disabled={denying}>{t('mcp.oauth.deny')}</button>}
          {denyError && <Notice tone="danger">{denyError}</Notice>}
        </>}
    </div>
  </main>;
}

export default function McpConnectPage() {
  return <Suspense fallback={<main className={styles.screen}><div className={styles.card}><Skeleton lines={3} /></div></main>}><Connect /></Suspense>;
}
