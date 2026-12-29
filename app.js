(() => {
  'use strict';

  const STORAGE_KEY = 'crm-central-data-v1';
  const VERSION = 1;
  const byId = (id) => document.getElementById(id);
  const content = byId('app-content');
  const status = byId('status');
  const storageAlert = byId('storage-alert');
  const nav = byId('primary-nav');
  const money = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const uid = () => globalThis.crypto?.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const blankState = () => ({
    version: VERSION,
    companies: [], contacts: [], opportunities: [], tasks: [], activities: [],
    stages: [
      { id: uid(), name: 'Qualified', classification: 'open', order: 0 },
      { id: uid(), name: 'Proposal', classification: 'open', order: 1 },
      { id: uid(), name: 'Won', classification: 'won', order: 2 },
      { id: uid(), name: 'Lost', classification: 'lost', order: 3 }
    ]
  });
  let state = blankState();
  let route = 'dashboard';
  // Set when stored data could not be loaded; raw is null if it could not even be read.
  let loadFailure = null;
  let reportFilter = { from: '', to: '' };
  let listFilter = { contacts: {}, companies: {} };
  let pipelineFilter = { query: '', type: 'all', sort: 'title' };
  let workFilter = { query: '', priority: 'all', sort: 'dueDate' };

  const txt = (value) => String(value ?? '');
  const node = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text !== undefined && text !== null) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  const button = (label, action, className = '') => {
    const el = node('button', label, className);
    el.type = 'button';
    el.addEventListener('click', action);
    return el;
  };
  const link = (label, href, className = '') => {
    const el = node('a', label, className);
    el.href = href;
    return el;
  };
  const section = (title, className = 'panel') => {
    const el = node('section', undefined, className);
    el.append(node('h2', title));
    return el;
  };
  const setStatus = (message) => { status.textContent = message; status.hidden = !message; };
  const showStorageError = (message) => {
    storageAlert.textContent = message;
    storageAlert.hidden = false;
  };
  const hideStorageError = () => { storageAlert.hidden = true; storageAlert.textContent = ''; };
  const escHash = (kind, id) => `#${kind}:${encodeURIComponent(id)}`;
  const moneyText = (value) => money.format(Number(value) || 0);
  const dateText = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString() : 'Not set';
  const sortedByName = (items) => [...items].sort((a, b) => a.name.localeCompare(b.name));
  const companyName = (id) => state.companies.find((item) => item.id === id)?.name || 'No company linked';
  const contactName = (id) => {
    const item = state.contacts.find((entry) => entry.id === id);
    return item ? `${item.firstName} ${item.lastName}`.trim() : 'No contact linked';
  };
  const opportunityTitle = (id) => state.opportunities.find((item) => item.id === id)?.title || 'No opportunity linked';
  const stageFor = (id) => state.stages.find((stage) => stage.id === id);
  const clsFor = (id) => stageFor(id)?.classification || 'open';
  const allIdsUnique = (collections) => {
    const ids = collections.flatMap((collection) => collection.map((item) => item.id));
    return ids.every((id) => typeof id === 'string' && id.length > 0) && new Set(ids).size === ids.length;
  };
  const dateValid = (value) => {
    if (value === '') return true;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  };

  function validateState(candidate) {
    const fail = (message) => { throw new Error(message); };
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate) || candidate.version !== VERSION) fail('Unsupported backup version or data format.');
    for (const key of ['companies', 'contacts', 'opportunities', 'tasks', 'activities', 'stages']) {
      if (!Array.isArray(candidate[key])) fail(`Backup is missing a valid ${key} list.`);
    }
    const { companies, contacts, opportunities, tasks, activities, stages } = candidate;
    if (!allIdsUnique([companies, contacts, opportunities, tasks, activities, stages])) fail('Every record must have a unique ID.');
    if (!stages.length || stages.some((s) => !s || typeof s.name !== 'string' || !s.name.trim() || !['open', 'won', 'lost'].includes(s.classification) || !Number.isInteger(s.order))) fail('Pipeline stages have invalid names or classifications.');
    for (const classification of ['open', 'won', 'lost']) if (!stages.some((s) => s.classification === classification)) fail(`At least one ${classification} stage is required.`);
    if (new Set(stages.map((s) => s.name.trim().toLowerCase())).size !== stages.length) fail('Pipeline stage names must be unique.');
    const companyIds = new Set(companies.map((x) => x.id));
    const contactIds = new Set(contacts.map((x) => x.id));
    const opportunityIds = new Set(opportunities.map((x) => x.id));
    const checkString = (obj, key) => typeof obj[key] === 'string';
    for (const c of companies) {
      if (!c || !checkString(c, 'name') || !c.name.trim() || !checkString(c, 'email') || !checkString(c, 'phone') || !checkString(c, 'address') || !checkString(c, 'website') || !checkString(c, 'notes') || !Array.isArray(c.tags) || c.tags.some((tag) => typeof tag !== 'string') || typeof c.archived !== 'boolean') fail('A company has invalid fields.');
      if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) fail('A company email address is invalid.');
      if (c.website && !validWebsite(c.website)) fail('A company website is invalid.');
    }
    for (const c of contacts) {
      if (!c || !checkString(c, 'firstName') || !c.firstName.trim() || !checkString(c, 'lastName') || !c.lastName.trim() || !checkString(c, 'email') || !checkString(c, 'phone') || !checkString(c, 'address') || !checkString(c, 'website') || !checkString(c, 'notes') || !Array.isArray(c.tags) || c.tags.some((tag) => typeof tag !== 'string') || typeof c.archived !== 'boolean') fail('A contact has invalid fields.');
      if (c.companyId && !companyIds.has(c.companyId)) fail('A contact refers to a company that does not exist.');
      if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) fail('A contact email address is invalid.');
      if (c.website && !validWebsite(c.website)) fail('A contact website is invalid.');
    }
    const stageIds = new Set(stages.map((s) => s.id));
    for (const o of opportunities) {
      if (!o || !checkString(o, 'title') || !o.title.trim() || !['lead', 'opportunity'].includes(o.type) || !(o.contactId === '' || contactIds.has(o.contactId)) || !(o.companyId === '' || companyIds.has(o.companyId)) || !stageIds.has(o.stageId) || !checkString(o, 'owner') || !checkString(o, 'notes') || typeof o.value !== 'number' || !Number.isFinite(o.value) || o.value < 0 || !dateValid(o.closeDate)) fail('A lead or opportunity has invalid fields or references.');
    }
    for (const t of tasks) {
      if (!t || !checkString(t, 'title') || !t.title.trim() || !dateValid(t.dueDate) || !t.dueDate || !['low', 'normal', 'high'].includes(t.priority) || typeof t.completed !== 'boolean' || !(t.contactId === '' || contactIds.has(t.contactId)) || !(t.companyId === '' || companyIds.has(t.companyId)) || !(t.opportunityId === '' || opportunityIds.has(t.opportunityId))) fail('A task has invalid fields or references.');
    }
    for (const a of activities) {
      if (!a || !['call', 'meeting', 'email', 'note'].includes(a.type) || !checkString(a, 'content') || !a.content.trim() || !dateValid(a.date) || !a.date || !(a.contactId === '' || contactIds.has(a.contactId)) || !(a.companyId === '' || companyIds.has(a.companyId)) || !(a.opportunityId === '' || opportunityIds.has(a.opportunityId))) fail('An activity has invalid fields or references.');
      if (!hasLink(a) && a.unlinkedByDeletion !== true) fail('An activity must link to a contact, company or pipeline record.');
    }
    return candidate;
  }
  // Activities may only be linkless when a deletion removed their last link; this flag records that.
  function markUnlinked(activities) {
    for (const a of activities) if (a && !hasLink(a)) a.unlinkedByDeletion = true;
  }
  function validWebsite(value) {
    try {
      const url = new URL(value.includes('://') ? value : `https://${value}`);
      return ['http:', 'https:'].includes(url.protocol) && !!url.hostname.includes('.');
    } catch { return false; }
  }
  function loadState() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const stored = JSON.parse(raw);
        // Data saved before the flag existed must stay loadable.
        if (Array.isArray(stored?.activities)) markUnlinked(stored.activities);
        state = validateState(stored);
      }
    } catch (error) {
      const recovery = raw === null
        ? 'Allow browser storage for this site, then reload.'
        : 'In Settings, export the stored data for safekeeping, then import a valid backup to replace it.';
      const message = `Could not load CRM data from browser storage. Saving is blocked so the stored data is not overwritten. ${recovery} ${error instanceof Error ? error.message : ''}`.trim();
      loadFailure = { raw, message };
      showStorageError(message);
    }
  }
  function commit(candidate, successMessage, rerender = true) {
    if (loadFailure) {
      showStorageError(loadFailure.message);
      setStatus('Save failed. Your changes were not saved.');
      return false;
    }
    try {
      validateState(candidate);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(candidate));
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Browser storage is unavailable or full.';
      showStorageError(`Could not save your changes. Browser storage may be unavailable or full; your changes were not saved. ${detail}`);
      setStatus('Save failed. Your changes were not saved.');
      return false;
    }
    state = candidate;
    hideStorageError();
    if (successMessage) setStatus(successMessage);
    if (rerender) render();
    return true;
  }
  function update(mutator, successMessage, rerender = true) {
    const candidate = JSON.parse(JSON.stringify(state));
    mutator(candidate);
    return commit(candidate, successMessage, rerender);
  }
  function setRoute(hash) {
    const value = (hash || '#dashboard').slice(1);
    const [kind, ...idParts] = value.split(':');
    route = idParts.length ? `${kind}:${decodeURIComponent(idParts.join(':'))}` : kind;
    render();
  }

  function heading(title, description = '', action) {
    const wrap = node('div', undefined, 'page-heading');
    const left = node('div');
    left.append(node('h1', title));
    if (description) left.append(node('p', description, 'subheading'));
    wrap.append(left);
    if (action) wrap.append(action);
    content.append(wrap);
  }
  function empty(title, detail, action) {
    const box = node('div', undefined, 'empty');
    box.append(node('strong', title), node('span', detail));
    if (action) { const actions = node('div', undefined, 'actions'); actions.style.justifyContent = 'center'; actions.style.marginTop = '.8rem'; actions.append(action); box.append(actions); }
    return box;
  }
  function badge(text, kind = '') { return node('span', text, `badge ${kind}`.trim()); }
  function card(title, description = '') {
    const article = node('article', undefined, 'record-card');
    const main = node('div', undefined, 'record-main');
    main.append(node('h3', title));
    if (description) main.append(node('p', description, 'muted'));
    article.append(main);
    return { article, main };
  }
  function detailLink(label, kind, id) { return link(label, escHash(kind, id)); }
  function activeContactOptions() { return state.contacts.filter((x) => !x.archived); }
  function activeCompanyOptions() { return state.companies.filter((x) => !x.archived); }
  function fullName(item) { return `${item.firstName} ${item.lastName}`.trim(); }
  function linkedSummary(record) {
    const parts = [];
    if (record.contactId) parts.push(contactName(record.contactId));
    if (record.companyId) parts.push(companyName(record.companyId));
    if (record.opportunityId) parts.push(opportunityTitle(record.opportunityId));
    // Activities cannot be edited, so only other records get the relinking hint.
    return parts.join(' · ') || (record.content === undefined ? 'Unlinked — edit to associate a contact or company' : 'Unlinked');
  }
  const hasLink = (record) => Boolean(record.contactId || record.companyId || record.opportunityId);
  function relatedLink(activity) {
    const [kind, id] = activity.contactId ? ['contact', activity.contactId] : activity.companyId ? ['company', activity.companyId] : ['opportunity', activity.opportunityId];
    return detailLink('View related record', kind, id);
  }
  function detailsList(entries) {
    const dl = node('dl', undefined, 'detail-grid');
    for (const [label, value] of entries) {
      dl.append(node('dt', label), node('dd', value || 'Not set'));
    }
    return dl;
  }
  function actionButtons(items) {
    const wrap = node('div', undefined, 'actions');
    for (const item of items) wrap.append(item);
    return wrap;
  }
  function formField(form, labelText, name, value = '', options = {}) {
    const wrap = node('div', undefined, `field${options.wide ? ' wide' : ''}`);
    const id = `field-${name}`;
    const label = node('label', `${labelText}${options.required ? ' *' : ''}`);
    label.htmlFor = id;
    let input;
    if (options.choices) {
      input = node('select');
      const first = document.createElement('option');
      first.value = '';
      first.textContent = options.placeholder || 'Choose…';
      input.append(first);
      for (const choice of options.choices) {
        const opt = document.createElement('option');
        opt.value = choice.value;
        opt.textContent = choice.label;
        input.append(opt);
      }
    } else if (options.textarea) {
      input = node('textarea');
    } else {
      input = node('input');
      input.type = options.type || 'text';
    }
    input.id = id;
    input.name = name;
    input.value = value ?? '';
    if (options.required) input.required = true;
    if (options.min !== undefined) input.min = String(options.min);
    if (options.step) input.step = options.step;
    if (options.maxLength) input.maxLength = options.maxLength;
    if (options.help) {
      const help = node('span', options.help, 'help');
      help.id = `${id}-help`;
      input.setAttribute('aria-describedby', help.id);
      wrap.append(label, input, help);
    } else wrap.append(label, input);
    wrap.append(node('span', '', 'field-error'));
    form.append(wrap);
    return input;
  }
  function addErrors(form, errors) {
    form.querySelectorAll('.field-error').forEach((el) => { el.textContent = ''; });
    form.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));
    const first = [];
    for (const [name, message] of Object.entries(errors)) {
      const input = form.elements.namedItem(name);
      if (!input) continue;
      input.setAttribute('aria-invalid', 'true');
      const errorEl = input.closest('.field')?.querySelector('.field-error');
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.id = `${input.id}-error`;
        const described = input.getAttribute('aria-describedby');
        input.setAttribute('aria-describedby', [described, errorEl.id].filter(Boolean).join(' '));
      }
      first.push(input);
    }
    let summary = form.querySelector('.form-error');
    if (!summary) { summary = node('p', undefined, 'form-error'); summary.setAttribute('role', 'alert'); form.prepend(summary); }
    summary.textContent = first.length ? 'Please correct the highlighted fields and try again.' : '';
    first[0]?.focus();
    return first.length > 0;
  }
  function nativeErrors(form) {
    const errors = {};
    for (const input of form.querySelectorAll('input,select,textarea')) {
      if (!input.checkValidity()) {
        let message = 'Please enter a valid value.';
        if (input.validity.valueMissing) message = 'This field is required.';
        else if (input.validity.typeMismatch && input.type === 'email') message = 'Enter a valid email address.';
        else if (input.validity.typeMismatch && input.type === 'url') message = 'Enter a valid website URL.';
        else if (input.validity.rangeUnderflow) message = 'Value must be zero or greater.';
        errors[input.name] = message;
      }
    }
    return errors;
  }
  function formShell(title, onCancel) {
    heading(title);
    const form = node('form', undefined, 'form-card');
    form.noValidate = true;
    const fields = node('div', undefined, 'form-grid');
    form.append(fields);
    const actions = node('div', undefined, 'form-actions');
    const save = node('button', 'Save', 'primary'); save.type = 'submit';
    const cancel = button('Cancel', onCancel);
    actions.append(save, cancel);
    form.append(actions);
    content.append(form);
    return { form, fields, actions };
  }
  function safeSubmit(form, extraValidator, callback) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const errors = nativeErrors(form);
      Object.assign(errors, extraValidator ? extraValidator(form) : {});
      if (addErrors(form, errors)) return;
      callback(new FormData(form));
    });
  }
  const val = (data, name) => txt(data.get(name)).trim();
  const optionChoices = (items, labelFn) => items.map((item) => ({ value: item.id, label: labelFn(item) }));
  function contactCompanyChoices(currentId) {
    const companies = [...activeCompanyOptions()];
    const existing = state.companies.find((x) => x.id === currentId);
    if (existing && existing.archived) companies.push(existing);
    return optionChoices(companies, (x) => `${x.name}${x.archived ? ' (archived)' : ''}`);
  }
  function stageChoices() { return [...state.stages].sort((a, b) => a.order - b.order).map((s) => ({ value: s.id, label: `${s.name} (${s.classification})` })); }
  function recordActions(record, kind, listRoute) {
    const actions = [button('Edit', () => { location.hash = escHash(`${kind}-edit`, record.id); })];
    if (kind === 'contact' || kind === 'company') {
      const collection = kind === 'contact' ? 'contacts' : 'companies';
      const label = kind === 'contact' ? 'Contact' : 'Company';
      if (record.archived) actions.push(button('Restore', () => update((s) => { s[collection].find((x) => x.id === record.id).archived = false; }, `${label} restored.`)));
      else actions.push(button('Archive', () => {
        if (confirm(`Archive this ${kind}? It will be hidden from active lists. Related records will remain.`)) update((s) => { s[collection].find((x) => x.id === record.id).archived = true; }, `${label} archived.`);
      }));
      actions.push(button('Delete', () => deleteEntity(kind, record), 'danger'));
    }
    actions.push(button('Back to list', () => { location.hash = `#${listRoute}`; }));
    return actionButtons(actions);
  }
  function deleteEntity(kind, record) {
    const label = kind === 'contact' ? fullName(record) : record.name;
    if (!confirm(`Delete ${label}? Related records will remain, but links to this ${kind} will be removed${kind === 'company' ? ', including contact-company links' : ''}.`)) return;
    const list = kind === 'contact' ? 'contacts' : 'companies';
    update((s) => {
      s[list] = s[list].filter((x) => x.id !== record.id);
      const field = `${kind}Id`;
      for (const collection of [s.contacts, s.opportunities, s.tasks, s.activities]) {
        for (const item of collection) if (item[field] === record.id) item[field] = '';
      }
      markUnlinked(s.activities);
    }, `${kind === 'contact' ? 'Contact' : 'Company'} deleted; related records were kept and unlinked.`);
    if (!storageAlert.hidden) return;
    location.hash = `#${list}`;
  }

  function renderDashboard() {
    const open = state.opportunities.filter((o) => clsFor(o.stageId) === 'open');
    const overdue = state.tasks.filter((t) => !t.completed && t.dueDate < today());
    const upcoming = state.tasks.filter((t) => !t.completed && t.dueDate >= today());
    heading('Dashboard', 'A quick view of your sales and follow-ups.', button('Add opportunity', () => { location.hash = '#opportunity-new'; }, 'primary'));
    const metrics = node('div', undefined, 'grid metrics');
    const metricData = [
      ['Open opportunities', String(open.length), `Total value: ${moneyText(open.reduce((sum, o) => sum + o.value, 0))}`, '#pipeline'],
      ['Overdue tasks', String(overdue.length), 'Incomplete and past due', '#work'],
      ['Upcoming tasks', String(upcoming.length), 'Due today or later', '#work'],
      ['Contacts', String(state.contacts.filter((c) => !c.archived).length), 'Active contacts', '#contacts']
    ];
    for (const [label, value, sub, href] of metricData) {
      const box = node('div', undefined, 'metric'); box.append(node('span', label, 'label'), node('strong', value, 'value'), link(sub, href)); metrics.append(box);
    }
    content.append(metrics);
    const col = node('div', undefined, 'details');
    const taskPanel = section('Follow-ups');
    if (!overdue.length && !upcoming.length) taskPanel.append(empty('No upcoming tasks.', 'Create a task to keep your next steps visible.', button('Add task', () => { location.hash = '#task-new'; }, 'primary')));
    for (const task of [...overdue, ...upcoming].slice(0, 6)) {
      const item = card(task.title, `${task.dueDate < today() ? 'Overdue' : 'Due'} ${dateText(task.dueDate)} · ${task.priority} priority`);
      item.article.append(detailLink('Open task', 'task', task.id)); taskPanel.append(item.article);
    }
    const activityPanel = section('Recent activity');
    const recent = [...state.activities].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
    if (!recent.length) activityPanel.append(empty('No recent activity yet.', 'Log a call, meeting, email or note when you interact with a customer.', button('Log activity', () => { location.hash = '#activity-new'; }, 'primary')));
    for (const activity of recent) {
      const item = card(activity.type[0].toUpperCase() + activity.type.slice(1), activity.content);
      item.main.append(node('p', `${dateText(activity.date)} · ${linkedSummary(activity)}`, 'muted'));
      if (hasLink(activity)) item.article.append(relatedLink(activity));
      activityPanel.append(item.article);
    }
    col.append(taskPanel, activityPanel); content.append(col);
  }

  function renderDirectory(kind) {
    const isContact = kind === 'contacts';
    const singular = isContact ? 'contact' : 'company';
    const field = isContact ? 'contacts' : 'companies';
    const title = isContact ? 'Contacts' : 'Companies';
    const current = listFilter[field] || (listFilter[field] = {});
    heading(title, isContact ? 'Manage people and their company relationships.' : 'Manage organizations and their customer relationships.', button(`Add ${singular}`, () => { location.hash = `#${singular}-new`; }, 'primary'));
    const toolbar = node('form', undefined, 'toolbar');
    toolbar.noValidate = true;
    const search = formField(toolbar, `Search ${field}`, 'query', current.query || '', { help: 'Search names, email, phone, tags and notes.' });
    search.type = 'search';
    const statusSelect = formField(toolbar, 'Show', 'archived', current.archived || 'active', { choices: [{ value: 'active', label: 'Active' }, { value: 'archived', label: 'Archived' }, { value: 'all', label: 'All' }] });
    const sort = formField(toolbar, 'Sort by', 'sort', current.sort || 'name', { choices: [{ value: 'name', label: 'Name A–Z' }, { value: 'recent', label: 'Recently added' }] });
    if (isContact) formField(toolbar, 'Company', 'company', current.company || '', { choices: [{ value: '', label: 'All companies' }, ...optionChoices(state.companies, (x) => `${x.name}${x.archived ? ' (archived)' : ''}`)] });
    else formField(toolbar, 'Website', 'website', current.website || '', { choices: [{ value: '', label: 'Any' }, { value: 'yes', label: 'Has website' }, { value: 'no', label: 'No website' }] });
    const apply = node('button', 'Apply filters', 'primary'); apply.type = 'submit'; toolbar.append(apply);
    toolbar.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(toolbar);
      current.query = val(data, 'query'); current.archived = val(data, 'archived'); current.sort = val(data, 'sort');
      current.company = val(data, 'company'); current.website = val(data, 'website');
      render();
    });
    content.append(toolbar);
    const query = (current.query || '').toLocaleLowerCase();
    let records = state[field].filter((item) => current.archived === 'all' || (current.archived === 'archived' ? item.archived : !item.archived));
    if (isContact && current.company) records = records.filter((x) => x.companyId === current.company);
    if (!isContact && current.website) records = records.filter((x) => current.website === 'yes' ? !!x.website : !x.website);
    if (query) records = records.filter((item) => Object.values(item).flat().join(' ').toLocaleLowerCase().includes(query));
    records.sort((a, b) => current.sort === 'recent' ? txt(b.createdAt).localeCompare(txt(a.createdAt)) : (isContact ? fullName(a) : a.name).localeCompare(isContact ? fullName(b) : b.name));
    const list = node('div', undefined, 'record-list');
    if (!records.length) list.append(empty(state[field].length ? 'No records match your search or filters.' : `No ${field} yet.`, state[field].length ? 'Try changing your search or filters.' : `Add a ${singular} to get started.`, state[field].length ? button('Clear filters', () => { listFilter[field] = {}; render(); }) : button(`Add ${singular}`, () => { location.hash = `#${singular}-new`; }, 'primary')));
    for (const record of records) {
      const name = isContact ? fullName(record) : record.name;
      const description = [record.email, record.phone, isContact ? (record.companyId ? companyName(record.companyId) : 'No company linked') : record.website, record.archived ? 'Archived' : ''].filter(Boolean).join(' · ');
      const item = card(name, description);
      item.article.append(detailLink('View details', isContact ? 'contact' : 'company', record.id));
      list.append(item.article);
    }
    content.append(list);
  }

  function renderEntityDetail(kind, id) {
    const isContact = kind === 'contact';
    const isCompany = kind === 'company';
    const record = (isContact ? state.contacts : state.companies).find((x) => x.id === id);
    if (!record) { heading('Record not found'); content.append(empty('This record is no longer available.', 'It may have been deleted.', link('Back to list', `#${isContact ? 'contacts' : 'companies'}`, 'button'))); return; }
    const title = isContact ? fullName(record) : record.name;
    heading(title, `${isContact ? 'Contact' : 'Company'} details`, recordActions(record, kind, isContact ? 'contacts' : 'companies'));
    const layout = node('div', undefined, 'details');
    const details = section('Details');
    details.append(detailsList(isContact ? [
      ['Email', record.email], ['Phone', record.phone], ['Address', record.address], ['Website', record.website], ['Company', record.companyId ? companyName(record.companyId) : 'No company linked'], ['Tags', record.tags.join(', ')], ['Notes', record.notes], ['Status', record.archived ? 'Archived' : 'Active']
    ] : [
      ['Email', record.email], ['Phone', record.phone], ['Address', record.address], ['Website', record.website], ['Tags', record.tags.join(', ')], ['Notes', record.notes], ['Status', record.archived ? 'Archived' : 'Active']
    ]));
    if (isContact && record.companyId) details.append(detailLink(`View ${companyName(record.companyId)}`, 'company', record.companyId));
    if (isCompany) {
      const people = state.contacts.filter((c) => c.companyId === id);
      const p = node('p', 'Contacts: ');
      if (people.length) people.forEach((c, i) => { if (i) p.append(document.createTextNode(', ')); p.append(detailLink(fullName(c), 'contact', c.id)); });
      else p.append(document.createTextNode('No linked contacts.'));
      details.append(p);
    }
    const related = section('Related records');
    const companyContactIds = new Set(isCompany ? state.contacts.filter((contact) => contact.companyId === id).map((contact) => contact.id) : []);
    const matches = (item) => isContact ? item.contactId === id : item.companyId === id || companyContactIds.has(item.contactId);
    const opps = state.opportunities.filter(matches);
    const acts = state.activities.filter(matches);
    const tasks = state.tasks.filter(matches);
    if (!opps.length && !acts.length && !tasks.length) related.append(empty('No related records yet.', 'Related opportunities, tasks and activity will appear here.'));
    for (const opp of opps) related.append(detailLink(`${opp.title} · ${stageFor(opp.stageId)?.name || 'Unknown stage'} · ${moneyText(opp.value)}`, 'opportunity', opp.id));
    for (const task of tasks) related.append(node('p', `${task.completed ? 'Completed' : `Due ${dateText(task.dueDate)}`} · ${task.title}`));
    for (const activity of acts) related.append(node('p', `${dateText(activity.date)} · ${activity.type}: ${activity.content}`));
    layout.append(details, related); content.append(layout);
  }

  function renderOpportunityForm(id, typeDefault) {
    const editing = !!id;
    const old = editing ? state.opportunities.find((x) => x.id === id) : null;
    if (editing && !old) { location.hash = '#pipeline'; return; }
    const type = old?.type || typeDefault || 'opportunity';
    const { form, fields } = formShell(editing ? `Edit ${old.type}` : `Add ${type}`, () => { location.hash = editing ? escHash('opportunity', id) : '#pipeline'; });
    formField(fields, 'Title', 'title', old?.title || '', { required: true, wide: true, maxLength: 180 });
    formField(fields, 'Record type', 'type', old?.type || type, { choices: [{ value: 'lead', label: 'Lead' }, { value: 'opportunity', label: 'Opportunity' }], required: true });
    formField(fields, 'Stage', 'stageId', old?.stageId || state.stages.find((s) => s.classification === 'open').id, { choices: stageChoices(), required: true });
    formField(fields, 'Contact', 'contactId', old?.contactId || '', { choices: [{ value: '', label: 'No contact' }, ...optionChoices([...activeContactOptions(), ...(old?.contactId && state.contacts.find((x) => x.id === old.contactId)?.archived ? [state.contacts.find((x) => x.id === old.contactId)] : [])], fullName)] });
    formField(fields, 'Company', 'companyId', old?.companyId || '', { choices: [{ value: '', label: 'No company' }, ...contactCompanyChoices(old?.companyId)] });
    formField(fields, 'Value (USD)', 'value', old ? String(old.value) : '0', { type: 'number', min: 0, step: '0.01', help: 'Leave blank if unknown; blank values count as zero.' });
    formField(fields, 'Expected close date', 'closeDate', old?.closeDate || '', { type: 'date' });
    formField(fields, 'Owner', 'owner', old?.owner || '');
    formField(fields, 'Notes', 'notes', old?.notes || '', { textarea: true, wide: true });
    safeSubmit(form, (f) => {
      const errors = {};
      if (!f.elements.contactId.value && !f.elements.companyId.value) errors.contactId = 'Link at least one contact or company.';
      return errors;
    }, (data) => {
      const item = { id: old?.id || uid(), title: val(data, 'title'), type: val(data, 'type'), stageId: val(data, 'stageId'), contactId: val(data, 'contactId'), companyId: val(data, 'companyId'), value: Number(val(data, 'value')), closeDate: val(data, 'closeDate'), owner: val(data, 'owner'), notes: val(data, 'notes'), createdAt: old?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
      if (commitOpportunity(item, editing)) location.hash = escHash('opportunity', item.id);
    });
  }
  function commitOpportunity(item, editing) {
    const candidate = JSON.parse(JSON.stringify(state));
    if (editing) candidate.opportunities[candidate.opportunities.findIndex((x) => x.id === item.id)] = item;
    else candidate.opportunities.push(item);
    return commit(candidate, `${item.type === 'lead' ? 'Lead' : 'Opportunity'} saved.`);
  }

  function renderPipeline() {
    heading('Pipeline', 'Current leads and opportunities grouped by stage. Move records with the stage selector.', button('Add opportunity', () => { location.hash = '#opportunity-new'; }, 'primary'));
    const intro = node('p', 'Open, won and lost labels describe each record’s current stage. Stage totals include current records only.', 'muted'); content.append(intro);
    const toolbar = node('form', undefined, 'toolbar'); toolbar.noValidate = true;
    const search = formField(toolbar, 'Search pipeline', 'query', pipelineFilter.query, { help: 'Search titles, links, owners and notes.' }); search.type = 'search';
    formField(toolbar, 'Record type', 'type', pipelineFilter.type, { choices: [{ value: 'all', label: 'All types' }, { value: 'lead', label: 'Leads' }, { value: 'opportunity', label: 'Opportunities' }] });
    formField(toolbar, 'Sort by', 'sort', pipelineFilter.sort, { choices: [{ value: 'title', label: 'Title A–Z' }, { value: 'value', label: 'Value (high to low)' }, { value: 'closeDate', label: 'Expected close date' }] });
    const apply = node('button', 'Apply filters', 'primary'); apply.type = 'submit'; toolbar.append(apply);
    toolbar.addEventListener('submit', (event) => {
      event.preventDefault(); const data = new FormData(toolbar);
      pipelineFilter = { query: val(data, 'query'), type: val(data, 'type'), sort: val(data, 'sort') }; render();
    });
    content.append(toolbar);
    const query = pipelineFilter.query.toLocaleLowerCase();
    const filteredRecords = state.opportunities.filter((item) => (pipelineFilter.type === 'all' || item.type === pipelineFilter.type) && (!query || [item.title, linkedSummary(item), item.owner, item.notes].join(' ').toLocaleLowerCase().includes(query)));
    filteredRecords.sort((a, b) => pipelineFilter.sort === 'value' ? b.value - a.value : pipelineFilter.sort === 'closeDate' ? (a.closeDate || '9999').localeCompare(b.closeDate || '9999') : a.title.localeCompare(b.title));
    const board = node('div', undefined, 'stage-board');
    const stages = [...state.stages].sort((a, b) => a.order - b.order);
    for (const stage of stages) {
      const records = filteredRecords.filter((o) => o.stageId === stage.id);
      const column = node('section', undefined, 'stage-column');
      const head = node('div', undefined, 'panel-heading');
      head.append(node('h2', stage.name), badge(stage.classification, stage.classification)); column.append(head);
      column.append(node('p', `${records.length} records · ${moneyText(records.reduce((sum, r) => sum + r.value, 0))}`, 'stage-summary'));
      if (!records.length) column.append(node('p', 'No records in this stage.', 'muted'));
      for (const record of records) {
        const item = card(record.title, `${record.type === 'lead' ? 'Lead' : 'Opportunity'} · ${linkedSummary(record)} · ${moneyText(record.value)}`);
        item.article.append(detailLink('View details', 'opportunity', record.id));
        const move = node('select'); move.setAttribute('aria-label', `Move ${record.title} to stage`);
        for (const target of stages) { const option = document.createElement('option'); option.value = target.id; option.textContent = `Move to ${target.name} (${target.classification})`; if (target.id === record.stageId) option.selected = true; move.append(option); }
        move.addEventListener('change', () => {
          const selectedStage = move.value;
          if (!update((s) => { s.opportunities.find((o) => o.id === record.id).stageId = selectedStage; }, `Moved “${record.title}” to ${stageFor(selectedStage)?.name || 'stage'}.`)) move.value = record.stageId;
        });
        const actions = node('div', undefined, 'actions'); actions.append(move, button('Edit', () => { location.hash = escHash('opportunity-edit', record.id); }));
        item.article.append(actions); column.append(item.article);
      }
      board.append(column);
    }
    content.append(board);
    const leads = filteredRecords.filter((o) => o.type === 'lead');
    if (leads.length) content.append(node('p', `${leads.length} lead${leads.length === 1 ? '' : 's'} are included in their current stages.`, 'muted'));
    if (!state.opportunities.length) content.append(empty('No opportunities yet. Add one to start your pipeline.', 'Leads can also be added and are grouped by their current stage.', button('Add a lead', () => { location.hash = '#lead-new'; }, 'primary')));
    else if (!filteredRecords.length) content.append(empty('No records match your search or filters.', 'Try another search or clear the pipeline filters.', button('Clear filters', () => { pipelineFilter = { query: '', type: 'all', sort: 'title' }; render(); })));
  }
  function renderOpportunityDetail(id) {
    const record = state.opportunities.find((x) => x.id === id);
    if (!record) { heading('Record not found'); content.append(empty('This pipeline record is no longer available.', '', link('Back to pipeline', '#pipeline', 'button'))); return; }
    const stage = stageFor(record.stageId);
    const actions = actionButtons([button('Edit', () => { location.hash = escHash('opportunity-edit', id); }), button('Delete', () => { if (confirm(`Delete “${record.title}”? This cannot be undone.`)) update((s) => { s.opportunities = s.opportunities.filter((o) => o.id !== id); for (const list of [s.tasks, s.activities]) for (const item of list) if (item.opportunityId === id) item.opportunityId = ''; markUnlinked(s.activities); }, 'Pipeline record deleted.'); }), button('Back to pipeline', () => { location.hash = '#pipeline'; })]);
    heading(record.title, `${record.type === 'lead' ? 'Lead' : 'Opportunity'} · ${stage?.name || 'Stage unavailable'}`, actions);
    const layout = node('div', undefined, 'details');
    const info = section('Details');
    info.append(detailsList([['Type', record.type], ['Stage', stage?.name], ['Status', stage?.classification], ['Value', moneyText(record.value)], ['Expected close', dateText(record.closeDate)], ['Owner', record.owner], ['Contact', record.contactId ? contactName(record.contactId) : 'No contact linked'], ['Company', record.companyId ? companyName(record.companyId) : 'No company linked'], ['Notes', record.notes]]));
    if (record.contactId) info.append(detailLink(`View ${contactName(record.contactId)}`, 'contact', record.contactId));
    if (record.companyId) info.append(detailLink(`View ${companyName(record.companyId)}`, 'company', record.companyId));
    const related = section('Related tasks & activity');
    const tasks = state.tasks.filter((t) => t.opportunityId === id);
    const acts = state.activities.filter((a) => a.opportunityId === id);
    if (!tasks.length && !acts.length) related.append(empty('No related records yet.', 'Create a task or log an activity for this pipeline record.'));
    for (const task of tasks) related.append(node('p', `${task.completed ? 'Completed' : `Due ${dateText(task.dueDate)}`} · ${task.title}`));
    for (const activity of acts) related.append(node('p', `${dateText(activity.date)} · ${activity.type}: ${activity.content}`));
    layout.append(info, related); content.append(layout);
  }

  function renderTaskForm(id) {
    const old = id ? state.tasks.find((x) => x.id === id) : null;
    if (id && !old) { location.hash = '#work'; return; }
    const { form, fields } = formShell(old ? 'Edit task' : 'Add task', () => { location.hash = old ? escHash('task', id) : '#work'; });
    formField(fields, 'Task title', 'title', old?.title || '', { required: true, wide: true });
    formField(fields, 'Due date', 'dueDate', old?.dueDate || today(), { type: 'date', required: true });
    formField(fields, 'Priority', 'priority', old?.priority || 'normal', { choices: [{ value: 'low', label: 'Low' }, { value: 'normal', label: 'Normal' }, { value: 'high', label: 'High' }], required: true });
    formField(fields, 'Contact', 'contactId', old?.contactId || '', { choices: [{ value: '', label: 'No contact' }, ...optionChoices([...activeContactOptions(), ...(old?.contactId && state.contacts.find((x) => x.id === old.contactId)?.archived ? [state.contacts.find((x) => x.id === old.contactId)] : [])], fullName)] });
    formField(fields, 'Company', 'companyId', old?.companyId || '', { choices: [{ value: '', label: 'No company' }, ...contactCompanyChoices(old?.companyId)] });
    formField(fields, 'Pipeline record', 'opportunityId', old?.opportunityId || '', { choices: [{ value: '', label: 'No pipeline record' }, ...optionChoices(state.opportunities, (x) => x.title)] });
    safeSubmit(form, null, (data) => {
      const item = { id: old?.id || uid(), title: val(data, 'title'), dueDate: val(data, 'dueDate'), priority: val(data, 'priority'), contactId: val(data, 'contactId'), companyId: val(data, 'companyId'), opportunityId: val(data, 'opportunityId'), completed: old?.completed || false, createdAt: old?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
      const candidate = JSON.parse(JSON.stringify(state));
      if (old) candidate.tasks[candidate.tasks.findIndex((x) => x.id === old.id)] = item; else candidate.tasks.push(item);
      if (commit(candidate, 'Task saved.')) location.hash = escHash('task', item.id);
    });
  }
  function renderActivityForm() {
    const { form, fields } = formShell('Log activity', () => { location.hash = '#work'; });
    formField(fields, 'Activity type', 'type', 'call', { choices: [{ value: 'call', label: 'Call' }, { value: 'meeting', label: 'Meeting' }, { value: 'email', label: 'Email' }, { value: 'note', label: 'Note' }], required: true });
    formField(fields, 'Date', 'date', today(), { type: 'date', required: true });
    formField(fields, 'Details', 'content', '', { textarea: true, wide: true, required: true });
    formField(fields, 'Contact', 'contactId', '', { choices: [{ value: '', label: 'No contact' }, ...optionChoices(activeContactOptions(), fullName)] });
    formField(fields, 'Company', 'companyId', '', { choices: [{ value: '', label: 'No company' }, ...contactCompanyChoices('')] });
    formField(fields, 'Pipeline record', 'opportunityId', '', { choices: [{ value: '', label: 'No pipeline record' }, ...optionChoices(state.opportunities, (x) => x.title)] });
    safeSubmit(form, (f) => !f.elements.contactId.value && !f.elements.companyId.value && !f.elements.opportunityId.value ? { contactId: 'Link this activity to at least one record.' } : {}, (data) => {
      const item = { id: uid(), type: val(data, 'type'), date: val(data, 'date'), content: val(data, 'content'), contactId: val(data, 'contactId'), companyId: val(data, 'companyId'), opportunityId: val(data, 'opportunityId'), createdAt: new Date().toISOString() };
      if (update((s) => { s.activities.push(item); }, 'Activity saved.')) location.hash = '#work';
    });
  }
  function toggleTask(task) {
    const ok = update((s) => { s.tasks.find((t) => t.id === task.id).completed = !task.completed; }, task.completed ? 'Task reopened.' : 'Task marked complete.');
    return ok;
  }
  function renderWork() {
    heading('Tasks & activity', 'Review follow-ups and keep a dated record of customer interactions.', actionButtons([button('Add task', () => { location.hash = '#task-new'; }, 'primary'), button('Log activity', () => { location.hash = '#activity-new'; })]));
    const toolbar = node('form', undefined, 'toolbar'); toolbar.noValidate = true;
    const search = formField(toolbar, 'Search tasks & activity', 'query', workFilter.query, { help: 'Search task titles and activity details.' }); search.type = 'search';
    formField(toolbar, 'Task priority', 'priority', workFilter.priority, { choices: [{ value: 'all', label: 'All priorities' }, { value: 'high', label: 'High' }, { value: 'normal', label: 'Normal' }, { value: 'low', label: 'Low' }] });
    formField(toolbar, 'Sort tasks by', 'sort', workFilter.sort, { choices: [{ value: 'dueDate', label: 'Due date' }, { value: 'title', label: 'Title A–Z' }] });
    const apply = node('button', 'Apply filters', 'primary'); apply.type = 'submit'; toolbar.append(apply);
    toolbar.addEventListener('submit', (event) => {
      event.preventDefault(); const data = new FormData(toolbar);
      workFilter = { query: val(data, 'query'), priority: val(data, 'priority'), sort: val(data, 'sort') }; render();
    });
    content.append(toolbar);
    const query = workFilter.query.toLocaleLowerCase();
    const matchingTasks = state.tasks.filter((t) => (workFilter.priority === 'all' || t.priority === workFilter.priority) && (!query || [t.title, linkedSummary(t)].join(' ').toLocaleLowerCase().includes(query)));
    const sortTasks = (items) => items.sort((a, b) => workFilter.sort === 'title' ? a.title.localeCompare(b.title) : a.dueDate.localeCompare(b.dueDate));
    const overdue = sortTasks(matchingTasks.filter((t) => !t.completed && t.dueDate < today()));
    const upcoming = sortTasks(matchingTasks.filter((t) => !t.completed && t.dueDate >= today()));
    const complete = sortTasks(matchingTasks.filter((t) => t.completed));
    for (const [title, records, emptyTitle, emptyDetail] of [['Overdue', overdue, 'No overdue tasks.', 'Tasks past their due date appear here.'], ['Upcoming', upcoming, 'No upcoming tasks.', 'Incomplete tasks due today or later appear here.'], ['Completed', complete, 'No completed tasks yet.', 'Completed follow-ups appear here.']]) {
      const panel = section(title);
      if (!records.length) panel.append(node('p', `${emptyTitle} ${emptyDetail}`, 'muted'));
      for (const task of records) {
        const item = card(task.title, `${task.completed ? 'Completed' : `Due ${dateText(task.dueDate)}`} · ${task.priority} priority · ${linkedSummary(task)}`);
        const controls = node('div', undefined, 'actions');
        const checkWrap = node('label', undefined, 'task-check'); const check = document.createElement('input'); check.type = 'checkbox'; check.checked = task.completed; check.setAttribute('aria-label', `${task.completed ? 'Reopen' : 'Mark'} ${task.title} ${task.completed ? 'task' : 'complete'}`); check.addEventListener('change', () => { if (!toggleTask(task)) check.checked = task.completed; }); checkWrap.append(check, node('span', task.completed ? 'Completed' : 'Mark complete')); controls.append(checkWrap, button('Edit', () => { location.hash = escHash('task-edit', task.id); }));
        item.article.append(controls); panel.append(item.article);
      }
      content.append(panel);
    }
    const activityPanel = section('Activity history');
    const activities = [...state.activities].filter((item) => !query || [item.type, item.content, linkedSummary(item)].join(' ').toLocaleLowerCase().includes(query)).sort((a, b) => b.date.localeCompare(a.date));
    if (!activities.length) activityPanel.append(empty('No activity yet.', 'Log calls, meetings, emails or notes against a record.', button('Log activity', () => { location.hash = '#activity-new'; }, 'primary')));
    for (const activity of activities) {
      const item = card(`${activity.type[0].toUpperCase()}${activity.type.slice(1)} · ${dateText(activity.date)}`, activity.content);
      item.main.append(node('p', linkedSummary(activity), 'muted'));
      if (hasLink(activity)) item.article.append(relatedLink(activity));
      activityPanel.append(item.article);
    }
    content.append(activityPanel);
  }
  function renderTaskDetail(id) {
    const task = state.tasks.find((x) => x.id === id);
    if (!task) { heading('Task not found'); content.append(link('Back to tasks', '#work', 'button')); return; }
    heading(task.title, 'Follow-up task', actionButtons([button('Edit', () => { location.hash = escHash('task-edit', id); }), button(task.completed ? 'Reopen task' : 'Complete task', () => toggleTask(task), 'primary'), button('Back to tasks', () => { location.hash = '#work'; })]));
    const box = section('Details'); box.append(detailsList([['Due date', dateText(task.dueDate)], ['Priority', task.priority], ['Status', task.completed ? 'Completed' : 'Incomplete'], ['Contact', task.contactId ? contactName(task.contactId) : 'Not linked'], ['Company', task.companyId ? companyName(task.companyId) : 'Not linked'], ['Pipeline record', task.opportunityId ? opportunityTitle(task.opportunityId) : 'Not linked']]));
    const relatedLinks = node('div', undefined, 'actions');
    if (task.contactId) relatedLinks.append(detailLink(`View ${contactName(task.contactId)}`, 'contact', task.contactId));
    if (task.companyId) relatedLinks.append(detailLink(`View ${companyName(task.companyId)}`, 'company', task.companyId));
    if (task.opportunityId) relatedLinks.append(detailLink(`View ${opportunityTitle(task.opportunityId)}`, 'opportunity', task.opportunityId));
    if (relatedLinks.childElementCount) box.append(relatedLinks);
    content.append(box);
  }

  function renderReports() {
    heading('Reports', 'Current pipeline summary by stage and outcome. This is not historical conversion reporting.');
    const panel = node('form', undefined, 'toolbar'); panel.noValidate = true;
    formField(panel, 'From expected close date', 'from', reportFilter.from, { type: 'date' });
    formField(panel, 'To expected close date', 'to', reportFilter.to, { type: 'date' });
    const actions = node('div', undefined, 'actions'); const apply = node('button', 'Apply dates', 'primary'); apply.type = 'submit'; actions.append(apply, button('Clear dates', () => { reportFilter = { from: '', to: '' }; render(); })); panel.append(actions);
    const note = node('p', 'Dates filter expected close dates. The range is inclusive; undated opportunities appear only when no date filter is set.', 'help'); note.style.gridColumn = '1 / -1'; panel.append(note);
    panel.addEventListener('submit', (event) => {
      event.preventDefault(); const data = new FormData(panel); const from = val(data, 'from'); const to = val(data, 'to');
      const error = panel.querySelector('.form-error'); if (error) error.remove();
      if (from && to && to < from) { const msg = node('p', 'End date must be on or after start date.', 'form-error'); msg.setAttribute('role', 'alert'); panel.append(msg); panel.elements.to.focus(); return; }
      reportFilter = { from, to }; render();
    });
    content.append(panel);
    const hasFilter = !!(reportFilter.from || reportFilter.to);
    const records = state.opportunities.filter((item) => !hasFilter ? true : !!item.closeDate && (!reportFilter.from || item.closeDate >= reportFilter.from) && (!reportFilter.to || item.closeDate <= reportFilter.to));
    const table = node('table', undefined, 'report-table');
    const head = document.createElement('thead'); const tr = document.createElement('tr'); ['Stage', 'Status', 'Records', 'Total value'].forEach((x) => tr.append(node('th', x))); head.append(tr); table.append(head);
    const body = document.createElement('tbody');
    for (const stage of [...state.stages].sort((a, b) => a.order - b.order)) {
      const items = records.filter((o) => o.stageId === stage.id); const row = document.createElement('tr');
      row.append(node('td', stage.name), node('td', stage.classification), node('td', String(items.length)), node('td', moneyText(items.reduce((sum, item) => sum + item.value, 0)))); body.append(row);
    }
    table.append(body);
    const wrap = node('section', undefined, 'panel'); wrap.append(node('h2', 'Pipeline by stage'), table);
    if (!records.length) wrap.append(node('p', 'No pipeline records match this date range.', 'muted'));
    content.append(wrap);
    const summary = section('Won / lost summary');
    for (const classification of ['won', 'lost']) {
      const items = records.filter((item) => clsFor(item.stageId) === classification);
      const p = node('p', `${classification[0].toUpperCase()}${classification.slice(1)}: ${items.length} records · ${moneyText(items.reduce((sum, item) => sum + item.value, 0))}`);
      summary.append(p);
    }
    content.append(summary);
  }

  function renderSettings() {
    heading('Settings', 'Configure pipeline stages and manage your local data.');
    const dataPanel = section('Data management');
    dataPanel.append(node('p', 'Your CRM data is stored in this browser on this device. It is not synchronized, and clearing browser data can erase it. Export backups regularly. This app does not provide authentication, encryption or protection for sensitive customer data.', 'notice warning'));
    dataPanel.append(button('Export backup', exportBackup, 'primary'));
    const importWrap = node('div', undefined, 'field'); importWrap.style.marginTop = '.9rem';
    const importLabel = node('label', 'Import backup (JSON)'); importLabel.htmlFor = 'backup-file';
    const file = node('input'); file.type = 'file'; file.accept = 'application/json,.json'; file.id = 'backup-file';
    const importHelp = node('span', 'Import validates the complete backup, then asks before replacing current CRM data.'); importHelp.className = 'help';
    importWrap.append(importLabel, file, importHelp); dataPanel.append(importWrap);
    file.addEventListener('change', () => importBackup(file));
    content.append(dataPanel);

    const stagesPanel = section('Pipeline stages');
    stagesPanel.append(node('p', 'Stages define whether a record is open, won or lost. Keep at least one stage in each classification.', 'muted'));
    for (const stage of [...state.stages].sort((a, b) => a.order - b.order)) {
      const row = node('form', undefined, 'settings-row'); row.noValidate = true;
      const name = formField(row, 'Stage name', `name-${stage.id}`, stage.name, { required: true });
      const classification = formField(row, 'Classification', `class-${stage.id}`, stage.classification, { required: true, choices: [{ value: 'open', label: 'Open' }, { value: 'won', label: 'Won' }, { value: 'lost', label: 'Lost' }] });
      const controls = node('div', undefined, 'actions');
      const save = node('button', 'Save stage', 'small primary'); save.type = 'submit'; controls.append(save);
      const up = button('↑', () => reorderStage(stage.id, -1), 'small'); up.setAttribute('aria-label', `Move ${stage.name} earlier`);
      const down = button('↓', () => reorderStage(stage.id, 1), 'small'); down.setAttribute('aria-label', `Move ${stage.name} later`);
      controls.append(up, down);
      const remove = button('Remove', () => removeStage(stage.id), 'small danger'); controls.append(remove); row.append(controls);
      row.addEventListener('submit', (event) => {
        event.preventDefault(); const newName = name.value.trim(); const newClass = classification.value;
        if (!newName) { name.setAttribute('aria-invalid', 'true'); name.focus(); return; }
        if (state.stages.some((s) => s.id !== stage.id && s.name.toLowerCase() === newName.toLowerCase())) { name.setAttribute('aria-invalid', 'true'); name.focus(); setStatus('Stage names must be unique.'); return; }
        const oldClassCount = state.stages.filter((s) => s.classification === stage.classification).length;
        if (newClass !== stage.classification && oldClassCount === 1) { classification.focus(); setStatus(`Keep at least one ${stage.classification} stage.`); return; }
        update((s) => { const target = s.stages.find((x) => x.id === stage.id); target.name = newName; target.classification = newClass; }, 'Pipeline stage saved.');
      });
      stagesPanel.append(row);
    }
    const addForm = node('form', undefined, 'form-card'); addForm.style.marginTop = '1rem'; addForm.noValidate = true;
    addForm.append(node('h3', 'Add stage'));
    const fields = node('div', undefined, 'form-grid'); addForm.append(fields);
    formField(fields, 'Stage name', 'stageName', '', { required: true });
    formField(fields, 'Classification', 'classification', 'open', { choices: [{ value: 'open', label: 'Open' }, { value: 'won', label: 'Won' }, { value: 'lost', label: 'Lost' }], required: true });
    const add = node('button', 'Add stage', 'primary'); add.type = 'submit'; addForm.append(add);
    addForm.addEventListener('submit', (event) => {
      event.preventDefault(); const name = addForm.elements.stageName.value.trim(); const classification = addForm.elements.classification.value;
      if (!name) { addForm.elements.stageName.focus(); return; }
      if (state.stages.some((s) => s.name.toLowerCase() === name.toLowerCase())) { setStatus('Stage names must be unique.'); addForm.elements.stageName.focus(); return; }
      update((s) => { s.stages.push({ id: uid(), name, classification, order: Math.max(-1, ...s.stages.map((x) => x.order)) + 1 }); }, 'Pipeline stage added.');
    });
    stagesPanel.append(addForm); content.append(stagesPanel);
  }
  function reorderStage(id, direction) {
    const ordered = [...state.stages].sort((a, b) => a.order - b.order);
    const index = ordered.findIndex((s) => s.id === id); const target = index + direction;
    if (target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    update((s) => { ordered.forEach((stage, order) => { s.stages.find((x) => x.id === stage.id).order = order; }); }, 'Pipeline stage order updated.');
  }
  function removeStage(id) {
    const stage = stageFor(id); if (!stage) return;
    if (state.stages.filter((s) => s.classification === stage.classification).length <= 1) { setStatus(`Cannot remove the last ${stage.classification} stage.`); return; }
    const records = state.opportunities.filter((o) => o.stageId === id);
    let reassignment = '';
    if (records.length) {
      const choices = state.stages.filter((s) => s.id !== id);
      const answer = prompt(`“${stage.name}” contains ${records.length} pipeline record(s). Enter the exact name of the stage to reassign them to: ${choices.map((s) => s.name).join(', ')}`);
      if (answer === null) return;
      reassignment = choices.find((s) => s.name.toLowerCase() === answer.trim().toLowerCase())?.id || '';
      if (!reassignment) { setStatus('Enter one of the listed stage names. No records were changed.'); return; }
    }
    if (!confirm(`Remove the “${stage.name}” stage${records.length ? ` and move ${records.length} record(s) to ${stageFor(reassignment).name}` : ''}?`)) return;
    update((s) => { s.stages = s.stages.filter((x) => x.id !== id); for (const o of s.opportunities) if (o.stageId === id) o.stageId = reassignment; s.stages.sort((a, b) => a.order - b.order).forEach((x, i) => { x.order = i; }); }, 'Pipeline stage removed.');
  }
  function exportBackup() {
    if (loadFailure && loadFailure.raw === null) {
      showStorageError(loadFailure.message);
      setStatus('Backup export failed. Stored data cannot be read.');
      return;
    }
    try {
      const blob = new Blob([loadFailure ? loadFailure.raw : JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = node('a', 'Download backup'); anchor.href = url; anchor.download = `crm-central-${loadFailure ? 'unreadable-data' : 'backup'}-${today()}.json`; document.body.append(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus(loadFailure ? 'Stored data exported as-is. It may need repair before it can be imported.' : 'Backup exported.');
    } catch (error) {
      showStorageError(`Could not export backup. ${error instanceof Error ? error.message : ''}`);
      setStatus('Backup export failed.');
    }
  }
  async function importBackup(input) {
    const file = input.files?.[0]; if (!file) return;
    if (loadFailure && loadFailure.raw === null) {
      showStorageError(loadFailure.message);
      setStatus('Backup not restored. Existing data cannot be read, so it was not replaced.');
      input.value = '';
      return;
    }
    let candidate;
    let legacy = [];
    try {
      const parsed = JSON.parse(await file.text());
      // Earlier version-1 exports kept deletion-unlinked activities without the unlinkedByDeletion flag.
      if (Array.isArray(parsed?.activities)) legacy = parsed.activities.filter((a) => a && a.unlinkedByDeletion === undefined && a.contactId === '' && a.companyId === '' && a.opportunityId === '');
      for (const a of legacy) a.unlinkedByDeletion = true;
      candidate = validateState(parsed);
    }
    catch (error) { showStorageError(`Backup not restored. The file is invalid, unsupported or unreadable; existing data was not replaced. ${error instanceof Error ? error.message : ''}`); setStatus('Backup validation failed. Existing data was not replaced.'); input.value = ''; return; }
    if (legacy.length && !confirm(`Warning: ${legacy.length} ${legacy.length === 1 ? 'activity in this file is' : 'activities in this file are'} not linked to any contact, company or pipeline record. Earlier versions of CRM Central exported this after a linked record was deleted, but a damaged or edited file looks the same. Choose OK only if you trust this file, to keep ${legacy.length === 1 ? 'it' : 'them'} as Unlinked. Cancel rejects the import.`)) {
      showStorageError('Backup not restored. An activity must link to a contact, company or pipeline record. Existing data was not replaced.');
      setStatus('Backup import canceled. Existing data was not replaced.');
      input.value = '';
      return;
    }
    if (!confirm('Importing replaces all CRM data in this browser, including archived records and settings. Export a backup first if you may need the current data. Replace all current CRM data with this backup?')) { setStatus('Backup import canceled. Existing data was not replaced.'); input.value = ''; return; }
    const blocked = loadFailure;
    loadFailure = null;
    if (commit(candidate, 'Backup restored.')) location.hash = '#dashboard';
    else loadFailure = blocked;
    input.value = '';
  }

  function renderContactForm(id) {
    const old = id ? state.contacts.find((x) => x.id === id) : null;
    if (id && !old) { location.hash = '#contacts'; return; }
    const { form, fields } = formShell(old ? 'Edit contact' : 'Add contact', () => { location.hash = old ? escHash('contact', id) : '#contacts'; });
    formField(fields, 'First name', 'firstName', old?.firstName || '', { required: true });
    formField(fields, 'Last name', 'lastName', old?.lastName || '', { required: true });
    formField(fields, 'Email', 'email', old?.email || '', { type: 'email' });
    formField(fields, 'Phone', 'phone', old?.phone || '', { type: 'tel' });
    formField(fields, 'Company', 'companyId', old?.companyId || '', { choices: [{ value: '', label: 'No company' }, ...contactCompanyChoices(old?.companyId)] });
    formField(fields, 'Website', 'website', old?.website || '', { help: 'Enter a domain or full http(s) URL.' });
    formField(fields, 'Address', 'address', old?.address || '', { textarea: true, wide: true });
    formField(fields, 'Tags', 'tags', old?.tags?.join(', ') || '', { help: 'Separate tags with commas.' });
    formField(fields, 'Notes', 'notes', old?.notes || '', { textarea: true, wide: true });
    safeSubmit(form, (f) => f.elements.website.value && !validWebsite(f.elements.website.value) ? { website: 'Enter a valid website domain or http(s) URL.' } : {}, (data) => {
      const item = { id: old?.id || uid(), firstName: val(data, 'firstName'), lastName: val(data, 'lastName'), email: val(data, 'email'), phone: val(data, 'phone'), companyId: val(data, 'companyId'), website: val(data, 'website'), address: val(data, 'address'), tags: val(data, 'tags').split(',').map((x) => x.trim()).filter(Boolean), notes: val(data, 'notes'), archived: old?.archived || false, createdAt: old?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
      const candidate = JSON.parse(JSON.stringify(state)); if (old) candidate.contacts[candidate.contacts.findIndex((x) => x.id === old.id)] = item; else candidate.contacts.push(item);
      if (commit(candidate, 'Contact saved.')) location.hash = escHash('contact', item.id);
    });
  }
  function renderCompanyForm(id) {
    const old = id ? state.companies.find((x) => x.id === id) : null;
    if (id && !old) { location.hash = '#companies'; return; }
    const { form, fields } = formShell(old ? 'Edit company' : 'Add company', () => { location.hash = old ? escHash('company', id) : '#companies'; });
    formField(fields, 'Company name', 'name', old?.name || '', { required: true });
    formField(fields, 'Email', 'email', old?.email || '', { type: 'email' });
    formField(fields, 'Phone', 'phone', old?.phone || '', { type: 'tel' });
    formField(fields, 'Website', 'website', old?.website || '', { help: 'Enter a domain or full http(s) URL.' });
    formField(fields, 'Address', 'address', old?.address || '', { textarea: true, wide: true });
    formField(fields, 'Tags', 'tags', old?.tags?.join(', ') || '', { help: 'Separate tags with commas.' });
    formField(fields, 'Notes', 'notes', old?.notes || '', { textarea: true, wide: true });
    safeSubmit(form, (f) => f.elements.website.value && !validWebsite(f.elements.website.value) ? { website: 'Enter a valid website domain or http(s) URL.' } : {}, (data) => {
      const item = { id: old?.id || uid(), name: val(data, 'name'), email: val(data, 'email'), phone: val(data, 'phone'), website: val(data, 'website'), address: val(data, 'address'), tags: val(data, 'tags').split(',').map((x) => x.trim()).filter(Boolean), notes: val(data, 'notes'), archived: old?.archived || false, createdAt: old?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
      const candidate = JSON.parse(JSON.stringify(state)); if (old) candidate.companies[candidate.companies.findIndex((x) => x.id === old.id)] = item; else candidate.companies.push(item);
      if (commit(candidate, 'Company saved.')) location.hash = escHash('company', item.id);
    });
  }
  function render() {
    const current = route.split(':')[0];
    const navView = ['contact', 'contact-new', 'contact-edit'].includes(current) ? 'contacts'
      : ['company', 'company-new', 'company-edit'].includes(current) ? 'companies'
        : ['opportunity', 'opportunity-new', 'opportunity-edit', 'lead-new'].includes(current) ? 'pipeline'
          : ['task', 'task-new', 'task-edit', 'activity-new'].includes(current) ? 'work' : current;
    nav.querySelectorAll('a[data-view]').forEach((item) => {
      if (item.dataset.view === navView) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
    content.replaceChildren();
    if (loadFailure) showStorageError(loadFailure.message);
    const [kind, id] = route.split(':');
    switch (kind) {
      case 'dashboard': renderDashboard(); break;
      case 'contacts': renderDirectory('contacts'); break;
      case 'companies': renderDirectory('companies'); break;
      case 'contact': renderEntityDetail('contact', id); break;
      case 'company': renderEntityDetail('company', id); break;
      case 'contact-new': renderContactForm(); break;
      case 'contact-edit': renderContactForm(id); break;
      case 'company-new': renderCompanyForm(); break;
      case 'company-edit': renderCompanyForm(id); break;
      case 'pipeline': renderPipeline(); break;
      case 'opportunity': renderOpportunityDetail(id); break;
      case 'opportunity-new': renderOpportunityForm(null, 'opportunity'); break;
      case 'lead-new': renderOpportunityForm(null, 'lead'); break;
      case 'opportunity-edit': renderOpportunityForm(id); break;
      case 'work': renderWork(); break;
      case 'task-new': renderTaskForm(); break;
      case 'task-edit': renderTaskForm(id); break;
      case 'task': renderTaskDetail(id); break;
      case 'activity-new': renderActivityForm(); break;
      case 'reports': renderReports(); break;
      case 'settings': renderSettings(); break;
      default: heading('Page not found'); content.append(link('Go to dashboard', '#dashboard', 'button'));
    }
  }

  byId('menu-toggle').addEventListener('click', () => {
    const open = nav.classList.toggle('open'); byId('menu-toggle').setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) { nav.classList.remove('open'); byId('menu-toggle').setAttribute('aria-expanded', 'false'); }
  });
  document.querySelector('.skip-link').addEventListener('click', (event) => { event.preventDefault(); byId('main').focus(); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      nav.classList.remove('open'); byId('menu-toggle').setAttribute('aria-expanded', 'false'); byId('menu-toggle').focus();
    }
  });
  window.addEventListener('hashchange', () => setRoute(location.hash));
  loadState();
  setRoute(location.hash || '#dashboard');
})();
