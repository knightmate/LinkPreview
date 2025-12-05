# Link Preview App

A beautiful React application for previewing multiple links. Add URLs in bulk (separated by spaces) and see beautiful preview cards with metadata.

## Features

- ✨ **Bulk URL Input**: Paste multiple URLs separated by spaces or newlines
- 🎨 **Beautiful UI**: Modern, responsive design with Tailwind CSS
- 💾 **Session Storage**: Links are saved in browser session memory
- 🔍 **Live Metadata**: Fetches title, description, images, and favicons
- 🗑️ **Easy Management**: Delete individual cards or clear all at once

## Quick Start

1. **Install dependencies:**
```bash
npm install
```

2. **Start development server:**
```bash
npm run dev
```

3. **Open your browser:**
Navigate to the URL shown in the terminal (usually `http://localhost:5173`)

## Usage

1. **Add URLs**: Paste multiple URLs in the textarea, separated by spaces or newlines
   - Example: `https://example.com https://github.com www.google.com`
   
2. **Generate Previews**: Click "Generate Previews" or press `Ctrl+Enter`

3. **View Previews**: See beautiful preview cards with:
   - Page title
   - Description
   - Preview image
   - Favicon
   - Direct link to the page

4. **Manage Links**:
   - Hover over a card and click the delete button to remove it
   - Click "Delete All" to clear all previews

5. **Session Storage**: All links are automatically saved in your browser's session storage and will persist until you close the browser tab

## Project Structure

```
link-preview-app/
├── src/
│   ├── components/
│   │   └── PreviewCard.jsx    # Preview card component
│   ├── App.jsx                 # Main app component
│   ├── main.jsx                # React entry point
│   ├── index.css               # Global styles
│   └── App.css                 # App-specific styles
├── index.html                  # HTML template
├── package.json                # Dependencies
├── vite.config.js              # Vite configuration
├── tailwind.config.js          # Tailwind CSS configuration
└── postcss.config.js           # PostCSS configuration
```

## Technologies Used

- **React 18** - UI library
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling
- **Session Storage API** - Browser storage

## Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Preview Production Build

```bash
npm run preview
```

## Deploy to Vercel

See [DEPLOY.md](./DEPLOY.md) for detailed deployment instructions.

**Quick Deploy:**

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) and import your repository
3. Vercel will auto-detect Vite settings
4. Click "Deploy" - done! 🚀

Or use Vercel CLI:
```bash
npm i -g vercel
vercel
```

## Notes

- Links are stored in `sessionStorage`, so they persist only for the current browser session
- The app uses multiple CORS proxy fallbacks to fetch metadata from URLs
- **CORS Limitations**: Some URLs may fail to load due to CORS restrictions. The app tries multiple proxy services as fallbacks
- For production use, consider setting up your own backend API to avoid CORS issues

## Troubleshooting Failed Previews

If previews are failing to load:

1. **CORS Restrictions**: Many websites block cross-origin requests. The app tries multiple proxy services, but some sites may still fail.

2. **Network Issues**: Check your internet connection and firewall settings.

3. **Invalid URLs**: Make sure URLs are properly formatted (start with `http://`, `https://`, or `www.`).

4. **Rate Limiting**: Free CORS proxies may have rate limits. If many URLs fail, wait a moment and try again.

5. **Solution**: For production, set up a backend API (like the Flask app) that fetches metadata server-side where CORS doesn't apply.

## License

MIT License
# LinkPreview
