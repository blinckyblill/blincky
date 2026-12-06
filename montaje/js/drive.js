import { isAllowedEmail } from './money.js';

const FOLDER_NAME = 'BlinckyBill Facturi';
const SCOPE = 'openid email https://www.googleapis.com/auth/drive.file';
const JSON_FILES = ['settings.json', 'clients.json', 'products.json', 'invoices.json'];

function mockEnabled() {
  const host = location.hostname;
  const local = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  const flag = new URLSearchParams(location.search).get('mock');
  return local && (flag === '1' || flag === 'denied');
}

export function backendMode() {
  if (!mockEnabled()) return 'google';
  return new URLSearchParams(location.search).get('mock') === 'denied' ? 'denied' : 'mock';
}

async function googleUser(token) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Nu am putut citi adresa contului Google.');
  return res.json();
}

function revoke(token) {
  const google = window.google;
  if (token && google && google.accounts && google.accounts.oauth2) {
    google.accounts.oauth2.revoke(token, () => {});
  }
}

export function createGoogleBackend(config) {
  let token = '';
  let user = null;
  let folderId = '';
  const fileIds = {};

  const raw = async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) },
    });
    if (res.status === 401) {
      token = '';
      throw new Error('Sesiunea Google a expirat. Conectează-te din nou.');
    }
    return res;
  };

  const findFolder = async () => {
    const q = `name = '${FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&spaces=drive`;
    const res = await raw(url);
    if (!res.ok) throw new Error('Nu am putut căuta dosarul din Drive.');
    const data = await res.json();
    return (data.files && data.files[0] && data.files[0].id) || '';
  };

  const ensureFolder = async () => {
    if (folderId) return folderId;
    folderId = await findFolder();
    if (folderId) return folderId;
    const res = await raw('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder' }),
    });
    if (!res.ok) throw new Error('Nu am putut crea dosarul „BlinckyBill Facturi” în Drive.');
    const data = await res.json();
    folderId = data.id;
    return folderId;
  };

  const findChild = async (name) => {
    if (fileIds[name]) return fileIds[name];
    const parent = await ensureFolder();
    const q = `name = '${name.replace(/'/g, "\\'")}' and '${parent}' in parents and trashed = false`;
    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,webViewLink)`;
    const res = await raw(url);
    if (!res.ok) throw new Error(`Nu am putut citi ${name} din Drive.`);
    const data = await res.json();
    const file = data.files && data.files[0];
    if (file) fileIds[name] = file.id;
    return file ? file.id : '';
  };

  const readJson = async (name) => {
    const id = await findChild(name);
    if (!id) return null;
    const res = await raw(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`);
    if (!res.ok) throw new Error(`Nu am putut deschide ${name}.`);
    return res.json();
  };

  const writeJson = async (name, value) => {
    const parent = await ensureFolder();
    const id = await findChild(name);
    const body = JSON.stringify(value);
    if (id) {
      const res = await raw(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
      if (!res.ok) throw new Error(`Nu am putut actualiza ${name}.`);
      return id;
    }
    const boundary = `montaje_${Date.now()}`;
    const meta = JSON.stringify({ name, mimeType: 'application/json', parents: [parent] });
    const payload = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${boundary}--`;
    const res = await raw('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body: payload,
    });
    if (!res.ok) throw new Error(`Nu am putut salva ${name}.`);
    const created = await res.json();
    fileIds[name] = created.id;
    return created.id;
  };

  return {
    mode: 'google',
    async signIn() {
      const google = window.google;
      if (!google || !google.accounts || !google.accounts.oauth2) {
        throw new Error('Google Identity Services nu s-a încărcat. Verifică conexiunea și reîncarcă pagina.');
      }
      token = await new Promise((resolve, reject) => {
        const client = google.accounts.oauth2.initTokenClient({
          client_id: config.googleClientId,
          scope: SCOPE,
          callback: (response) => {
            if (response && response.access_token) resolve(response.access_token);
            else reject(new Error(response && response.error ? 'Conectarea a fost întreruptă.' : 'Google nu a trimis un token.'));
          },
          error_callback: (err) => reject(new Error(err && err.message ? err.message : 'Conectarea a fost întreruptă.')),
        });
        client.requestAccessToken({ prompt: 'select_account' });
      });
      const profile = await googleUser(token);
      const email = profile.email || '';
      if (!isAllowedEmail(email, config.allowedEmails)) {
        revoke(token);
        token = '';
        const denied = new Error('denied');
        denied.email = email;
        throw denied;
      }
      user = { email, name: profile.name || email };
      return user;
    },
    signOut() {
      revoke(token);
      token = '';
      user = null;
    },
    getUser() { return user; },
    async loadAll(defaults) {
      await ensureFolder();
      const [settings, clients, products, invoices] = await Promise.all(JSON_FILES.map((name) => readJson(name)));
      const data = {
        settings: settings || defaults.settings,
        clients: (clients && clients.clients) || [],
        products: (products && products.products) || [],
        invoices: (invoices && invoices.invoices) || [],
      };
      if (!settings) await writeJson('settings.json', data.settings);
      if (!clients) await writeJson('clients.json', { clients: [] });
      if (!products) await writeJson('products.json', { products: [] });
      if (!invoices) await writeJson('invoices.json', { invoices: [] });
      return data;
    },
    async saveSettings(settings) { await writeJson('settings.json', settings); },
    async saveClients(clients) { await writeJson('clients.json', { clients }); },
    async saveProducts(products) { await writeJson('products.json', { products }); },
    async saveInvoices(invoices) { await writeJson('invoices.json', { invoices }); },
    async savePdf(filename, blob, existingId) {
      const parent = await ensureFolder();
      const type = blob.type || 'application/pdf';
      if (existingId) {
        const res = await raw(`https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=media`, {
          method: 'PATCH',
          headers: { 'Content-Type': type },
          body: blob,
        });
        if (!res.ok) throw new Error('Nu am putut actualiza PDF-ul în Drive.');
        return { id: existingId, name: filename };
      }
      const boundary = `pdf_${Date.now()}`;
      const meta = JSON.stringify({ name: filename, mimeType: type, parents: [parent] });
      const header = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: ${type}\r\n\r\n`;
      const footer = `\r\n--${boundary}--`;
      const payload = new Blob([header, blob, footer]);
      const res = await raw('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body: payload,
      });
      if (!res.ok) throw new Error('Nu am putut salva PDF-ul în Drive.');
      const created = await res.json();
      return { id: created.id, name: filename };
    },
    async shareFile(id) {
      const res = await raw(`https://www.googleapis.com/drive/v3/files/${id}/permissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'reader', type: 'anyone' }),
      });
      if (!res.ok) throw new Error('Nu am putut face linkul PDF-ului accesibil.');
      const meta = await raw(`https://www.googleapis.com/drive/v3/files/${id}?fields=webViewLink`);
      if (!meta.ok) throw new Error('Nu am putut citi linkul din Drive.');
      const data = await meta.json();
      return data.webViewLink || '';
    },
    async downloadFile(id) {
      const res = await raw(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`);
      if (!res.ok) throw new Error('Nu am putut descărca PDF-ul.');
      return res.blob();
    },
    async trashFile(id) {
      if (!id) return;
      await raw(`https://www.googleapis.com/drive/v3/files/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trashed: true }),
      });
    },
  };
}

export function createMockBackend(config) {
  const key = 'montaje-mock-v1';
  const denied = backendMode() === 'denied';
  const files = new Map();
  let user = null;

  const read = () => {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); }
    catch (err) { return null; }
  };
  const write = (data) => localStorage.setItem(key, JSON.stringify(data));
  const ensure = (defaults) => {
    const current = read();
    if (current && current.settings) return current;
    const fresh = {
      settings: defaults.settings,
      clients: [],
      products: [],
      invoices: [],
    };
    write(fresh);
    return fresh;
  };

  return {
    mode: denied ? 'denied' : 'mock',
    async signIn() {
      user = denied
        ? { email: 'alt-cont@example.com', name: 'Alt cont' }
        : { email: 'contactblinckybill@gmail.com', name: 'BlinckyBill' };
      if (!isAllowedEmail(user.email, config.allowedEmails)) {
        const error = new Error('denied');
        error.email = user.email;
        user = null;
        throw error;
      }
      return user;
    },
    signOut() { user = null; },
    getUser() { return user; },
    async loadAll(defaults) { return ensure(defaults); },
    async saveSettings(settings) { const data = ensure({ settings }); data.settings = settings; write(data); },
    async saveClients(clients) { const data = ensure({ settings: {} }); data.clients = clients; write(data); },
    async saveProducts(products) { const data = ensure({ settings: {} }); data.products = products; write(data); },
    async saveInvoices(invoices) { const data = ensure({ settings: {} }); data.invoices = invoices; write(data); },
    async savePdf(filename, blob, existingId) {
      const id = existingId || `mock-${crypto.randomUUID()}`;
      files.set(id, blob);
      return { id, name: filename };
    },
    async shareFile(id) {
      const blob = files.get(id);
      if (!blob) return '';
      return URL.createObjectURL(blob);
    },
    async downloadFile(id) {
      const blob = files.get(id);
      if (!blob) throw new Error('PDF-ul de probă nu mai este în această sesiune.');
      return blob;
    },
    async trashFile(id) { files.delete(id); },
  };
}

export function createBackend(config) {
  return backendMode() === 'google' ? createGoogleBackend(config) : createMockBackend(config);
}
