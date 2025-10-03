# Backend Optimization Guide for Google Apps Script

## Performance Issue Analysis
- **Current**: 6 separate API calls taking ~15-30 seconds total
- **Problem**: Cold starts + sequential processing + no caching
- **Target**: Reduce to 4 API calls with backend caching

## Required Backend Changes

### 1. Add New `getAllTabsData` Action

Add this to your Google Apps Script `doGet` function:

```javascript
function doGet(e) {
  const action = e.parameter.action;

  try {
    switch(action) {
      case 'getAllTabsData':
        return ContentService
          .createTextOutput(JSON.stringify(getAllTabsData()))
          .setMimeType(ContentService.MimeType.JSON);

      // ... existing cases
    }
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getAllTabsData() {
  const startTime = new Date().getTime();
  console.log('📊 Loading all tabs data in single call...');

  try {
    // Process data once and filter for all tabs
    const allData = processOverviewData('all');
    const internshipData = processOverviewData('internship');
    const fullTimeData = processOverviewData('full-time');

    const result = {
      success: true,
      data: {
        'all': allData,
        'internship': internshipData,
        'full-time': fullTimeData
      }
    };

    const endTime = new Date().getTime();
    console.log(`⚡ All tabs data processed in ${endTime - startTime}ms`);

    return result;
  } catch (error) {
    console.error('❌ Error in getAllTabsData:', error);
    return {
      success: false,
      error: error.toString()
    };
  }
}
```

### 2. Add Caching Layer (Recommended)

```javascript
// Add at the top of your script
const CACHE_DURATION = 5 * 60; // 5 minutes in seconds

function getCachedData(cacheKey) {
  const cache = CacheService.getScriptCache();
  const cached = cache.get(cacheKey);
  return cached ? JSON.parse(cached) : null;
}

function setCachedData(cacheKey, data) {
  const cache = CacheService.getScriptCache();
  cache.put(cacheKey, JSON.stringify(data), CACHE_DURATION);
}

function getAllTabsDataCached() {
  const cacheKey = 'all_tabs_data';

  // Try to get from cache first
  let cachedResult = getCachedData(cacheKey);
  if (cachedResult) {
    console.log('📋 Returning cached all tabs data');
    return cachedResult;
  }

  // If not in cache, process and cache
  console.log('🔄 Processing fresh all tabs data...');
  const result = getAllTabsData();

  if (result.success) {
    setCachedData(cacheKey, result);
  }

  return result;
}
```

### 3. Update doGet to Use Cached Version

```javascript
case 'getAllTabsData':
  return ContentService
    .createTextOutput(JSON.stringify(getAllTabsDataCached()))
    .setMimeType(ContentService.MimeType.JSON);
```

## Expected Performance Improvements

### Before Optimization:
- 6 API calls: 3 × `getOverviewData` + 3 × `getFilteredData`
- Each call: ~2-5 seconds (including cold starts)
- Total: 12-30 seconds

### After Optimization:
- 4 API calls: 1 × `getAllTabsData` + 3 × `getFilteredData`
- Cached calls: ~200-500ms
- Total: 2-8 seconds (60-75% improvement)

## Implementation Steps:

1. **Deploy Backend Changes**: Add the new functions to your Google Apps Script
2. **Test Backend**: Use the script editor to test `getAllTabsDataCached()`
3. **Frontend Ready**: The frontend changes are already implemented
4. **Monitor Performance**: Check browser console for timing logs

## Monitoring:

The frontend now logs performance metrics:
```
🚀 Loading all data in single optimized API call...
⚡ Data loading completed in 2350.42ms
```

Watch for improvements in these timing logs after deploying backend changes.