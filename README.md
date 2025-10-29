# Sporadic - YouTube Script Generator

A React application for generating long-form YouTube scripts using OpenRouter API. Generate scripts chapter by chapter with AI assistance, estimate costs, track usage analytics, and manage your content efficiently.

## 🚀 Features

- **Chapter-by-Chapter Generation**: Create long-form scripts broken down into manageable chapters
- **Latest AI Models**: Support for Google Gemini 2.0/2.5, Anthropic Claude 3.5/3.7/4.5, and OpenAI GPT-4.1
- **Advanced Cost Estimation**: Real-time cost calculation with separate input/output token pricing
- **Progress Tracking**: Monitor generation progress with pause/resume functionality
- **Usage Analytics**: Track token usage, costs, and statistics across scripts and categories
- **Category Management**: Organize scripts by categories with detailed breakdowns
- **YouTube Metadata**: Generate optimized descriptions and tags for your videos
- **Rate Limiting**: Built-in 3-second delays to prevent API rate limiting
- **Local Storage**: All data stored locally in your browser - no account required

## 🏗️ Tech Stack

- **React 18** with TypeScript and hooks
- **React Router** for navigation
- **Tailwind CSS** for styling
- **Axios** for API calls
- **Vite** for development and building
- **OpenRouter API** for AI model access

## 📁 Project Structure

```
src/
├── components/
│   ├── Dashboard.tsx           # Main dashboard with script management
│   ├── ScriptGenerator.tsx     # Script creation form
│   ├── ScriptViewer.tsx        # View and manage completed scripts
│   ├── Settings.tsx            # API key management and usage analytics
│   └── GenerationProgress.tsx  # Real-time generation tracking
├── services/
│   ├── openRouterService.ts    # OpenRouter API integration
│   └── storageService.ts       # localStorage CRUD operations
├── utils/
│   ├── costEstimator.ts        # Token and cost estimation
│   └── scriptGenerator.ts     # Main generation engine
├── App.tsx                     # Main app component with routing
└── main.tsx                    # Application entry point
```

## 🚀 Getting Started

### Prerequisites

- Node.js 16+ and npm
- OpenRouter API key ([Get one here](https://openrouter.ai))

### Installation

1. Clone the repository:

```bash
git clone <repository-url>
cd sporadic
```

2. Install dependencies:

```bash
npm install
```

3. Start the development server:

```bash
npm run dev
```

4. Open your browser to `http://localhost:5173`

### Setup

1. Navigate to Settings and enter your OpenRouter API key
2. The key is stored locally and never sent to external servers
3. Start creating scripts!

## 📖 Usage

### Creating a Script

1. **Dashboard**: Click "Create New Script" or navigate to `/create`
2. **Configuration**: Fill out the script details:

   - Script name and category
   - Topic description
   - Script style (Documentary, Educational, or Custom)
   - Number of chapters (1-100)
   - Words per chapter (100-3000)
   - Transition type (Smooth or Thematic)
   - Special handling (Intro/Conclusion options)
   - AI model selection

3. **Cost Estimation**: Click "Estimate Cost" to see projected token usage and cost
4. **Generation**: Confirm to start generating your script

### Managing Scripts

- **View Progress**: Watch real-time generation with chapter-by-chapter updates
- **Pause/Resume**: Pause generation and resume later
- **View Scripts**: Access completed scripts from the dashboard
- **Download**: Export scripts as text files
- **YouTube Metadata**: Generate optimized descriptions and tags
- **Analytics Tracking**: Monitor usage statistics and costs across all operations

## 🔧 Available AI Models

| Model                             | Input Cost (per 1M tokens) | Output Cost (per 1M tokens) | Best For                        |
| --------------------------------- | -------------------------- | --------------------------- | ------------------------------- |
| **Gemini 2.0 Flash Experimental** | **$0.00**                  | **$0.00**                   | **Free experimental model** ⭐  |
| Gemini 2.5 Flash Lite             | $0.10                      | $0.40                       | Fast and lightweight processing |
| Gemini 2.5 Flash Preview          | $0.30                      | $2.50                       | Latest preview features         |
| GPT-4.1 Mini                      | $0.40                      | $1.60                       | Compact yet powerful generation |
| Claude Sonnet 4.5                 | $3.00                      | $15.00                      | Advanced reasoning and analysis |
| Claude 3.7 Sonnet                 | $3.00                      | $15.00                      | Balanced quality and speed      |
| Claude 3.5 Sonnet                 | $3.00                      | $15.00                      | Balanced quality and speed      |

### Rate Limiting Protection

- Automatic 3-second delays between API calls
- Prevents 429 (rate limit exceeded) errors
- Ensures reliable generation for multi-chapter scripts

## 📊 Analytics Features

The Settings page now includes comprehensive usage tracking:

### Usage Statistics Overview

- **Total Tokens Used**: Across all scripts and operations
- **Total Credits Spent**: Based on actual OpenRouter pricing
- **Scripts Generated**: Count of completed scripts
- **Chapters Generated**: Total number of chapters created

### Category Breakdown

- Token usage per category
- Cost analysis per category
- Script count per category

### Script Breakdown

- Individual script statistics
- Token usage per script
- Cost breakdown per script
- Creation timestamps

### Analytics Management

- Reset analytics while preserving scripts
- Confirmation dialogs for data safety

## 💾 Data Storage

All data is stored locally in your browser using localStorage:

- **API Keys**: Stored with key `sporadic_api_key`
- **Scripts & Categories**: Stored with key `sporadic_data`
- **Usage Analytics**: Tracked locally with detailed breakdowns
- **No Account Required**: No registration or external data storage
- **Privacy First**: Your data never leaves your browser

## 🔨 Development

### Build for Production

```bash
npm run build
```

### Lint Code

```bash
npm run lint
```

### Project Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **OpenRouter Issues**: Visit [OpenRouter Documentation](https://openrouter.ai/docs)
- **Feature Requests**: Open an issue in this repository
- **Bug Reports**: Provide detailed reproduction steps

## 🔮 Roadmap

- [x] **Analytics and usage tracking** ✅
- [x] **Advanced cost estimation with input/output pricing** ✅
- [x] **Rate limiting protection** ✅
- [x] **Latest AI models (Gemini 2.0/2.5, Claude 4.5)** ✅
- [ ] Script templates and examples
- [ ] Export to multiple formats (PDF, DOCX)
- [ ] Script collaboration features
- [ ] Advanced prompt customization
- [ ] Integration with video editing tools
- [ ] Script version history and comparisons

---

**Built with ❤️ for content creators who want AI-powered script generation with comprehensive analytics and cost tracking**
