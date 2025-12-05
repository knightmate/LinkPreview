import { useState, useEffect } from 'react'
import PreviewCard from './components/PreviewCard'
import './App.css'

function App() {
  const [urls, setUrls] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Load URLs from sessionStorage on mount
  useEffect(() => {
    const savedUrls = sessionStorage.getItem('linkPreviews')
    if (savedUrls) {
      try {
        setUrls(JSON.parse(savedUrls))
      } catch (e) {
        console.error('Error loading saved URLs:', e)
      }
    }
  }, [])

  // Save URLs to sessionStorage whenever they change
  useEffect(() => {
    if (urls.length > 0) {
      sessionStorage.setItem('linkPreviews', JSON.stringify(urls))
    } else {
      sessionStorage.removeItem('linkPreviews')
    }
  }, [urls])

  const extractUrls = (text) => {
    // Extract URLs separated by spaces or newlines
    const urlPattern = /(https?:\/\/[^\s\n]+|www\.[^\s\n]+)/gi
    const matches = text.match(urlPattern) || []
    
    // Normalize URLs
    return matches.map(url => {
      url = url.trim()
      // Remove trailing punctuation
      url = url.replace(/[.,;:!?)]+$/, '')
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url
      }
      return url
    }).filter((url, index, self) => self.indexOf(url) === index) // Remove duplicates
  }

  const fetchMetadata = async (url) => {
    // Try multiple methods to fetch metadata
    const methods = [
      // Method 1: Try direct fetch (some sites allow CORS)
      async () => {
        const response = await fetch(url, {
          method: 'GET',
          mode: 'cors',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        })
        if (!response.ok) throw new Error('Direct fetch failed')
        return await response.text()
      },
      
      // Method 2: Use allorigins proxy
      async () => {
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`
        const response = await fetch(proxyUrl, { timeout: 10000 })
        if (!response.ok) throw new Error('Proxy fetch failed')
        const data = await response.json()
        if (!data.contents) throw new Error('No content from proxy')
        return data.contents
      },
      
      // Method 3: Use corsproxy.io
      async () => {
        const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(url)}`
        const response = await fetch(proxyUrl, { timeout: 10000 })
        if (!response.ok) throw new Error('CORS proxy failed')
        return await response.text()
      },
      
      // Method 4: Use cors-anywhere alternative
      async () => {
        const proxyUrl = `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`
        const response = await fetch(proxyUrl, { timeout: 10000 })
        if (!response.ok) throw new Error('Alternative proxy failed')
        return await response.text()
      }
    ]

    let htmlContent = null
    let lastError = null

    // Helper function to add timeout to fetch
    const fetchWithTimeout = async (fetchFn, timeout = 10000) => {
      return Promise.race([
        fetchFn(),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Request timeout')), timeout)
        )
      ])
    }

    // Try each method until one works
    for (const method of methods) {
      try {
        htmlContent = await fetchWithTimeout(method, 10000)
        break // Success, exit loop
      } catch (err) {
        lastError = err
        continue // Try next method
      }
    }

    if (!htmlContent) {
      // If all methods failed, return basic info
      try {
        const urlObj = new URL(url)
        return {
          url,
          title: urlObj.hostname,
          description: `Unable to fetch metadata. ${lastError?.message || 'All fetch methods failed'}`,
          image: '',
          favicon: `${urlObj.protocol}//${urlObj.host}/favicon.ico`
        }
      } catch {
        return {
          url,
          title: 'Invalid URL',
          description: 'Could not parse URL or fetch metadata',
          image: '',
          favicon: ''
        }
      }
    }

    try {
      // Parse HTML
      const parser = new DOMParser()
      const doc = parser.parseFromString(htmlContent, 'text/html')
      
      const getMetaContent = (property, name = null) => {
        // Try property attribute first (for Open Graph)
        let meta = doc.querySelector(`meta[property="${property}"]`)
        if (meta) return meta.getAttribute('content')
        
        // Try name attribute
        if (name) {
          meta = doc.querySelector(`meta[name="${name}"]`)
          if (meta) return meta.getAttribute('content')
        }
        
        // Try name attribute with property value
        meta = doc.querySelector(`meta[name="${property}"]`)
        if (meta) return meta.getAttribute('content')
        
        return null
      }

      // Extract title with multiple fallbacks
      const title = getMetaContent('og:title') || 
                   doc.querySelector('title')?.textContent?.trim() || 
                   doc.querySelector('h1')?.textContent?.trim() ||
                   new URL(url).hostname
      
      // Extract description with multiple fallbacks
      let description = getMetaContent('og:description', 'description')
      
      // Try Twitter card description
      if (!description) {
        description = getMetaContent('twitter:description')
      }
      
      // Try meta description tag
      if (!description) {
        description = doc.querySelector('meta[name="description"]')?.getAttribute('content')
      }
      
      // Try paragraph content as fallback
      if (!description) {
        const paragraphs = doc.querySelectorAll('p')
        for (const p of paragraphs) {
          const text = p.textContent?.trim()
          if (text && text.length > 50 && text.length < 300) {
            description = text
            break
          }
        }
      }
      
      // Try article description or summary
      if (!description) {
        description = doc.querySelector('article p')?.textContent?.trim() ||
                     doc.querySelector('.description')?.textContent?.trim() ||
                     doc.querySelector('[class*="description"]')?.textContent?.trim()
      }
      
      // Final fallback
      if (!description || description.length < 10) {
        description = `Visit ${new URL(url).hostname} to learn more`
      }
      
      // Clean up description (remove extra whitespace, limit length)
      description = description.replace(/\s+/g, ' ').trim()
      if (description.length > 200) {
        description = description.substring(0, 197) + '...'
      }
      
      // Extract image with multiple fallbacks
      let image = getMetaContent('og:image')
      
      // Try Twitter card image
      if (!image) {
        image = getMetaContent('twitter:image')
      }
      
      // Try og:image:secure_url
      if (!image) {
        image = getMetaContent('og:image:secure_url')
      }
      
      // Try to find first large image in the page
      if (!image) {
        const images = doc.querySelectorAll('img')
        for (const img of images) {
          const src = img.getAttribute('src') || img.getAttribute('data-src')
          if (src) {
            const width = img.getAttribute('width') || img.getAttribute('data-width')
            const height = img.getAttribute('height') || img.getAttribute('data-height')
            // Prefer larger images (likely to be featured images)
            if (width && parseInt(width) > 200 && height && parseInt(height) > 200) {
              image = src
              break
            } else if (!image) {
              // Fallback to first image found
              image = src
            }
          }
        }
      }
      
      // Make image URL absolute
      if (image && !image.startsWith('http')) {
        try {
          image = new URL(image, url).href
        } catch {
          try {
            const urlObj = new URL(url)
            image = `${urlObj.protocol}//${urlObj.host}${image.startsWith('/') ? '' : '/'}${image}`
          } catch {}
        }
      }
      
      // Get favicon
      let favicon = doc.querySelector('link[rel="icon"]')?.getAttribute('href') ||
                   doc.querySelector('link[rel="shortcut icon"]')?.getAttribute('href') ||
                   doc.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href')
      
      if (favicon && !favicon.startsWith('http')) {
        try {
          const urlObj = new URL(url)
          favicon = new URL(favicon, url).href
        } catch {
          const urlObj = new URL(url)
          favicon = `${urlObj.protocol}//${urlObj.host}${favicon.startsWith('/') ? '' : '/'}${favicon}`
        }
      } else if (!favicon) {
        try {
          const urlObj = new URL(url)
          favicon = `${urlObj.protocol}//${urlObj.host}/favicon.ico`
        } catch {}
      }

      return {
        url,
        title: title || 'No title',
        description: description || 'No description available',
        image: image || '',
        favicon: favicon || ''
      }
    } catch (parseError) {
      // If parsing fails, return basic info
      try {
        const urlObj = new URL(url)
        return {
          url,
          title: urlObj.hostname,
          description: 'Metadata fetched but parsing failed',
          image: '',
          favicon: `${urlObj.protocol}//${urlObj.host}/favicon.ico`
        }
      } catch {
        return {
          url,
          title: 'Error',
          description: 'Failed to parse metadata',
          image: '',
          favicon: ''
        }
      }
    }
  }

  const handleAddUrls = async () => {
    if (!inputValue.trim()) {
      setError('Please enter at least one URL')
      return
    }

    setLoading(true)
    setError('')
    
    const extractedUrls = extractUrls(inputValue)
    
    if (extractedUrls.length === 0) {
      setError('No valid URLs found. Please enter URLs starting with http://, https://, or www.')
      setLoading(false)
      return
    }

    try {
      // Fetch metadata for all URLs (use allSettled so one failure doesn't stop others)
      const results = await Promise.allSettled(
        extractedUrls.map(url => fetchMetadata(url))
      )

      const previews = results
        .map((result, index) => {
          if (result.status === 'fulfilled') {
            return result.value
          } else {
            // Return error preview for failed URLs
            return {
              url: extractedUrls[index],
              title: 'Failed to load',
              description: `Error: ${result.reason?.message || 'Unknown error'}`,
              image: '',
              favicon: ''
            }
          }
        })
        .filter(Boolean) // Remove any null/undefined values

      // Add new previews, avoiding duplicates
      setUrls(prevUrls => {
        const existingUrls = new Set(prevUrls.map(p => p.url))
        const newPreviews = previews.filter(p => !existingUrls.has(p.url))
        return [...prevUrls, ...newPreviews]
      })

      // Show warning if some failed
      const failedCount = results.filter(r => r.status === 'rejected').length
      if (failedCount > 0) {
        setError(`${failedCount} of ${extractedUrls.length} URLs failed to load. Some previews may be incomplete.`)
        setTimeout(() => setError(''), 5000) // Clear error after 5 seconds
      }

      setInputValue('')
    } catch (err) {
      setError('Error fetching previews: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = (urlToDelete) => {
    setUrls(prevUrls => prevUrls.filter(p => p.url !== urlToDelete))
  }

  const handleDeleteAll = () => {
    if (window.confirm('Are you sure you want to delete all previews?')) {
      setUrls([])
      sessionStorage.removeItem('linkPreviews')
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleAddUrls()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Link Preview</h1>
          <p className="text-gray-600">Add multiple URLs separated by spaces to generate previews</p>
        </header>

        {/* Input Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="mb-4">
            <label htmlFor="urlInput" className="block text-sm font-medium text-gray-700 mb-2">
              URLs (separated by spaces or newlines)
            </label>
            <textarea
              id="urlInput"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="https://example.com https://another-site.com www.more-examples.com"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none font-mono text-sm"
              rows="4"
            />
            <p className="text-xs text-gray-500 mt-2">
              Press Ctrl+Enter to add URLs
            </p>
          </div>

          {error && (
            <div className="mb-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleAddUrls}
              disabled={loading}
              className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 transition duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Loading...
                </>
              ) : (
                'Generate Previews'
              )}
            </button>
            {urls.length > 0 && (
              <button
                onClick={handleDeleteAll}
                className="bg-red-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-red-700 transition duration-200 shadow-md hover:shadow-lg"
              >
                Delete All
              </button>
            )}
          </div>
        </div>

        {/* Preview Grid */}
        {urls.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {urls.map((preview, index) => (
              <PreviewCard
                key={`${preview.url}-${index}`}
                preview={preview}
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-xl shadow-lg">
            <svg className="mx-auto h-16 w-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path>
            </svg>
            <p className="text-lg text-gray-500">No previews yet. Add some URLs to get started!</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default App

