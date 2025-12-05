import { useState } from 'react'

function PreviewCard({ preview, onDelete }) {
  const [imageError, setImageError] = useState(false)
  const [faviconError, setFaviconError] = useState(false)

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this preview?')) {
      onDelete(preview.url)
    }
  }

  // Check if this is a failed/error preview
  const isError = preview.title === 'Failed to load' || 
                  preview.title === 'Error loading preview' ||
                  preview.title === 'Error' ||
                  preview.description?.includes('Error:') ||
                  preview.description?.includes('Unable to fetch')

  // Check if this is an invalid URL preview
  const isInvalid = preview.title === 'Invalid URL'

  return (
    <div className={`bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition duration-200 group ${
      isError || isInvalid ? 'border-2 border-red-300' : ''
    }`}>
      {/* Image Section */}
      <div className={`relative h-48 ${
        isError || isInvalid 
          ? 'bg-gradient-to-br from-red-100 to-orange-100' 
          : 'bg-gradient-to-br from-indigo-100 to-purple-100'
      }`}>
        {preview.image && !imageError ? (
          <img
            src={preview.image}
            alt={preview.title}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-16 h-16 text-indigo-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path>
            </svg>
          </div>
        )}
        
        {/* Delete Button */}
        <button
          onClick={handleDelete}
          className="absolute top-3 right-3 bg-red-600 text-white rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-red-700 shadow-lg"
          title="Delete"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>

      {/* Content Section */}
      <div className="p-5">
        {/* Title with Favicon */}
        <div className="flex items-start gap-3 mb-3">
          {preview.favicon && !faviconError && !isError && !isInvalid && (
            <img
              src={preview.favicon}
              alt="favicon"
              className="w-5 h-5 mt-1 flex-shrink-0"
              onError={() => setFaviconError(true)}
            />
          )}
          {(isError || isInvalid) && (
            <svg className="w-5 h-5 mt-1 flex-shrink-0 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
          )}
          <h3 className={`text-lg font-semibold line-clamp-2 flex-1 ${
            isError || isInvalid ? 'text-red-700' : 'text-gray-800'
          }`}>
            {preview.title}
          </h3>
        </div>

        {/* Description */}
        <p className="text-sm text-gray-600 mb-4 line-clamp-2">
          {preview.description}
        </p>

        {/* URL Link */}
        <a
          href={preview.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-indigo-600 hover:text-indigo-800 truncate block font-mono"
        >
          {preview.url}
        </a>
      </div>
    </div>
  )
}

export default PreviewCard

