import React, { useState, useRef } from 'react';
import './App.css';

const GST_RATES = [0, 3, 5, 12, 18, 28];

const defaultItem = () => ({
  id: Date.now() + Math.random(),
  description: '',
  hsn: '',
  qty: 1,
  unit: 'Nos',
  rate: '',
  gstRate: 18,
});

const UNITS = ['Nos', 'Kg', 'L', 'Pcs', 'Box', 'Set', 'Mtr', 'Sqft', 'Hr'];

function formatINR(num) {
  if (isNaN(num)) return '₹0.00';
  return '₹' + Number(num).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function calcItem(item) {
  const qty = parseFloat(item.qty) || 0;
  const rate = parseFloat(item.rate) || 0;
  const taxable = qty * rate;
  const cgst = taxable * (item.gstRate / 2) / 100;
  const sgst = taxable * (item.gstRate / 2) / 100;
  const total = taxable + cgst + sgst;
  return { taxable, cgst, sgst, total };
}

export default function App() {
  const [invoiceNo, setInvoiceNo] = useState('INV-001');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [sellerName, setSellerName] = useState('');
  const [sellerGST, setSellerGST] = useState('');
  const [buyerName, setBuyerName] = useState('');
  const [buyerGST, setBuyerGST] = useState('');
  const [items, setItems] = useState([defaultItem()]);
  const [printed, setPrinted] = useState(false);
  const [activeTab, setActiveTab] = useState('builder'); // 'builder' | 'preview'
  const printRef = useRef();

  const addItem = () => setItems(prev => [...prev, defaultItem()]);

  const removeItem = (id) => setItems(prev => prev.filter(i => i.id !== id));

  const updateItem = (id, field, value) =>
    setItems(prev => prev.map(i => i.id === id ? { ...i, [field]: value } : i));

  const totals = items.reduce((acc, item) => {
    const c = calcItem(item);
    return {
      taxable: acc.taxable + c.taxable,
      cgst: acc.cgst + c.cgst,
      sgst: acc.sgst + c.sgst,
      total: acc.total + c.total,
    };
  }, { taxable: 0, cgst: 0, sgst: 0, total: 0 });

  // Group by GST rate for summary
  const gstSummary = items.reduce((acc, item) => {
    const c = calcItem(item);
    const key = item.gstRate;
    if (!acc[key]) acc[key] = { taxable: 0, cgst: 0, sgst: 0 };
    acc[key].taxable += c.taxable;
    acc[key].cgst += c.cgst;
    acc[key].sgst += c.sgst;
    return acc;
  }, {});

  const handlePrint = () => {
    setActiveTab('preview');
    setTimeout(() => window.print(), 300);
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">◈</span>
            <span className="logo-text">GST<span className="logo-accent">Calc</span></span>
          </div>
          <nav className="tabs">
            <button
              className={`tab ${activeTab === 'builder' ? 'tab--active' : ''}`}
              onClick={() => setActiveTab('builder')}
            >Builder</button>
            <button
              className={`tab ${activeTab === 'preview' ? 'tab--active' : ''}`}
              onClick={() => setActiveTab('preview')}
            >Preview</button>
          </nav>
          <button className="btn btn--print" onClick={handlePrint}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
            Print / Save PDF
          </button>
        </div>
      </header>

      {/* Builder Tab */}
      {activeTab === 'builder' && (
        <main className="main">
          <div className="container">

            {/* Invoice Meta */}
            <section className="card">
              <h2 className="section-title">Invoice Details</h2>
              <div className="meta-grid">
                <div className="field">
                  <label className="label">Invoice Number</label>
                  <input className="input" value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} placeholder="INV-001" />
                </div>
                <div className="field">
                  <label className="label">Invoice Date</label>
                  <input className="input" type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} />
                </div>
              </div>
            </section>

            {/* Parties */}
            <div className="parties-grid">
              <section className="card">
                <h2 className="section-title">Seller (From)</h2>
                <div className="field">
                  <label className="label">Business Name</label>
                  <input className="input" value={sellerName} onChange={e => setSellerName(e.target.value)} placeholder="Your Company Pvt. Ltd." />
                </div>
                <div className="field">
                  <label className="label">GSTIN</label>
                  <input className="input mono" value={sellerGST} onChange={e => setSellerGST(e.target.value.toUpperCase())} placeholder="22AAAAA0000A1Z5" maxLength={15} />
                </div>
              </section>
              <section className="card">
                <h2 className="section-title">Buyer (Bill To)</h2>
                <div className="field">
                  <label className="label">Business / Person Name</label>
                  <input className="input" value={buyerName} onChange={e => setBuyerName(e.target.value)} placeholder="Client Name" />
                </div>
                <div className="field">
                  <label className="label">GSTIN (optional)</label>
                  <input className="input mono" value={buyerGST} onChange={e => setBuyerGST(e.target.value.toUpperCase())} placeholder="22BBBBB0000B1Z5" maxLength={15} />
                </div>
              </section>
            </div>

            {/* Items Table */}
            <section className="card">
              <h2 className="section-title">Line Items</h2>
              <div className="table-wrap">
                <table className="items-table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>HSN/SAC</th>
                      <th>Qty</th>
                      <th>Unit</th>
                      <th>Rate (₹)</th>
                      <th>GST %</th>
                      <th>Taxable</th>
                      <th>CGST</th>
                      <th>SGST</th>
                      <th>Total</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => {
                      const c = calcItem(item);
                      return (
                        <tr key={item.id}>
                          <td>
                            <input
                              className="input input--sm"
                              value={item.description}
                              onChange={e => updateItem(item.id, 'description', e.target.value)}
                              placeholder={`Item ${idx + 1}`}
                            />
                          </td>
                          <td>
                            <input
                              className="input input--sm mono"
                              value={item.hsn}
                              onChange={e => updateItem(item.id, 'hsn', e.target.value)}
                              placeholder="998300"
                              maxLength={8}
                            />
                          </td>
                          <td>
                            <input
                              className="input input--sm input--num"
                              type="number"
                              min="0"
                              value={item.qty}
                              onChange={e => updateItem(item.id, 'qty', e.target.value)}
                            />
                          </td>
                          <td>
                            <select className="input input--sm" value={item.unit} onChange={e => updateItem(item.id, 'unit', e.target.value)}>
                              {UNITS.map(u => <option key={u}>{u}</option>)}
                            </select>
                          </td>
                          <td>
                            <input
                              className="input input--sm input--num"
                              type="number"
                              min="0"
                              value={item.rate}
                              onChange={e => updateItem(item.id, 'rate', e.target.value)}
                              placeholder="0"
                            />
                          </td>
                          <td>
                            <select className="input input--sm" value={item.gstRate} onChange={e => updateItem(item.id, 'gstRate', Number(e.target.value))}>
                              {GST_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
                            </select>
                          </td>
                          <td className="mono num">{formatINR(c.taxable)}</td>
                          <td className="mono num">{formatINR(c.cgst)}</td>
                          <td className="mono num">{formatINR(c.sgst)}</td>
                          <td className="mono num bold">{formatINR(c.total)}</td>
                          <td>
                            <button className="btn-remove" onClick={() => removeItem(item.id)} title="Remove">×</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <button className="btn btn--ghost" onClick={addItem}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                Add Item
              </button>
            </section>

            {/* Summary */}
            <section className="card summary-card">
              <h2 className="section-title">Tax Summary</h2>
              <div className="summary-layout">
                <div className="gst-breakdown">
                  {Object.entries(gstSummary).filter(([,v]) => v.taxable > 0).map(([rate, vals]) => (
                    <div className="breakdown-row" key={rate}>
                      <span className="breakdown-label">GST @ {rate}%</span>
                      <span className="breakdown-sub">Taxable: {formatINR(vals.taxable)}</span>
                      <span className="breakdown-sub">CGST ({rate/2}%): {formatINR(vals.cgst)}</span>
                      <span className="breakdown-sub">SGST ({rate/2}%): {formatINR(vals.sgst)}</span>
                    </div>
                  ))}
                </div>
                <div className="totals">
                  <div className="total-row">
                    <span>Taxable Amount</span>
                    <span className="mono">{formatINR(totals.taxable)}</span>
                  </div>
                  <div className="total-row">
                    <span>Total CGST</span>
                    <span className="mono">{formatINR(totals.cgst)}</span>
                  </div>
                  <div className="total-row">
                    <span>Total SGST</span>
                    <span className="mono">{formatINR(totals.sgst)}</span>
                  </div>
                  <div className="total-row total-row--grand">
                    <span>Grand Total</span>
                    <span className="mono">{formatINR(totals.total)}</span>
                  </div>
                </div>
              </div>
            </section>

          </div>
        </main>
      )}

      {/* Preview Tab */}
      {activeTab === 'preview' && (
        <main className="main">
          <div className="container">
            <div ref={printRef} className="invoice-preview">
              <div className="inv-header">
                <div>
                  <h1 className="inv-title">TAX INVOICE</h1>
                  <p className="inv-meta">Invoice No: <strong>{invoiceNo || '—'}</strong></p>
                  <p className="inv-meta">Date: <strong>{invoiceDate}</strong></p>
                </div>
                <div className="inv-logo">◈ GSTCalc</div>
              </div>

              <div className="inv-parties">
                <div className="inv-party">
                  <p className="inv-party-label">FROM</p>
                  <p className="inv-party-name">{sellerName || 'Seller Name'}</p>
                  {sellerGST && <p className="inv-party-gstin">GSTIN: {sellerGST}</p>}
                </div>
                <div className="inv-party">
                  <p className="inv-party-label">BILL TO</p>
                  <p className="inv-party-name">{buyerName || 'Buyer Name'}</p>
                  {buyerGST && <p className="inv-party-gstin">GSTIN: {buyerGST}</p>}
                </div>
              </div>

              <table className="inv-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Description</th>
                    <th>HSN</th>
                    <th>Qty</th>
                    <th>Rate</th>
                    <th>Taxable</th>
                    <th>CGST</th>
                    <th>SGST</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => {
                    const c = calcItem(item);
                    return (
                      <tr key={item.id}>
                        <td>{idx + 1}</td>
                        <td>{item.description || '—'}</td>
                        <td className="mono">{item.hsn || '—'}</td>
                        <td>{item.qty} {item.unit}</td>
                        <td className="mono">{formatINR(parseFloat(item.rate) || 0)}</td>
                        <td className="mono">{formatINR(c.taxable)}</td>
                        <td className="mono">{formatINR(c.cgst)} <small>({item.gstRate/2}%)</small></td>
                        <td className="mono">{formatINR(c.sgst)} <small>({item.gstRate/2}%)</small></td>
                        <td className="mono bold">{formatINR(c.total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="inv-totals">
                <div className="inv-total-row">
                  <span>Taxable Amount</span><span className="mono">{formatINR(totals.taxable)}</span>
                </div>
                <div className="inv-total-row">
                  <span>Total CGST</span><span className="mono">{formatINR(totals.cgst)}</span>
                </div>
                <div className="inv-total-row">
                  <span>Total SGST</span><span className="mono">{formatINR(totals.sgst)}</span>
                </div>
                <div className="inv-total-row inv-total-row--grand">
                  <span>Grand Total (Incl. GST)</span><span className="mono">{formatINR(totals.total)}</span>
                </div>
              </div>

              <p className="inv-note">This is a computer-generated invoice. No signature required.</p>
            </div>
          </div>
        </main>
      )}

      {/* Footer */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-info">
            <span className="footer-name">Built by <strong>Vivek Godara</strong></span>
            <span className="footer-sep">·</span>
            <a href="mailto:vivekgodara04@gmail.com" className="footer-email">vivekgodara04@gmail.com</a>
          </div>
          <a
            href="https://digitalheroesco.com"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--hero"
          >
            Built for Digital Heroes
          </a>
        </div>
      </footer>
    </div>
  );
}
