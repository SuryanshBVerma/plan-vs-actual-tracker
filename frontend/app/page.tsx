'use client';

import { FormEvent, useEffect, useState } from 'react';

type Category = { id: string; name: string };
type Plan = { id: string; categoryId: string; month: string; targetAmount: number };
type Actual = { id: string; categoryId: string; month: string; amount: number; note?: string };
type ReportRow = { category: string; month: string; plan: number; actual: number | null; variance: number | null; variancePct: number | null };

const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export default function Home() {
  const [token, setToken] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [actuals, setActuals] = useState<Actual[]>([]);
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [month, setMonth] = useState('2026-01');
  const [categoryName, setCategoryName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const call = async (path: string, options: RequestInit = {}) => {
    const headers = new Headers(options.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    const response = await fetch(`${api}${path}`, { ...options, headers });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error ?? 'Request failed');
    return data;
  };

  const refresh = async () => {
    const [nextCategories, nextPlans, nextActuals, report] = await Promise.all([
      call('/api/categories'), call(`/api/plans?month=${month}`), call(`/api/actuals?month=${month}`), call(`/api/report?from=${month}&to=${month}`),
    ]);
    setCategories(nextCategories); setPlans(nextPlans); setActuals(nextActuals); setRows(report.rows);
    if (!categoryId && nextCategories[0]) setCategoryId(nextCategories[0].id);
  };

  useEffect(() => {
    const savedToken = window.localStorage.getItem('ledgerline-token');
    if (savedToken) setToken(savedToken);
    setHydrated(true);
  }, []);

  useEffect(() => { if (token) refresh().catch((error) => setMessage(error.message)); }, [token, month]);

  const authenticate = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const response = await fetch(`${api}/api/auth/${authMode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? 'Authentication failed');
      const authorization = response.headers.get('Authorization');
      const nextToken = authorization?.replace(/^Bearer\s+/i, '') ?? data?.token;
      if (!nextToken) throw new Error('Authentication response did not include a token');
      window.localStorage.setItem('ledgerline-token', nextToken);
      setToken(nextToken);
    }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Authentication failed'); }
    finally { setBusy(false); }
  };
  const createCategory = async (event: FormEvent) => { event.preventDefault(); try { await call('/api/categories', { method: 'POST', body: JSON.stringify({ name: categoryName }) }); setCategoryName(''); await refresh(); } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not create category'); } };
  const createPlan = async (event: FormEvent) => { event.preventDefault(); try { await call('/api/plans', { method: 'POST', body: JSON.stringify({ categoryId, month, targetAmount: Number(amount) }) }); setAmount(''); await refresh(); } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save plan'); } };
  const logActual = async (event: FormEvent) => { event.preventDefault(); try { await call('/api/actuals', { method: 'POST', body: JSON.stringify({ categoryId, month, amount: Number(amount) }) }); setAmount(''); await refresh(); } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not log actual'); } };
  const lockMonth = async () => { try { await call('/api/locks', { method: 'POST', body: JSON.stringify({ month }) }); setMessage(`${month} is locked on the server.`); } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not lock month'); } };
  const importCsv = async (event: React.ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0]; if (!file) return; const body = new FormData(); body.append('file', file); try { const result = await call('/api/actuals/import', { method: 'POST', body }); setMessage(`Imported ${result.imported}; skipped ${result.skipped}; errors ${result.errors.length}.`); await refresh(); } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not import CSV'); } };

  if (!hydrated) return null;

  if (!token) return <main className="auth-shell"><section className="auth-copy"><span className="kicker">LEDGERLINE / 01</span><h1>Make the month tell the truth.</h1><p>See the distance between intention and reality before it becomes a surprise.</p></section><form className="auth-panel" onSubmit={authenticate}><span className="panel-label">{authMode === 'login' ? 'Welcome back' : 'Create your ledger'}</span><h2>{authMode === 'login' ? 'Sign in' : 'Start tracking'}</h2><label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label><label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required /></label><button disabled={busy}>{busy ? 'Working...' : authMode === 'login' ? 'Open dashboard' : 'Create account'}</button><button className="text-button" type="button" onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}>{authMode === 'login' ? 'Need an account?' : 'Already have an account?'}</button>{message && <p className="error">{message}</p>}</form></main>;

  return <main className="dashboard"><header><div><span className="kicker">LEDGERLINE / CONTROL ROOM</span><h1>Plan vs actual</h1></div><div className="header-actions"><label className="month-picker">Reporting month<input type="month" value={month} onChange={(event) => setMonth(event.target.value)} /></label><button className="quiet-button" onClick={() => { window.localStorage.removeItem('ledgerline-token'); setToken(''); }}>Sign out</button></div></header>{message && <div className="notice">{message}</div>}<section className="metrics"><div><span>Planned</span><strong>{rows.reduce((total, row) => total + row.plan, 0).toLocaleString()}</strong></div><div><span>Actual</span><strong>{rows.reduce((total, row) => total + (row.actual ?? 0), 0).toLocaleString()}</strong></div><div><span>Net variance</span><strong className={rows.reduce((total, row) => total + (row.variance ?? 0), 0) > 0 ? 'positive' : 'negative'}>{rows.reduce((total, row) => total + (row.variance ?? 0), 0).toLocaleString()}</strong></div></section><section className="workspace"><div className="primary-column"><div className="section-heading"><div><span className="kicker">MONTHLY REPORT</span><h2>{month}</h2></div><button onClick={lockMonth}>Lock month</button></div><div className="table-wrap"><table><thead><tr><th>Category</th><th>Plan</th><th>Actual</th><th>Variance</th><th>Percent</th></tr></thead><tbody>{rows.map((row) => <tr key={`${row.category}-${row.month}`}><td><strong>{row.category}</strong><small>{row.month}</small></td><td>{row.plan.toLocaleString()}</td><td>{row.actual === null ? '—' : row.actual.toLocaleString()}</td><td className={row.variance !== null && row.variance > 0 ? 'positive' : 'negative'}>{row.variance === null ? '—' : row.variance.toLocaleString()}</td><td>{row.variancePct === null ? '—' : `${row.variancePct.toFixed(2)}%`}</td></tr>)}</tbody></table></div><div className="chart"><span className="kicker">NET VARIANCE / API SERIES</span><div className="bars">{rows.map((row) => <div className="bar-group" key={`${row.category}-bar`}><div className={`bar ${row.variance !== null && row.variance < 0 ? 'under' : ''}`} style={{ height: `${Math.max(12, Math.min(100, Math.abs(row.variance ?? 0) / 5))}%` }} /><small>{row.category.slice(0, 4)}</small></div>)}</div></div></div><aside><div className="tool-panel"><span className="kicker">CATEGORIES</span><form onSubmit={createCategory}><input placeholder="New category" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} /><button aria-label="Add category">+</button></form><ul>{categories.map((category) => <li key={category.id} onClick={() => setCategoryId(category.id)} className={category.id === categoryId ? 'selected' : ''}>{category.name}<span>›</span></li>)}</ul></div><div className="tool-panel"><span className="kicker">ENTRY DESK</span><select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}><option value="">Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><input type="number" min="0" placeholder="Amount" value={amount} onChange={(event) => setAmount(event.target.value)} /><div className="split-actions"><button onClick={createPlan}>Set plan</button><button onClick={logActual} className="secondary">Log actual</button></div><label className="file-button">Import CSV<input type="file" accept=".csv" onChange={importCsv} /></label></div><div className="tool-panel compact"><span className="kicker">LEDGER SNAPSHOT</span><p>{plans.length} plan{plans.length === 1 ? '' : 's'} and {actuals.length} actual entr{actuals.length === 1 ? 'y' : 'ies'} in {month}.</p></div></aside></section></main>;
}
