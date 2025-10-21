import * as vscode from 'vscode';

export interface ProjectIdea {
  idea: string;
  techPreferences: string;
  deploymentTarget: string;
}

export class IdeationPanel {
  private panel: vscode.WebviewPanel | undefined;

  async show(): Promise<ProjectIdea | undefined> {
    // Create or reveal panel
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Active);
    } else {
      this.panel = vscode.window.createWebviewPanel(
        'cabeIdeation',
        '🏗️ CABE: Project Ideation',
        vscode.ViewColumn.Active,
        {
          enableScripts: true,
          retainContextWhenHidden: true
        }
      );

      this.panel.onDidDispose(() => {
        this.panel = undefined;
      });
    }

    // Set HTML content
    this.panel.webview.html = this.getHtmlContent();

    // Return a promise that resolves with the user's input
    return new Promise((resolve) => {
      this.panel!.webview.onDidReceiveMessage(async (message) => {
        switch (message.command) {
          case 'generateProject':
            this.panel?.dispose();
            resolve(message.projectIdea);
            break;
          case 'cancel':
            this.panel?.dispose();
            resolve(undefined);
            break;
        }
      });
    });
  }

  private getHtmlContent(): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CABE Project Ideation</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    
    body {
      font-family: var(--vscode-font-family);
      background: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
      height: 100vh;
      display: flex;
      flex-direction: column;
    }
    
    .header {
      padding: 20px;
      background: var(--vscode-titleBar-activeBackground);
      border-bottom: 1px solid var(--vscode-panel-border);
      text-align: center;
    }
    
    .header h1 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
    }
    
    .header p {
      margin: 8px 0 0 0;
      font-size: 13px;
      color: var(--vscode-descriptionForeground);
    }
    
    .content {
      flex: 1;
      padding: 30px;
      overflow-y: auto;
    }
    
    .form-group {
      margin-bottom: 24px;
    }
    
    label {
      display: block;
      margin-bottom: 8px;
      font-weight: 500;
      font-size: 14px;
    }
    
    textarea, input, select {
      width: 100%;
      padding: 12px;
      font-family: var(--vscode-font-family);
      font-size: 13px;
      background: var(--vscode-input-background);
      color: var(--vscode-input-foreground);
      border: 1px solid var(--vscode-input-border);
      border-radius: 6px;
      outline: none;
    }
    
    textarea:focus, input:focus, select:focus {
      border-color: var(--vscode-focusBorder);
    }
    
    textarea {
      min-height: 120px;
      resize: vertical;
    }
    
    .examples {
      margin-top: 8px;
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
    }
    
    .examples strong {
      color: var(--vscode-textLink-foreground);
    }
    
    .info-box {
      margin: 20px 0;
      padding: 16px;
      background: var(--vscode-textBlockQuote-background);
      border-left: 4px solid var(--vscode-textLink-foreground);
      border-radius: 4px;
      font-size: 13px;
      line-height: 1.6;
    }
    
    .info-box strong {
      color: var(--vscode-textLink-foreground);
    }
    
    .actions {
      padding: 20px 30px;
      border-top: 1px solid var(--vscode-panel-border);
      display: flex;
      gap: 12px;
      justify-content: flex-end;
      background: var(--vscode-editor-background);
    }
    
    button {
      padding: 10px 20px;
      font-size: 13px;
      font-weight: 500;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      transition: all 0.15s;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .btn-primary {
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
    }
    
    .btn-primary:hover {
      background: var(--vscode-button-hoverBackground);
      transform: translateY(-1px);
    }
    
    .btn-secondary {
      background: transparent;
      color: var(--vscode-button-foreground);
      border: 1px solid var(--vscode-button-border);
    }
    
    .btn-secondary:hover {
      background: var(--vscode-button-secondaryHoverBackground);
    }
    
    .btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
      transform: none;
    }
    
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    
    .content {
      animation: fadeIn 0.3s ease-out;
    }
    
    .character-count {
      text-align: right;
      font-size: 11px;
      color: var(--vscode-descriptionForeground);
      margin-top: 4px;
    }
    
    .character-count.warning {
      color: var(--vscode-errorForeground);
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>
      <span>🏗️</span>
      <span>CABE Project Ideation</span>
    </h1>
    <p>Describe your project idea and get a production-ready specification</p>
  </div>
  
  <div class="content">
    <div class="form-group">
      <label for="projectIdea">What do you want to build?</label>
      <textarea 
        id="projectIdea" 
        placeholder="Describe your project idea in detail. Include the main features, target users, and any specific requirements..."
        maxlength="2000"
      ></textarea>
      <div class="character-count" id="charCount">0 / 2000 characters</div>
      <div class="examples">
        <strong>Examples:</strong><br>
        • "A React e-commerce app with Stripe payments, user authentication, and admin dashboard"<br>
        • "A Node.js API for a food delivery service with real-time tracking and SMS notifications"<br>
        • "A Python data analysis tool that processes CSV files and generates interactive charts"
      </div>
    </div>
    
    <div class="form-group">
      <label for="techPreferences">Technology Preferences (Optional)</label>
      <input 
        id="techPreferences" 
        type="text" 
        placeholder="e.g., React, Node.js, Python, PostgreSQL, AWS..."
      />
      <div class="examples">
        Leave blank for CABE to recommend the best tech stack
      </div>
    </div>
    
    <div class="form-group">
      <label for="deploymentTarget">Deployment Target</label>
      <select id="deploymentTarget">
        <option value="cloud">Cloud (AWS, Azure, GCP)</option>
        <option value="vps">VPS/Dedicated Server</option>
        <option value="local">Local Development</option>
        <option value="any">Any/Not Sure</option>
      </select>
    </div>
    
    <div class="info-box">
      💡 <strong>What happens next?</strong><br>
      1. CABE analyzes your idea and designs the architecture<br>
      2. Generates a comprehensive project specification<br>
      3. Creates a production-ready prompt for VS Code AI<br>
      4. You get a complete project scaffold with best practices
    </div>
  </div>
  
  <div class="actions">
    <button class="btn-secondary" onclick="cancel()">
      <span>✕</span>
      <span>Cancel</span>
    </button>
    <button class="btn-primary" id="generateBtn" onclick="generateProject()" disabled>
      <span>🚀</span>
      <span>Generate Project</span>
    </button>
  </div>
  
  <script>
    const vscode = acquireVsCodeApi();
    
    const projectIdea = document.getElementById('projectIdea');
    const techPreferences = document.getElementById('techPreferences');
    const deploymentTarget = document.getElementById('deploymentTarget');
    const generateBtn = document.getElementById('generateBtn');
    const charCount = document.getElementById('charCount');
    
    // Character count and validation
    projectIdea.addEventListener('input', () => {
      const count = projectIdea.value.length;
      charCount.textContent = \`\${count} / 2000 characters\`;
      
      if (count > 1800) {
        charCount.classList.add('warning');
      } else {
        charCount.classList.remove('warning');
      }
      
      // Enable/disable generate button
      generateBtn.disabled = count < 20;
    });
    
    function generateProject() {
      const idea = projectIdea.value.trim();
      const tech = techPreferences.value.trim();
      const deployment = deploymentTarget.value;
      
      if (idea.length < 20) {
        vscode.window.showWarningMessage('Please provide a more detailed project description (at least 20 characters)');
        return;
      }
      
      const projectData = {
        idea: idea,
        techPreferences: tech,
        deploymentTarget: deployment
      };
      
      vscode.postMessage({
        command: 'generateProject',
        projectIdea: projectData
      });
    }
    
    function cancel() {
      vscode.postMessage({ command: 'cancel' });
    }
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Cmd/Ctrl + Enter to generate
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!generateBtn.disabled) {
          generateProject();
        }
      }
      
      // Escape to cancel
      if (e.key === 'Escape') {
        e.preventDefault();
        cancel();
      }
    });
    
    // Focus textarea on load
    projectIdea.focus();
  </script>
</body>
</html>`;
  }
}

