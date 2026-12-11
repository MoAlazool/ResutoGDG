'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import type { GuestPageSection } from '@resuto/contracts';
import { SECTION_KINDS } from '@resuto/contracts/lite';
import { Icon, Skeleton, Tabs, useConfirm } from '@resuto/ui';
import { useT } from '@/lib/i18n/client';
import { addEntry, deleteEntry, moved, reorderEntry, visibilityEntry, websiteEntry } from '@/lib/studio-history';
import { ArrowDown, ArrowUp } from './studio-icons';
import { guestPageSections } from '@/components/guest/page-sections';
import { GUEST_SECTIONS, studioPagePath } from './studio-pages';
import type { SectionRow, Studio } from './types';

const Lazy = () => <div className="ws-pane-pad"><Skeleton lines={4} /></div>;
const MediaLibrary = dynamic(() => import('./MediaLibrary').then((m) => m.MediaLibrary), { ssr: false, loading: Lazy });
const TemplatesPanel = dynamic(() => import('./TemplatesPanel').then((m) => m.TemplatesPanel), { ssr: false, loading: Lazy });

export type NavTab = 'pages' | 'sections' | 'assets' | 'templates';

/** The section's own headline in the editor's language, else its kind. */
export function sectionTitle(s: Pick<SectionRow, 'kind' | 'content'>, locale: 'en' | 'ar', t: (k: string) => string) {
  const h = s.content.headline;
  return (locale === 'ar' ? h?.ar || h?.en : h?.en || h?.ar) || t(`studio.kind.${s.kind}`);
}

/** The left navigator: pages of the site, the draft's sections, assets (media library, food photos) and templates. */
export function Navigator({ studio, tab, onTab }: { studio: Studio; tab: NavTab; onTab: (t: NavTab) => void }) {
  const { t } = useT();
  return (
    <div className="ws-nav">
      <Tabs label={t('studio.ws.navigator')} value={tab} onChange={onTab} tabs={[
        { key: 'pages', label: t('studio.ws.nav.pages') }, { key: 'sections', label: t('studio.ws.nav.sections') },
        { key: 'assets', label: t('studio.ws.nav.assets') }, ...(studio.page === 'home' ? [{ key: 'templates' as const, label: t('studio.ws.nav.templates') }] : []),
      ]} />
      {tab === 'pages' && <Pages studio={studio} />}
      {tab === 'sections' && (studio.page === 'home' ? <Sections studio={studio} /> : <GuestSections studio={studio} />)}
      {tab === 'assets' && (
        <div className="stack gap-12">
          <p className="fine m-0">{t('studio.ws.assetsHint')} <Link href={`/dashboard/${studio.orgId}/studio-media`}>{t('nav.foodPhotos')} ↗</Link></p>
          <MediaLibrary orgId={studio.orgId} canWrite={studio.canWrite} compact />
        </div>
      )}
      {tab === 'templates' && <TemplatesPanel studio={studio} />}
    </div>
  );
}

function Pages({ studio }: { studio: Studio }) {
  const { t } = useT();
  const slug = studio.state.publicPath.replace(/^\/r\//, '');
  const rows = [
    { key: 'home', label: t('studio.ws.page.home'), path: studio.state.publicPath, editable: true },
    { key: 'menu', label: t('studio.ws.page.menu'), path: studioPagePath(studio.state.publicPath, 'menu'), editable: true },
    { key: 'order', label: t('studio.ws.page.order'), path: studioPagePath(studio.state.publicPath, 'order'), editable: true },
    { key: 'reserve', label: t('studio.ws.page.reserve'), path: `/reserve/${slug}`, editable: false },
  ] as const;
  return (
    <ul className="ws-list">
      {rows.map((r) => (
        <li key={r.key} data-current={r.key === studio.page || undefined}>
          {r.editable ? <button type="button" className="ws-list-main ws-list-pick" aria-pressed={r.key === studio.page} onClick={() => studio.selectPage(r.key)}>
            <strong>{r.label}</strong>
          </button> : <span className="ws-list-main"><strong>{r.label}</strong></span>}
          {r.key === studio.page ? <span className="badge">{t('studio.ws.page.editing')}</span>
            : !r.editable && <a className="btn btn-sm btn-ghost" href={r.path} target="_blank" rel="noopener">{t('studio.ws.page.open')} ↗</a>}
        </li>
      ))}
    </ul>
  );
}

export function guestSectionTitle(section: GuestPageSection, locale: 'en' | 'ar', t: (key: string) => string) {
  if (GUEST_SECTIONS.some((id) => id === section.id)) return t(`studio.pageDesign.section.${section.id}`);
  return (locale === 'ar' ? section.title?.ar || section.title?.en : section.title?.en || section.title?.ar) || t('studio.kind.custom');
}

function GuestSections({ studio }: { studio: Studio }) {
  const { t, locale } = useT();
  const [confirm, dialog] = useConfirm(locale);
  if (studio.page === 'home') return null;
  const page = studio.page;
  const theme = studio.state.website.theme;
  const design = theme.guestPages?.[page] ?? {};
  const sections = guestPageSections(design);
  const locked = !studio.canWrite || studio.hasUnsavedChanges || studio.isSaving;
  const save = (label: string, next: GuestPageSection[]) => studio.edit(websiteEntry(label, { theme },
    { theme: { ...theme, guestPages: { ...theme.guestPages, [page]: { ...design, sections: next } } } }));
  const add = async () => {
    const id = crypto.randomUUID();
    if (await save(t('studio.ws.h.add', { kind: t('studio.kind.custom') }), [...sections, { id, visible: true }])) studio.select(id);
  };
  const remove = async (section: GuestPageSection) => {
    if (!(await confirm({ title: t('studio.sections.deleteTitle'), body: t('studio.sections.deleteBody'), confirmLabel: t('action.delete'), tone: 'danger' }))) return;
    if (await save(t('studio.ws.h.delete', { name: guestSectionTitle(section, locale, t) }), sections.filter((s) => s.id !== section.id))
        && studio.selected === section.id) studio.select('page-intro');
  };
  return <div className="stack gap-12">
    {dialog}
    <ol className="ws-list ws-sections" aria-label={t('studio.sections.title')}>
      {sections.map((section, index) => {
        const name = guestSectionTitle(section, locale, t);
        const builtIn = GUEST_SECTIONS.some((id) => id === section.id);
        return <li key={section.id} data-hidden={!section.visible || undefined} data-selected={studio.selected === section.id || undefined}>
          <button type="button" className="ws-list-main ws-list-pick" onClick={() => studio.select(section.id)} aria-pressed={studio.selected === section.id}>
            <strong>{name}</strong>
            {!section.visible && <span className="badge badge-warn">{t('studio.sections.hidden')}</span>}
          </button>
          {studio.canWrite && <span className="row gap-2 ws-section-actions">
            <button type="button" className="btn btn-sm btn-ghost" disabled={locked || index === 0} aria-label={t('studio.sections.moveUp', { name })}
              onClick={() => void save(t('studio.ws.h.move', { name }), moved(sections, index, -1))}><Icon icon={ArrowUp} size={14} /></button>
            <button type="button" className="btn btn-sm btn-ghost" disabled={locked || index === sections.length - 1} aria-label={t('studio.sections.moveDown', { name })}
              onClick={() => void save(t('studio.ws.h.move', { name }), moved(sections, index, 1))}><Icon icon={ArrowDown} size={14} /></button>
            <button type="button" className="btn btn-sm btn-ghost" disabled={locked} aria-pressed={!section.visible}
              onClick={() => void save(t(section.visible ? 'studio.ws.h.hide' : 'studio.ws.h.show', { name }), sections.map((s) => s.id === section.id ? { ...s, visible: !s.visible } : s))}>
              {section.visible ? t('studio.sections.hide') : t('studio.sections.show')}
            </button>
            {!builtIn && <button type="button" className="btn btn-sm btn-ghost" disabled={locked} aria-label={`${t('action.delete')} ${name}`} onClick={() => void remove(section)}>✕</button>}
          </span>}
        </li>;
      })}
    </ol>
    {studio.canWrite && <div><button type="button" className="btn btn-primary btn-sm" disabled={locked || sections.length >= 32} onClick={() => void add()}>
      {t('studio.pageDesign.addSection')}
    </button></div>}
  </div>;
}

function Sections({ studio }: { studio: Studio }) {
  const { t, locale } = useT();
  const [confirm, dialog] = useConfirm(locale);
  const [adding, setAdding] = useState<string>('offers');
  const { sections } = studio.state;
  const { history } = studio;
  const order = sections.map((s) => history.refOf(s.id));
  const move = (i: number, dir: -1 | 1) => {
    const next = moved(order, i, dir);
    if (next !== order) void studio.edit(reorderEntry(t('studio.ws.h.move', { name: sectionTitle(sections[i]!, locale, t) }), order, next));
  };
  const add = async () => {
    const ref = `new:${crypto.randomUUID()}`;
    if (await studio.edit(addEntry(t('studio.ws.h.add', { kind: t(`studio.kind.${adding}`) }), ref, { kind: adding, content: {}, isVisible: true }))) {
      studio.select(history.idOf(ref));
    }
  };
  const remove = async (s: SectionRow) => {
    if (!(await confirm({ title: t('studio.sections.deleteTitle'), body: t('studio.sections.deleteBody'), confirmLabel: t('action.delete'), tone: 'danger' }))) return;
    await studio.edit(deleteEntry(t('studio.ws.h.delete', { name: sectionTitle(s, locale, t) }), history.refOf(s.id), s, order));
    if (studio.selected === s.id) studio.select(null);
  };
  return (
    <div className="stack gap-12">
      {dialog}
      {!sections.length ? <p className="fine">{t('studio.sections.emptyBody')}</p> : (
        <ol className="ws-list ws-sections" aria-label={t('studio.sections.title')}>
          {sections.map((s, i) => {
            const name = sectionTitle(s, locale, t);
            return (
              <li key={s.id} data-hidden={!s.isVisible || undefined} data-selected={studio.selected === s.id || undefined}>
                <button type="button" className="ws-list-main ws-list-pick" aria-pressed={studio.selected === s.id} onClick={() => studio.select(s.id)}>
                  <span className="badge">{t(`studio.kind.${s.kind}`)}</span>
                  <strong>{name}</strong>
                  {!s.isVisible && <span className="badge badge-warn">{t('studio.sections.hidden')}</span>}
                </button>
                {studio.canWrite && (
                  <span className="row gap-2 ws-section-actions">
                    <button type="button" className="btn btn-sm btn-ghost" aria-label={t('studio.sections.moveUp', { name })} disabled={i === 0} onClick={() => move(i, -1)}><Icon icon={ArrowUp} size={14} /></button>
                    <button type="button" className="btn btn-sm btn-ghost" aria-label={t('studio.sections.moveDown', { name })} disabled={i === sections.length - 1} onClick={() => move(i, 1)}><Icon icon={ArrowDown} size={14} /></button>
                    <button type="button" className="btn btn-sm btn-ghost" aria-pressed={!s.isVisible}
                      onClick={() => void studio.edit(visibilityEntry(t(s.isVisible ? 'studio.ws.h.hide' : 'studio.ws.h.show', { name }), history.refOf(s.id), !s.isVisible))}>
                      {s.isVisible ? t('studio.sections.hide') : t('studio.sections.show')}
                    </button>
                    <button type="button" className="btn btn-sm btn-ghost" aria-label={`${t('action.delete')} ${name}`} onClick={() => void remove(s)}>✕</button>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {studio.canWrite && (
        <div className="row gap-6">
          <label className="sr-only" htmlFor="ws-add-kind">{t('studio.sections.kind')}</label>
          <select id="ws-add-kind" className="select ws-grow" value={adding} onChange={(e) => setAdding(e.target.value)}>
            {SECTION_KINDS.map((k) => <option key={k} value={k}>{t(`studio.kind.${k}`)}</option>)}
          </select>
          <button type="button" className="btn btn-sm" onClick={() => void add()}>{t('studio.sections.add')}</button>
        </div>
      )}
    </div>
  );
}
