import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

// TypeScript types for window.openai
interface OpenAIGlobal {
  toolOutput?: any;
  widgetState?: any;
  setWidgetState?: (state: any) => void;
  displayMode?: 'inline' | 'pip' | 'fullscreen';
  requestDisplayMode?: (options: { mode: string }) => Promise<void>;
  callTool?: (name: string, args: any) => Promise<any>;
  theme?: 'light' | 'dark';
  locale?: string;
}

declare global {
  interface Window {
    openai?: OpenAIGlobal;
  }
}

// Custom hooks for OpenAI integration
function useOpenaiGlobal<T = any>(key: keyof OpenAIGlobal): T | undefined {
  const [value, setValue] = useState<T | undefined>(
    window.openai?.[key] as T | undefined
  );
  
  useEffect(() => {
    const handler = (event: CustomEvent) => {
      if (event.detail?.key === key) {
        setValue(event.detail.value);
      }
    };
    
    window.addEventListener('openai:update' as any, handler);
    return () => window.removeEventListener('openai:update' as any, handler);
  }, [key]);
  
  return value;
}

function useWidgetState<T>(initial: T): [T, (value: T) => void] {
  const [state, setState] = useState<T>(
    window.openai?.widgetState || initial
  );
  
  const setAndPersist = useCallback((value: T) => {
    setState(value);
    window.openai?.setWidgetState?.(value);
  }, []);
  
  return [state, setAndPersist];
}

function useCallTool() {
  return useCallback(async (name: string, args: any) => {
    if (!window.openai?.callTool) {
      throw new Error('Tool calling not available');
    }
    return window.openai.callTool(name, args);
  }, []);
}

// Main widget component
function Widget() {
  // Get tool output data
  const data = window.openai?.toolOutput || {};
  
  // Use hooks for reactive state
  const displayMode = useOpenaiGlobal<string>('displayMode');
  const theme = useOpenaiGlobal<string>('theme');
  const locale = useOpenaiGlobal<string>('locale');
  
  // Persistent state
  const [selectedItem, setSelectedItem] = useWidgetState<string | null>(null);
  const [filter, setFilter] = useWidgetState<string>('all');
  
  // Tool calling
  const callTool = useCallTool();
  
  // Local state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Handle item selection
  const handleSelectItem = async (itemId: string) => {
    setSelectedItem(itemId);
    setLoading(true);
    setError(null);
    
    try {
      // Call another tool to get item details
      const details = await callTool('get_item_details', { id: itemId });
      console.log('Item details:', details);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load details');
    } finally {
      setLoading(false);
    }
  };
  
  // Request fullscreen for detailed view
  const requestFullscreen = async () => {
    try {
      await window.openai?.requestDisplayMode?.({ mode: 'fullscreen' });
    } catch (err) {
      console.error('Failed to enter fullscreen:', err);
    }
  };
  
  // Render based on display mode
  const renderContent = () => {
    if (!data.items || data.items.length === 0) {
      return (
        <div className="empty-state">
          <p>No items available</p>
        </div>
      );
    }
    
    switch (displayMode) {
      case 'fullscreen':
        return <DetailedView 
          items={data.items}
          selectedItem={selectedItem}
          onSelectItem={handleSelectItem}
          filter={filter}
          onFilterChange={setFilter}
        />;
      
      case 'pip':
        return <CompactView 
          items={data.items}
          selectedItem={selectedItem}
          onSelectItem={handleSelectItem}
        />;
      
      default: // inline
        return <InlineView 
          items={data.items}
          onRequestFullscreen={requestFullscreen}
        />;
    }
  };
  
  return (
    <div className={`widget-container ${theme || 'light'} ${displayMode || 'inline'}`}>
      {error && (
        <div className="error-banner">
          {error}
          <button onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
      
      {loading && <div className="loading-overlay">Loading...</div>}
      
      {renderContent()}
    </div>
  );
}

// Inline view component
function InlineView({ items, onRequestFullscreen }: any) {
  return (
    <div className="inline-view">
      <div className="header">
        <h3>Widget Example</h3>
        <button className="expand-btn" onClick={onRequestFullscreen}>
          Expand
        </button>
      </div>
      
      <div className="item-grid">
        {items.slice(0, 6).map((item: any) => (
          <div key={item.id} className="item-card">
            <h4>{item.name}</h4>
            <p>{item.description}</p>
          </div>
        ))}
      </div>
      
      {items.length > 6 && (
        <p className="more-items">
          +{items.length - 6} more items. Click expand to see all.
        </p>
      )}
    </div>
  );
}

// Compact PiP view
function CompactView({ items, selectedItem, onSelectItem }: any) {
  return (
    <div className="compact-view">
      <div className="item-list">
        {items.map((item: any) => (
          <div 
            key={item.id}
            className={`list-item ${selectedItem === item.id ? 'selected' : ''}`}
            onClick={() => onSelectItem(item.id)}
          >
            <span className="item-name">{item.name}</span>
            <span className="item-value">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Detailed fullscreen view
function DetailedView({ 
  items, 
  selectedItem, 
  onSelectItem, 
  filter, 
  onFilterChange 
}: any) {
  const filteredItems = items.filter((item: any) => 
    filter === 'all' || item.category === filter
  );
  
  return (
    <div className="detailed-view">
      <div className="sidebar">
        <h2>Items</h2>
        
        <div className="filters">
          <label>Filter:</label>
          <select value={filter} onChange={e => onFilterChange(e.target.value)}>
            <option value="all">All</option>
            <option value="category1">Category 1</option>
            <option value="category2">Category 2</option>
          </select>
        </div>
        
        <div className="item-list scrollable">
          {filteredItems.map((item: any) => (
            <div
              key={item.id}
              className={`list-item ${selectedItem === item.id ? 'selected' : ''}`}
              onClick={() => onSelectItem(item.id)}
            >
              <h4>{item.name}</h4>
              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </div>
      
      <div className="main-content">
        {selectedItem ? (
          <ItemDetails 
            item={items.find((i: any) => i.id === selectedItem)}
          />
        ) : (
          <div className="no-selection">
            <p>Select an item to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Item details component
function ItemDetails({ item }: any) {
  if (!item) return null;
  
  return (
    <div className="item-details">
      <h2>{item.name}</h2>
      <p className="description">{item.description}</p>
      
      <div className="details-grid">
        <div className="detail-card">
          <label>Category</label>
          <p>{item.category || 'Uncategorized'}</p>
        </div>
        
        <div className="detail-card">
          <label>Value</label>
          <p>{item.value}</p>
        </div>
        
        <div className="detail-card">
          <label>Status</label>
          <p>{item.status || 'Active'}</p>
        </div>
      </div>
      
      <div className="actions">
        <button className="primary-btn">Primary Action</button>
        <button className="secondary-btn">Secondary Action</button>
      </div>
    </div>
  );
}

// Mount the widget
const root = document.getElementById('root');
if (root) {
  createRoot(root).render(<Widget />);
} else {
  console.error('Root element not found');
}