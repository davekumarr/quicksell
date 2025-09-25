// src/App.jsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { FixedSizeList as List } from 'react-window';
import { generateCustomer, TOTAL_RECORDS } from './datagenerator';
import CustomerRow from './components/CustomerRow';

const PAGE_SIZE = 30;
const ROW_HEIGHT = 70; // px

export default function App() {
  const workerRef = useRef(null);
  const [status, setStatus] = useState('initial'); // initial | ready | loading | sorting
  const [filterOpen, setFilterOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filteredCount, setFilteredCount] = useState(TOTAL_RECORDS);
  const [filteredIds, setFilteredIds] = useState(null); // Uint32Array or null (null -> all)
  const [loadedCount, setLoadedCount] = useState(PAGE_SIZE);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });
  const [progress, setProgress] = useState({ processed: 0, found: 0 });
  const debRef = useRef(null);

  useEffect(() => {
    // create worker
    workerRef.current = new Worker(new URL('./data.worker.js', import.meta.url), { type: 'module' });
    workerRef.current.onmessage = (e) => {
      const msg = e.data;
      if (!msg) return;
      if (msg.type === 'ready') {
        setStatus('ready');
        setFilteredCount(msg.total || TOTAL_RECORDS);
      }
      if (msg.type === 'progress') {
        setStatus('loading');
        setProgress({ processed: msg.processed, found: msg.found });
      }
      if (msg.type === 'resultAll') {
        setStatus('ready');
        setFilteredIds(null);
        setFilteredCount(msg.total);
        setLoadedCount(PAGE_SIZE);
      }
      if (msg.type === 'result') {
        setStatus('ready');
        const ids = new Uint32Array(msg.ids);
        setFilteredIds(ids);
        setFilteredCount(ids.length);
        setLoadedCount(Math.min(PAGE_SIZE, ids.length));
        setProgress({ processed: 0, found: ids.length });
      }
      if (msg.type === 'sorting') {
        setStatus('sorting');
      }
      if (msg.type === 'error') {
        console.error('Worker error:', msg.error);
        setStatus('ready');
      }
    };

    // init
    workerRef.current.postMessage({ type: 'init', totalRecords: TOTAL_RECORDS });

    return () => workerRef.current && workerRef.current.terminate();
  }, []);

  // helper to get id at virtual index (either from filteredIds or identity)
  const getIdAtIndex = useCallback((index) => {
    if (filteredIds) return filteredIds[index];
    return index + 1;
  }, [filteredIds]);

  // function passed to each row to build customer object on the fly
  const getCustomerByIndex = useCallback((index) => {
    const id = getIdAtIndex(index);
    return generateCustomer(id);
  }, [getIdAtIndex]);

  // debounced search (250ms)
  const handleSearchChange = (e) => {
    const v = e.target.value;
    setQuery(v);
    if (debRef.current) clearTimeout(debRef.current);
    debRef.current = setTimeout(() => {
      setStatus('loading');
      workerRef.current.postMessage({ type: 'search', query: v });
    }, 250);
  };

  // sorting toggle
  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
    setSortConfig({ key, direction });
    setStatus('sorting');
    workerRef.current.postMessage({ type: 'sort', key, direction });
  };

  // infinite page growth: when user scrolls near end of currently loadedCount, advance by PAGE_SIZE
  const onItemsRendered = ({ visibleStopIndex }) => {
    if (visibleStopIndex >= loadedCount - 5 && loadedCount < filteredCount) {
      setLoadedCount((prev) => Math.min(prev + PAGE_SIZE, filteredCount));
    }
  };

  const itemCount = Math.min(loadedCount, filteredCount);

  return (
    <div className="app-container">
      <header className="header">
        <div className="logo"><span className="logo-icon">✓✓</span> <span>DoubleTick</span></div>
      </header>

      <div className="customers-header">
        <h2 className="customers-title">All Customers</h2>
        <span className="customers-count">{filteredCount.toLocaleString()}</span>
      </div>

      <div className="controls">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            className="search-input"
            placeholder="Search name, email or phone"
            value={query}
            onChange={handleSearchChange}
          />
        </div>

        <div style={{ position: 'relative' }}>
          <button className="filter-button" onClick={() => setFilterOpen((s) => !s)}>
            <span>🎯</span>
            <span>Add Filters</span>
          </button>
          <div className={`filter-dropdown ${filterOpen ? 'active' : ''}`}>
            <div className="filter-item">Filter 1</div>
            <div className="filter-item">Filter 2</div>
            <div className="filter-item">Filter 3</div>
            <div className="filter-item">Filter 4</div>
          </div>
        </div>
      </div>

      {/* header row (sticky) */}
      <div className="table-header-wrapper">
        <div className="table-header-row">
          <div className="th checkbox-cell"><input type="checkbox" /></div>
          <div className={`th sortable ${sortConfig.key === 'name' ? sortConfig.direction : ''}`} onClick={() => handleSort('name')}>Customer</div>
          <div className={`th sortable ${sortConfig.key === 'score' ? sortConfig.direction : ''}`} onClick={() => handleSort('score')}>Score</div>
          <div className={`th sortable ${sortConfig.key === 'email' ? sortConfig.direction : ''}`} onClick={() => handleSort('email')}>Email</div>
          <div className={`th sortable ${sortConfig.key === 'lastMessageAt' ? sortConfig.direction : ''}`} onClick={() => handleSort('lastMessageAt')}>Last message sent at</div>
          <div className="th">Added by</div>
        </div>
      </div>

      {/* virtualized list */}
      <div className="list-wrapper">
        <List
          height={Math.max(300, window.innerHeight - 240)}
          itemCount={itemCount}
          itemSize={ROW_HEIGHT}
          width={'100%'}
          onItemsRendered={onItemsRendered}
          itemData={{ getCustomerByIndex }}
        >
          {({ index, style, data }) => (
            <CustomerRow index={index} style={style} data={data} />
          )}
        </List>
      </div>

      {/* loading / stats */}
      <div className="stats">
        <div>Total: {TOTAL_RECORDS.toLocaleString()}</div>
        <div>Filtered: {filteredCount.toLocaleString()}</div>
        <div>Displayed (paged): {itemCount.toLocaleString()}</div>
        <div>Status: {status}{status === 'loading' ? ` — processed: ${progress.processed}, found: ${progress.found}` : ''}</div>
      </div>
    </div>
  );
}
