# Component Patterns Reference

Best practices and patterns for building Apps SDK widgets that integrate seamlessly with ChatGPT.

## Display Mode Patterns

### Responsive to Display Mode

```typescript
function ResponsiveWidget() {
  const displayMode = useOpenaiGlobal('displayMode');
  
  return (
    <div className={`widget ${displayMode}`}>
      {displayMode === 'inline' && <CompactView />}
      {displayMode === 'pip' && <MediumView />}
      {displayMode === 'fullscreen' && <DetailedView />}
    </div>
  );
}
```

### Requesting Display Mode Changes

```typescript
function VideoPlayer() {
  const handlePlay = async () => {
    try {
      // Request PiP mode for video playback
      await window.openai?.requestDisplayMode?.({ mode: 'pip' });
      videoRef.current?.play();
    } catch (error) {
      // Fallback to inline playback
      videoRef.current?.play();
    }
  };
}
```

## State Management Patterns

### Persistent Widget State

```typescript
function TodoList() {
  const [todos, setTodos] = useWidgetState<Todo[]>([]);
  
  const addTodo = (text: string) => {
    const newTodos = [...todos, { id: Date.now(), text, done: false }];
    setTodos(newTodos); // Automatically persisted
  };
  
  return (
    <div>
      {todos.map(todo => (
        <TodoItem key={todo.id} {...todo} />
      ))}
    </div>
  );
}
```

### Cross-Widget Communication

```typescript
function MasterWidget() {
  const callTool = useCallTool();
  
  const updateDetail = async (itemId: string) => {
    // Call another tool to update detail view
    await callTool('show_detail_view', { itemId });
  };
}
```

## Data Handling Patterns

### Structured vs Full Data

```typescript
// MCP Server
async function handleToolCall(request) {
  const allItems = await fetchAllItems(); // 1000 items
  
  return {
    result: {
      // Concise for model (first 10)
      structuredContent: {
        items: allItems.slice(0, 10),
        totalCount: allItems.length,
        hasMore: true
      },
      // Full dataset for widget
      _meta: {
        'openai/outputTemplate': {
          type: 'embed',
          url: widgetUrl,
          data: {
            allItems, // All 1000 items
            filters: request.params.filters,
            sortBy: request.params.sortBy
          }
        }
      }
    }
  };
}
```

### Progressive Data Loading

```typescript
function DataGrid() {
  const initialData = window.openai?.toolOutput || [];
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const callTool = useCallTool();
  
  const loadMore = async () => {
    setLoading(true);
    const moreData = await callTool('fetch_more_data', {
      offset: data.length
    });
    setData([...data, ...moreData]);
    setLoading(false);
  };
  
  return (
    <div>
      <VirtualList items={data} />
      {loading ? <Spinner /> : <button onClick={loadMore}>Load More</button>}
    </div>
  );
}
```

## UI Component Patterns

### Theme-Aware Components

```typescript
function ThemedCard({ children }) {
  const theme = useOpenaiGlobal('theme');
  
  return (
    <div className={`card ${theme}`}>
      <style>{`
        .card.light {
          background: white;
          color: black;
          border: 1px solid rgba(0,0,0,0.1);
        }
        .card.dark {
          background: #1a1a1a;
          color: white;
          border: 1px solid rgba(255,255,255,0.1);
        }
      `}</style>
      {children}
    </div>
  );
}
```

### Accessible Widget Pattern

```typescript
function AccessibleWidget() {
  const locale = useOpenaiGlobal('locale');
  const messages = getLocalizedMessages(locale);
  
  return (
    <div role="application" aria-label={messages.widgetLabel}>
      <h2 id="widget-title">{messages.title}</h2>
      <nav aria-labelledby="widget-title">
        <ul role="list">
          {items.map(item => (
            <li key={item.id} role="listitem">
              <button
                aria-label={`${messages.select} ${item.name}`}
                onClick={() => selectItem(item)}
              >
                {item.name}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
```

## Interactive Patterns

### Fullscreen with Inspector

```typescript
function MapWithInspector() {
  const [selected, setSelected] = useState(null);
  const displayMode = useOpenaiGlobal('displayMode');
  
  return (
    <div className="map-container">
      <MapView 
        markers={markers}
        onMarkerClick={setSelected}
      />
      
      {displayMode === 'fullscreen' && selected && (
        <Inspector
          item={selected}
          onClose={() => setSelected(null)}
          position="right"
        />
      )}
      
      {displayMode !== 'fullscreen' && (
        <button onClick={requestFullscreen}>
          Expand Map
        </button>
      )}
    </div>
  );
}
```

### Carousel Navigation

```typescript
function Carousel({ items }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'center',
    loop: false,
    dragFree: false
  });
  
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  
  useEffect(() => {
    if (!emblaApi) return;
    
    const updateButtons = () => {
      setCanPrev(emblaApi.canScrollPrev());
      setCanNext(emblaApi.canScrollNext());
    };
    
    updateButtons();
    emblaApi.on('select', updateButtons);
    
    return () => {
      emblaApi.off('select', updateButtons);
    };
  }, [emblaApi]);
  
  return (
    <div className="carousel">
      <div ref={emblaRef} className="overflow-hidden">
        <div className="flex">
          {items.map(item => (
            <CarouselSlide key={item.id} {...item} />
          ))}
        </div>
      </div>
      
      <button 
        onClick={() => emblaApi?.scrollPrev()}
        disabled={!canPrev}
        aria-label="Previous"
      >
        ←
      </button>
      
      <button
        onClick={() => emblaApi?.scrollNext()}
        disabled={!canNext}
        aria-label="Next"
      >
        →
      </button>
    </div>
  );
}
```

## Performance Patterns

### Virtual Scrolling for Large Lists

```typescript
import { FixedSizeList } from 'react-window';

function LargeList({ items }) {
  const Row = ({ index, style }) => (
    <div style={style}>
      <ListItem {...items[index]} />
    </div>
  );
  
  return (
    <FixedSizeList
      height={500}
      itemCount={items.length}
      itemSize={80}
      width="100%"
    >
      {Row}
    </FixedSizeList>
  );
}
```

### Lazy Loading Images

```typescript
function LazyImage({ src, alt }) {
  const [imageSrc, setImageSrc] = useState(null);
  const imgRef = useRef(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setImageSrc(src);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    
    if (imgRef.current) {
      observer.observe(imgRef.current);
    }
    
    return () => observer.disconnect();
  }, [src]);
  
  return (
    <img
      ref={imgRef}
      src={imageSrc || 'placeholder.svg'}
      alt={alt}
      loading="lazy"
    />
  );
}
```

## Error Handling Patterns

### Graceful Degradation

```typescript
function RobustWidget() {
  const data = window.openai?.toolOutput;
  const [error, setError] = useState(null);
  
  if (!data) {
    return (
      <div className="empty-state">
        <p>No data available. Try refreshing the tool.</p>
        <button onClick={() => window.location.reload()}>
          Refresh
        </button>
      </div>
    );
  }
  
  try {
    return <WidgetContent data={data} />;
  } catch (err) {
    console.error('Widget error:', err);
    return (
      <div className="error-state">
        <p>Something went wrong displaying the content.</p>
        <details>
          <summary>Error details</summary>
          <pre>{err.toString()}</pre>
        </details>
      </div>
    );
  }
}
```

### Retry Logic

```typescript
function DataWidget() {
  const [data, setData] = useState(null);
  const [retries, setRetries] = useState(0);
  const callTool = useCallTool();
  
  const fetchData = async () => {
    try {
      const result = await callTool('fetch_data', {});
      setData(result);
    } catch (error) {
      if (retries < 3) {
        setTimeout(() => {
          setRetries(r => r + 1);
          fetchData();
        }, 1000 * Math.pow(2, retries)); // Exponential backoff
      }
    }
  };
  
  useEffect(() => {
    fetchData();
  }, []);
  
  if (!data) return <Loading />;
  return <DataDisplay data={data} />;
}
```

## Mobile Responsive Patterns

```typescript
function ResponsiveLayout() {
  const [isMobile, setIsMobile] = useState(
    window.innerWidth < 768
  );
  
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  return (
    <div className={isMobile ? 'mobile-layout' : 'desktop-layout'}>
      {isMobile ? <MobileView /> : <DesktopView />}
    </div>
  );
}
```