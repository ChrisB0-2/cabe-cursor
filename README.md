# 🧠 CABE for Cursor (Beta)

[![Beta](https://img.shields.io/badge/version-1.0.0--beta.1-orange.svg)](https://github.com/yourusername/cabe-cursor)
[![Cursor](https://img.shields.io/badge/Cursor-Compatible-blue.svg)](https://cursor.sh/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Feedback](https://img.shields.io/badge/feedback-Welcome-brightgreen.svg)](https://github.com/yourusername/cabe-cursor/issues)

**Context-Aware Bot Engine** - Production-grade AI prompts for Cursor. Stop shipping prototype code with structured CABE analysis.

> 🚧 **BETA VERSION** - This is a free beta release. Help us improve by providing feedback and reporting issues!

## 🎯 What is CABE?

CABE (Context-Aware Bot Engine) is an intelligent extension that automatically selects the optimal AI agent based on your code context and generates structured, production-ready prompts for Cursor's AI chat system.

**Why CABE?** Instead of generic AI responses, CABE provides:
- 🎯 **Context-aware analysis** - Understands your code type and purpose
- 🤖 **Specialized AI agents** - 5 different bots for different tasks
- 📋 **Structured prompts** - Follows the proven CABE protocol
- 🚀 **Production-ready output** - No more prototype code

## 🚀 Features

### 🤖 Smart Bot Selection
Automatically chooses the optimal AI agent based on your code context:

- **🔧 Engineering Bot** - General code analysis and implementation
- **🧠 Project Architect Bot** - System design and architecture  
- **🧪 Tester Bot** - Quality assurance and testing
- **🔒 Security Bot** - Security analysis and hardening
- **📄 Documentation Bot** - Technical writing and documentation

### 🎯 Context-Aware Analysis
- Analyzes file types, imports, and code patterns
- Detects security-sensitive code automatically
- Identifies test files and documentation
- Captures project structure and dependencies

### 📋 Production-Ready Prompts
- Follows CABE protocol (Context → Action → Brain → Expert)
- Includes workspace context for file creation
- Provides complete, copy-paste ready solutions
- No pseudocode - only runnable code

## 🏃‍♂️ Quick Start

### Prerequisites
- **Cursor IDE** (latest version)
- **Active workspace** (not just a single file)

### Installation

#### Method 1: Direct Install (Recommended)
1. Download the latest release: [cabe-cursor-1.0.0-beta.1.vsix](https://github.com/yourusername/cabe-cursor/releases)
2. Open Cursor
3. Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac)
4. Type "Extensions: Install from VSIX"
5. Select the downloaded `.vsix` file
6. Restart Cursor

#### Method 2: Command Line
```bash
# Download and install
cursor --install-extension cabe-cursor-1.0.0-beta.1.vsix
```

### Verification
1. Open any file in Cursor
2. Look for the **CABE status bar item** (bot icon on the right)
3. Press `Ctrl+Shift+P` and type "CABE" - you should see the commands

### Basic Usage

#### Code Review
1. **Select code** you want to analyze
2. **Right-click** → "CABE: Review Code"
3. **Paste the generated prompt** into Cursor AI chat
4. **Get production-ready analysis** with complete fixes

#### Project Generation
1. **No selection** → Right-click → "CABE: Generate Project"
2. **Describe your project** in the ideation panel
3. **Get comprehensive project specification** with architecture, tech stack, and implementation plan

## 🎮 Commands

| Command | Description | Shortcut |
|---------|-------------|----------|
| `CABE: Review Code` | Analyze selected code with optimal bot | `Ctrl+Shift+R` |
| `CABE: Generate Project` | Create new project specifications | `Ctrl+Shift+P` |
| `CABE: Send Feedback` | Report issues or suggest improvements | - |

## ⚙️ Configuration

Access settings via `Ctrl+,` and search for "cabe":

### Core Settings
- **`cabe.smartSelection`** - Enable smart bot selection (recommended: `true`)
- **`cabe.defaultAgent`** - Choose default agent or auto-select (recommended: `auto`)
- **`cabe.showBotSelection`** - Show bot selection confirmation dialog (default: `true`)

### Cursor Integration
- **`cabe.cursorIntegration`** - How to handle sending prompts (default: `native`)
  - `native` - Copy to clipboard and offer to open Cursor AI chat
  - `clipboard` - Only copy to clipboard

### Beta Settings
- **`cabe.betaMode`** - Enable beta features and feedback collection (default: `true`)
- **`cabe.feedbackEnabled`** - Allow usage feedback collection (default: `true`)
- **`cabe.betaNotifications`** - Show beta notifications and updates (default: `true`)

### Advanced Settings
- **`cabe.logBotSelection`** - Log bot selection decisions to console (default: `true`)
- **`cabe.showTokenCount`** - Show token count in prompt panel (default: `true`)

## 🧠 How It Works

### Smart Bot Selection Logic
1. **Test Files** → Tester Bot 🧪
2. **Security Code** → Security Bot 🔒  
3. **Documentation** → Documentation Bot 📄
4. **Project Generation** → Project Architect Bot 🧠
5. **Regular Code** → Engineering Bot 🔧

### CABE Protocol
Every prompt follows the structured CABE analysis:

1. **Context** - Current state, architecture, dependencies
2. **Action** - Specific engineering task or operation  
3. **Brain** - Structured reasoning with visible steps
4. **Expert** - Production-quality solution with standards

## 📁 File Creation

CABE ensures all generated files are created in your workspace:

- ✅ Files created in workspace root (not temporary directories)
- ✅ Immediately visible in Cursor Explorer
- ✅ Persist after chat session ends
- ✅ Follow existing project structure
- ✅ Use relative paths from workspace root

## 🎯 Usage Examples

### Example 1: Code Review
```javascript
// Select this code and right-click → "CABE: Review Code"
function processUserData(userData) {
  const processed = userData.map(user => {
    return {
      id: user.id,
      name: user.name,
      email: user.email
    };
  });
  return processed;
}
```

**CABE will:**
- Detect this is regular code → Engineering Bot
- Generate structured prompt with security, performance, and error handling analysis
- Provide production-ready improvements

### Example 2: Security Code
```javascript
// Select this code and right-click → "CABE: Review Code"
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  // Authentication logic here
});
```

**CABE will:**
- Detect security keywords → Security Bot
- Focus on authentication, input validation, and security best practices
- Provide comprehensive security analysis

### Example 3: Test File
```javascript
// In a test file (e.g., user.test.js)
describe('User Service', () => {
  it('should create user', () => {
    // Test implementation
  });
});
```

**CABE will:**
- Detect test file → Tester Bot
- Focus on test quality, coverage, and best practices
- Provide testing strategy improvements

## 🐛 Troubleshooting

### Extension Not Loading
- Ensure Cursor is up to date
- Check Developer Console for errors: `Help` → `Toggle Developer Tools`
- Try reloading the window: `Ctrl+Shift+P` → "Developer: Reload Window"

### No Agents Found
- Check if the extension is properly installed
- Look for CABE status bar item (bot icon)
- Verify workspace is open (not just a single file)
- Check console for agent loading messages

### Commands Not Working
- Ensure you have a file open in Cursor
- Try using Command Palette: `Ctrl+Shift+P` → "CABE: Review Code"
- Check if right-click context menu shows CABE options
- Verify extension is enabled in Extensions view

### Bot Selection Issues
- Enable debug logging: Set `cabe.logBotSelection` to `true`
- Check console output for bot selection decisions
- Try manual agent selection: Set `cabe.defaultAgent` to specific bot

### Performance Issues
- Disable `cabe.showTokenCount` if not needed
- Set `cabe.cursorIntegration` to `clipboard` for faster operation
- Check if multiple CABE extensions are installed (uninstall duplicates)

## 📋 Requirements

- **Cursor IDE**: Latest version
- **Workspace**: Must have a workspace open (not just a single file)
- **Node.js**: 18+ (for development only)

## 🚧 Beta Information

### What's in Beta?
- All 5 AI agents are fully functional
- Smart bot selection algorithm
- Cursor AI integration
- File creation and workspace management

### Known Limitations
- Some advanced features may be experimental
- Performance optimizations are ongoing
- UI improvements planned for stable release

### Feedback Collection
We collect anonymous usage data to improve CABE:
- Which agents are used most
- Common error patterns
- Performance metrics
- Feature usage statistics

You can disable this by setting `cabe.feedbackEnabled` to `false`.

## 🚀 Roadmap

### Beta Phase
- [ ] Gather user feedback and testimonials
- [ ] Performance optimizations
- [ ] Bug fixes and stability improvements
- [ ] Additional agent types (DevOps, Data Science)

### Stable Release
- [ ] Marketplace publication
- [ ] Custom agent templates
- [ ] Team collaboration features
- [ ] Integration with other AI services
- [ ] Advanced configuration options

## 🤝 Contributing

We welcome contributions! Here's how to get started:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Make your changes**
4. **Test thoroughly**
5. **Commit changes**: `git commit -m 'Add amazing feature'`
6. **Push to branch**: `git push origin feature/amazing-feature`
7. **Open a Pull Request**

### Development Setup
```bash
# Clone the repository
git clone https://github.com/yourusername/cabe-cursor.git
cd cabe-cursor

# Install dependencies
npm install

# Development build
npm run compile

# Watch mode for development
npm run watch

# Package for testing
npm run package
```

## 📞 Support & Feedback

### Getting Help
- **GitHub Issues**: [Report bugs or request features](https://github.com/yourusername/cabe-cursor/issues)
- **Discussions**: [Community discussions](https://github.com/yourusername/cabe-cursor/discussions)
- **Email**: [Direct feedback](mailto:feedback@cabe-cursor.com)

### Providing Feedback
We value your feedback! Please help us improve by:
- Reporting bugs with detailed steps to reproduce
- Suggesting new features or improvements
- Sharing your success stories and use cases
- Rating and reviewing the extension

### Beta Testing
Join our beta testing program:
- Get early access to new features
- Direct communication with the development team
- Influence the direction of CABE development

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with the [VS Code Extension API](https://code.visualstudio.com/api)
- Inspired by production-grade development practices
- Powered by the CABE protocol for structured AI analysis
- Special thanks to all beta testers and contributors

---

**Made with ❤️ for developers who ship production-ready code**

> 🚧 **This is a BETA version. Your feedback helps us improve! Please report any issues or suggestions.**