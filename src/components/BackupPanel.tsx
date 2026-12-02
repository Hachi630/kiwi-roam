import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import {
  backupFileName,
  makeBackup,
  mergePlaces,
  newDraws,
  parseBackup,
  SETTINGS_PREFIX,
  type Backup,
} from '../lib/backup';
import { canInstall, install, isIosSafari, isStandalone, subscribeInstall } from '../lib/install';
import { addDraws, loadAllDraws, loadUserPlaces, putUserPlaces, requestPersist } from '../lib/db';

type Pending = { backup: Backup; changed: number; draws: number };

function localSettings(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(SETTINGS_PREFIX)) out[k] = localStorage.getItem(k) ?? '';
    }
  } catch {
    // storage blocked: export what we have
  }
  return out;
}

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Where the data lives, plus export / import of a JSON backup. */
export function BackupPanel() {
  const { t, i18n } = useTranslation();
  const file = useRef<HTMLInputElement>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const installable = useSyncExternalStore(subscribeInstall, canInstall, () => false);
  const standalone = isStandalone();

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted, () => setPersisted(null));
  }, []);

  const exportNow = async () => {
    const backup = makeBackup(await loadUserPlaces(), await loadAllDraws(), localSettings());
    download(JSON.stringify(backup, null, 1), backupFileName());
    setMsg({ kind: 'ok', text: t('backup.exported', { count: backup.places.length }) });
    if (!persisted) setPersisted(await requestPersist());
  };

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setMsg(null);
    try {
      const backup = parseBackup(await f.text());
      const { changed } = mergePlaces(await loadUserPlaces(), backup.places);
      setPending({ backup, changed: changed.length, draws: newDraws(await loadAllDraws(), backup.draws).length });
    } catch {
      setMsg({ kind: 'err', text: t('backup.bad') });
    } finally {
      if (file.current) file.current.value = '';
    }
  };

  const importNow = async () => {
    if (!pending) return;
    setBusy(true);
    const { backup } = pending;
    const { changed } = mergePlaces(await loadUserPlaces(), backup.places);
    await putUserPlaces(changed);
    await addDraws(newDraws(await loadAllDraws(), backup.draws));
    try {
      // never overwrite a setting this device already has
      for (const [k, v] of Object.entries(backup.settings)) if (localStorage.getItem(k) == null) localStorage.setItem(k, v);
    } catch {
      // storage blocked: places and draws are in already
    }
    await requestPersist();
    // simplest way to load the merged data into every view
    window.location.reload();
  };

  const date = (iso: string) => (iso ? new Date(iso).toLocaleDateString(i18n.language) : '?');

  return (
    <section className="panel backup">
      <h2>{t('backup.title')}</h2>
      <p>{t('backup.where')}</p>
      <p className={persisted ? 'backup-state ok' : 'backup-state'}>{persisted ? t('backup.persisted') : t('backup.notPersisted')}</p>
      <div className="backup-actions">
        <button type="button" className="btn btn-small btn-go" onClick={() => void exportNow()}>
          {t('backup.export')}
        </button>
        <button type="button" className="btn btn-small btn-white" onClick={() => file.current?.click()}>
          {t('backup.import')}
        </button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void pick(e.target.files?.[0])} />
      </div>
      {!standalone && (installable || isIosSafari()) && (
        <div className="backup-install">
          <h3>{t('backup.installTitle')}</h3>
          <p>{t('backup.installWhy')}</p>
          {installable ? (
            <button type="button" className="btn btn-small btn-white" onClick={() => void install()}>
              {t('backup.install')}
            </button>
          ) : (
            <p className="backup-ios">{t('backup.installIos')}</p>
          )}
        </div>
      )}
      {pending && (
        <div className="backup-confirm" role="alert">
          <p>
            {t('backup.confirm', {
              date: date(pending.backup.exportedAt),
              total: pending.backup.places.length,
              changed: pending.changed,
            })}
          </p>
          <div className="backup-actions">
            <button type="button" className="btn btn-small btn-go" disabled={busy} onClick={() => void importNow()}>
              {t('backup.doImport')}
            </button>
            <button type="button" className="btn btn-small btn-white" disabled={busy} onClick={() => setPending(null)}>
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}
      {msg && <p className={`backup-msg ${msg.kind}`}>{msg.text}</p>}
    </section>
  );
}
